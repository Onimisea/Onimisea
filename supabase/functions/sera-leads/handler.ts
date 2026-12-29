// Only the approved projection is passed to persistence or notification.
const intents = [
  "managed_website", "custom_website", "web_application", "mobile_application",
  "ai_engineering", "full_time_employment", "contract_freelance", "product_enquiry",
  "partnership_collaboration", "investment", "general_information", "other",
] as const;
const leadStatuses = ["qualified", "needs_human", "incomplete", "not_a_fit", "general_information"] as const;
const bookingStatuses = ["confirmed", "requested", "declined", "failed", "not_requested"] as const;
type Intent = typeof intents[number];
type LeadStatus = typeof leadStatuses[number];
type BookingStatus = typeof bookingStatuses[number];

export interface Lead {
  retell_call_id: string;
  visitor_intent: Intent;
  lead_status: LeadStatus;
  booking_status: BookingStatus;
  follow_up_consent: boolean;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  organisation: string | null;
  website: string | null;
  location: string | null;
  timezone: string | null;
  requirements: string | null;
  timeline: string | null;
  budget: string | null;
  appointment_time: string | null;
  booking_uid: string | null;
  next_action: string | null;
  lead_summary: string | null;
  source_page: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  notification_status: "pending" | "sent";
}

function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}
function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  return value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max).trim() || null;
}
function identifier(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(value) ? value : null;
}
function choice<T extends string>(value: unknown, choices: readonly T[]): T | null {
  return typeof value === "string" && choices.includes(value as T) ? value as T : null;
}
function time(value: unknown): string | null {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value))) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}
function source(value: unknown): string | null {
  // Never keep URL query strings, fragment identifiers or visitor-supplied full URLs.
  return typeof value === "string" && /^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]*$/.test(value)
    && value.length <= 200 ? value : null;
}
function utm(value: unknown): string | null {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : null;
}
function validEmail(value: unknown): string | null {
  const email = text(value, 254);
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
function validPhone(value: unknown): string | null {
  const phone = text(value, 40);
  return phone && /^\+?[0-9 ()-]{7,40}$/.test(phone) ? phone : null;
}

function verifiedBooking(call: Record<string, unknown>, toolName: string | undefined) {
  if (!toolName || !Array.isArray(call.transcript_with_tool_calls)) return null;
  const invoked = new Set<string>();
  for (const entry of call.transcript_with_tool_calls) {
    const turn = object(entry);
    const id = identifier(turn.tool_call_id);
    if (!id) continue;
    if (turn.role === "tool_call_invocation" && turn.name === toolName) invoked.add(id);
    if (turn.role !== "tool_call_result" || !invoked.has(id)) continue;
    let result = turn.content;
    if (typeof result === "string") {
      try { result = JSON.parse(result); } catch { continue; }
    }
    const response = object(result);
    const booking = object(response.data);
    const uid = identifier(booking.uid);
    const start = time(booking.start);
    if (response.status === "success" && booking.status === "accepted" && uid && start) {
      return { uid, start };
    }
  }
  return null;
}

export function extractLead(input: unknown, now: number, bookingToolName?: string): Lead | null {
  const call = object(input);
  const fields = object(object(call.call_analysis).custom_analysis_data);
  const id = identifier(call.call_id);
  const intent = choice(fields.visitor_intent, intents);
  const status = choice(fields.lead_status, leadStatuses);
  const consent = fields.follow_up_consent === true;
  const booking = verifiedBooking(call, bookingToolName);
  const email = validEmail(fields.email);
  const phone = validPhone(fields.phone_number);
  // A browsing session is not a lead. A real booking is permitted even when
  // the visitor has not consented to additional business follow-up.
  if (!id || !intent || !status || intent === "general_information" || status === "general_information"
    || (!consent && !booking) || (!email && !phone && !booking)) return null;
  const extractedBooking = choice(fields.booking_status, bookingStatuses);
  const metadata = object(call.metadata);
  return {
    retell_call_id: id, visitor_intent: intent, lead_status: status,
    booking_status: booking ? "confirmed" : extractedBooking === "confirmed" ? "requested" : extractedBooking ?? "not_requested",
    follow_up_consent: consent,
    full_name: text(fields.full_name, 160), email, phone_number: phone,
    organisation: text(fields.organisation, 200), website: text(fields.website, 253),
    location: text(fields.location, 160), timezone: text(fields.timezone, 80),
    requirements: text(fields.requirements, 1200), timeline: text(fields.timeline, 160),
    budget: text(fields.budget, 160), appointment_time: booking?.start ?? null,
    booking_uid: booking?.uid ?? null, next_action: text(fields.next_action, 300),
    lead_summary: text(fields.lead_summary, 1000), source_page: source(metadata.source_page),
    utm_source: utm(metadata.utm_source), utm_medium: utm(metadata.utm_medium), utm_campaign: utm(metadata.utm_campaign),
    started_at: time(call.start_timestamp), ended_at: time(call.end_timestamp),
    created_at: new Date(now).toISOString(), notification_status: "pending",
  };
}

export async function verifySignature(raw: string, signature: string | undefined, key: string, now: number): Promise<boolean> {
  const parts = signature?.match(/^v=(\d{13}),d=([a-fA-F0-9]{64})$/);
  if (!parts || !key || Math.abs(now - Number(parts[1])) > 300_000) return false;
  const encoder = new TextEncoder();
  const hmac = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const digest = Uint8Array.from(parts[2].match(/../g)!, (hex) => parseInt(hex, 16));
  return crypto.subtle.verify("HMAC", hmac, digest, encoder.encode(raw + parts[1]));
}

interface Dependencies {
  signingKey: string;
  agentId: string;
  bookingToolName?: string;
  now: () => number;
  save: (lead: Lead) => Promise<Lead>;
  notify: (lead: Lead) => Promise<void>;
  markSent: (id: string) => Promise<void>;
  defer: (work: Promise<void>) => void | Promise<void>;
}

export async function deliverPending(lead: Lead, deps: Pick<Dependencies, "now" | "notify" | "markSent">): Promise<void> {
  // Resend's idempotency window is 24h. Older pending rows need operator review.
  if (lead.notification_status !== "pending" || deps.now() - Date.parse(lead.created_at) >= 23 * 3600_000) return;
  try {
    await deps.notify(lead);
    await deps.markSent(lead.retell_call_id);
  } catch {
    // Only the private pending status persists. No raw error or provider body.
  }
}

// Bound raw payload memory before parsing. Never log payload or exceptions.
async function readBody(request: Request): Promise<string | null> {
  const limit = 2 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return body + decoder.decode();
      size += value.byteLength;
      if (size > limit) { await reader.cancel(); return null; }
      body += decoder.decode(value, { stream: true });
    }
  } catch { return null; }
  finally { reader.releaseLock(); }
}

export function createHandler(deps: Dependencies) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    if (!deps.signingKey || !deps.agentId) return new Response(null, { status: 503 });
    const raw = await readBody(request);
    if (raw === null) return new Response(null, { status: 413 });
    if (!await verifySignature(raw, request.headers.get("x-retell-signature") ?? undefined, deps.signingKey, deps.now())) {
      return new Response(null, { status: 401 });
    }
    let payload: Record<string, unknown>;
    try { payload = object(JSON.parse(raw)); } catch { return new Response(null, { status: 400 }); }
    const call = object(payload.call);
    if (payload.event !== "call_analyzed" || call.call_type !== "web_call" || call.agent_id !== deps.agentId) {
      return new Response(null, { status: 204 });
    }
    const lead = extractLead(call, deps.now(), deps.bookingToolName);
    if (!lead) return new Response(null, { status: 204 });
    try {
      const stored = await deps.save(lead);
      // Acknowledge durable storage independently of the email provider.
      await deps.defer(deliverPending(stored, deps));
      return new Response(null, { status: 204 });
    } catch {
      // A failed database write triggers Retell retry. No booking is repeated.
      return new Response(null, { status: 503 });
    }
  };
}
