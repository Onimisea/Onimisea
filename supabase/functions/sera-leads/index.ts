import { createHandler, deliverPending, type Lead } from "./handler.ts";

const env = (name: string) => Deno.env.get(name) ?? "";
const endpoint = env("SUPABASE_URL") + "/rest/v1/sera_leads";
const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");

async function database(path: string, init: RequestInit = {}): Promise<Response> {
  if (!serviceRole || !env("SUPABASE_URL")) throw new Error("Database unavailable");
  return fetch(endpoint + path, {
    ...init,
    headers: {
      apikey: serviceRole, Authorization: "Bearer " + serviceRole,
      "Content-Type": "application/json", ...init.headers,
    },
    signal: AbortSignal.timeout(5000),
  });
}

async function find(lead: Lead): Promise<Lead | undefined> {
  // Both IDs are constrained to URL-safe identifiers by the extractor.
  const result = await database("?retell_call_id=eq." + lead.retell_call_id);
  if (!result.ok) throw new Error("Lead lookup failed");
  const rows: Lead[] = await result.json();
  if (rows.length || !lead.booking_uid) return rows[0];
  const byBooking = await database("?booking_uid=eq." + lead.booking_uid);
  if (!byBooking.ok) throw new Error("Booking lookup failed");
  return (await byBooking.json() as Lead[])[0];
}

async function save(lead: Lead): Promise<Lead> {
  const result = await database("?on_conflict=retell_call_id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify(lead),
  });
  if (result.ok) {
    const inserted: Lead[] = await result.json();
    if (inserted.length) return inserted[0];
  } else if (result.status !== 409) {
    throw new Error("Lead insert failed");
  }
  const existing = await find(lead);
  if (!existing) throw new Error("Lead not found");
  return existing;
}

async function notify(lead: Lead): Promise<void> {
  const apiKey = env("RESEND_API_KEY");
  const from = env("SERA_NOTIFY_FROM");
  const to = env("SERA_NOTIFY_TO");
  if (!apiKey || !from || !to) throw new Error("Email not configured");
  // Keep email payload minimal. Personal details remain in the private database.
  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
      "Idempotency-Key": "sera-lead/" + lead.retell_call_id,
    },
    body: JSON.stringify({
      from, to: [to], subject: "New Sera enquiry: " + lead.visitor_intent.replaceAll("_", " "),
      text: [
        "Sera captured a new enquiry on Onimisea.com.",
        "Lead reference: " + lead.retell_call_id,
        "Qualification: " + lead.lead_status,
        "Booking: " + lead.booking_status,
        "Human follow-up consent: " + (lead.follow_up_consent ? "Yes" : "No"),
        "Review the private sera_leads table in Supabase for the necessary details.",
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("Email delivery failed");
}

async function markSent(id: string): Promise<void> {
  const result = await database("?retell_call_id=eq." + id, {
    method: "PATCH",
    body: JSON.stringify({ notification_status: "sent", notification_sent_at: new Date().toISOString() }),
  });
  if (!result.ok) throw new Error("Notification status update failed");
}

const webhook = createHandler({
  signingKey: env("RETELL_WEBHOOK_SIGNING_KEY"),
  agentId: env("SERA_AGENT_ID"),
  bookingToolName: env("SERA_BOOKING_TOOL_NAME") || "book_calcom_appointment",
  now: Date.now, save, notify, markSent,
  defer: (work) => EdgeRuntime.waitUntil(work),
});

// A scheduled request uses a separate random secret, never the Retell key.
// No browser callers may read lead records or invoke this job.
async function retry(request: Request): Promise<Response> {
  const secret = env("SERA_NOTIFICATION_RETRY_SECRET");
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (secret.length < 32 || request.headers.get("authorization") !== "Bearer " + secret) {
    return new Response(null, { status: 401 });
  }
  try {
    const cutoff = new Date(Date.now() - 23 * 3600_000).toISOString();
    const result = await database("?notification_status=eq.pending&created_at=gte." +
      encodeURIComponent(cutoff) + "&order=created_at.asc&limit=20");
    if (!result.ok) return new Response(null, { status: 503 });
    const rows: Lead[] = await result.json();
    EdgeRuntime.waitUntil((async () => {
      for (const row of rows) await deliverPending(row, { now: Date.now, notify, markSent });
    })());
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
Deno.serve((request) => new URL(request.url).pathname.endsWith("/retry") ? retry(request) : webhook(request));
