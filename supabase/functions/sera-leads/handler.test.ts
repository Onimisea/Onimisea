import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createHandler, extractLead, verifySignature, type Lead } from "./handler.ts";

const now = 1798462800000;
const key = "synthetic-test-key";
const agentId = "agent_test";
const data = {
  visitor_intent: "managed_website", full_name: "Test Visitor",
  email: "visitor@example.test", organisation: "Test Business",
  requirements: "A website for a heating business", lead_status: "qualified",
  booking_status: "not_requested", follow_up_consent: true,
  lead_summary: "Interested in the managed website service.",
};
const call = {
  call_id: "call_test", agent_id: agentId, call_type: "web_call",
  start_timestamp: now - 60000, end_timestamp: now,
  call_analysis: { custom_analysis_data: data },
  transcript: "PRIVATE RAW TRANSCRIPT", recording_url: "PRIVATE RAW URL",
  metadata: { source_page: "/services/managed-ai-website", utm_source: "newsletter", secret: "PRIVATE" },
};
function signature(body: string, timestamp = now) {
  return `v=${timestamp},d=${createHmac("sha256", key).update(body + timestamp).digest("hex")}`;
}
function request(payload: unknown = { event: "call_analyzed", call }, sign = true) {
  const body = JSON.stringify(payload);
  return new Request("https://example.test/sera-leads", { method: "POST", body,
    headers: sign ? { "X-Retell-Signature": signature(body) } : {} });
}
function setup() {
  const rows = new Map<string, Lead>();
  const alerts: string[] = [];
  let failing = false;
  const handler = createHandler({
    signingKey: key, agentId, now: () => now,
    save: async (lead) => {
      const stored = rows.get(lead.retell_call_id) ?? lead;
      rows.set(lead.retell_call_id, stored);
      return stored;
    },
    notify: async (lead) => { if (failing) throw Error("synthetic email failure"); alerts.push(lead.retell_call_id); },
    markSent: async (id) => { rows.get(id)!.notification_status = "sent"; },
    defer: async (work) => { await work; },
  });
  return { handler, rows, alerts, fail: () => { failing = true; }, recover: () => { failing = false; } };
}

test("authenticates exact raw body with freshness and rejects tampering", async () => {
  const body = '{"x": 1}';
  assert.equal(await verifySignature(body, signature(body), key, now), true);
  for (const bad of [undefined, "invalid", signature(body, now - 300001), signature(body, now + 300001), signature('{"x":1}')]) {
    assert.equal(await verifySignature(body, bad, key, now), false);
  }
});
test("extracts only approved data, not raw webhook contents", () => {
  const lead = extractLead(call, now)!;
  assert.equal(lead.email, data.email);
  assert.equal(lead.notification_status, "pending");
  assert.equal(lead.source_page, "/services/managed-ai-website");
  assert.equal(lead.utm_source, "newsletter");
  assert.equal(lead.retell_call_id, call.call_id);
  assert.doesNotMatch(JSON.stringify(lead), /PRIVATE|transcript|recording_url/);
});
test("general browsers, missing contact, local not-a-fit cases and declined follow-up do not become unsolicited leads", () => {
  for (const overrides of [
    { visitor_intent: "general_information" }, { lead_status: "general_information" },
    { email: "", phone_number: "" }, { follow_up_consent: false },
    { lead_status: "not_a_fit", follow_up_consent: false },
    { visitor_intent: "invented" }, { follow_up_consent: "true" },
  ]) {
    assert.equal(extractLead({ ...call, call_analysis: { custom_analysis_data: { ...data, ...overrides } } }, now), null);
  }
});
test("qualifies a consented human follow-up without treating it as a booked call", () => {
  const lead = extractLead({ ...call, call_analysis: { custom_analysis_data: { ...data, lead_status: "needs_human", booking_status: "confirmed", appointment_time: "2027-01-01T10:00:00Z" } } }, now)!;
  assert.equal(lead.booking_status, "requested");
  assert.equal(lead.appointment_time, null);
  assert.equal(lead.booking_uid, null);
});
test("confirmed booking requires a matching successful native booking result", () => {
  const booked = { ...call, call_analysis: { custom_analysis_data: { ...data, follow_up_consent: false, booking_status: "confirmed" } },
    transcript_with_tool_calls: [
      { role: "tool_call_invocation", tool_call_id: "t1", name: "book_calcom_appointment" },
      { role: "tool_call_result", tool_call_id: "t1", content: JSON.stringify({ status: "success", data: { status: "accepted", uid: "test-booking-uid", start: "2027-01-01T10:00:00Z" } }) },
    ] };
  const lead = extractLead(booked, now, "book_calcom_appointment")!;
  assert.equal(lead.booking_status, "confirmed");
  assert.equal(lead.booking_uid, "test-booking-uid");
  assert.equal(lead.appointment_time, "2027-01-01T10:00:00.000Z");
  assert.equal(lead.follow_up_consent, false);
  assert.equal(extractLead(booked, now, "some_other_tool"), null);
});
test("signed analyzed web calls persist exactly once and notify once", async () => {
  const { handler, rows, alerts } = setup();
  assert.equal((await handler(request())).status, 204);
  assert.equal((await handler(request())).status, 204);
  assert.equal(rows.size, 1);
  assert.deepEqual(alerts, ["call_test"]);
});
test("rejects unsigned calls, ignores all other events, agents and call types", async () => {
  const { handler, rows } = setup();
  assert.equal((await handler(request(undefined, false))).status, 401);
  assert.equal((await handler(request({ event: "call_ended", call }))).status, 204);
  assert.equal((await handler(request({ event: "call_analyzed", call: { ...call, agent_id: "other" } }))).status, 204);
  assert.equal((await handler(request({ event: "call_analyzed", call: { ...call, call_type: "phone_call" } }))).status, 204);
  assert.equal(rows.size, 0);
});
test("email failure does not erase lead; duplicate delivery retries notification", async () => {
  const { handler, rows, alerts, fail, recover } = setup();
  fail();
  assert.equal((await handler(request())).status, 204);
  assert.equal(rows.get("call_test")!.notification_status, "pending");
  recover();
  assert.equal((await handler(request())).status, 204);
  assert.equal(rows.size, 1);
  assert.equal(rows.get("call_test")!.notification_status, "sent");
  assert.deepEqual(alerts, ["call_test"]);
});
test("database failure requests retry before notifying", async () => {
  let notified = false;
  const handler = createHandler({
    signingKey: key, agentId, now: () => now,
    save: async () => { throw Error("database unavailable"); },
    notify: async () => { notified = true; },
    markSent: async () => {},
    defer: async (work) => { await work; },
  });
  assert.equal((await handler(request())).status, 503);
  assert.equal(notified, false);
});
test("rejects malformed signed JSON, non-POST and oversized webhook bodies", async () => {
  const { handler, rows } = setup();
  const body = "{";
  assert.equal((await handler(new Request("https://example.test/sera-leads", { method: "POST", body, headers: { "X-Retell-Signature": signature(body) } }))).status, 400);
  assert.equal((await handler(new Request("https://example.test/sera-leads"))).status, 405);
  assert.equal((await handler(new Request("https://example.test/sera-leads", { method: "POST", body: "x".repeat(2 * 1024 * 1024 + 1) }))).status, 413);
  assert.equal(rows.size, 0);
});
test("notification retries after the idempotency window require manual review", async () => {
  let notified = false;
  const handler = createHandler({
    signingKey: key, agentId, now: () => now,
    save: async (lead) => ({ ...lead, created_at: new Date(now - 24 * 3600_000).toISOString() }),
    notify: async () => { notified = true; },
    markSent: async () => {},
    defer: async (work) => { await work; },
  });
  assert.equal((await handler(request())).status, 204);
  assert.equal(notified, false);
});
