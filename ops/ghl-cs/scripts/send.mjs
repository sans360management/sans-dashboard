// Send approved WhatsApp messages through GHL and check delivery.
// Only run AFTER the owner has approved the exact text ("发").
//
// Usage: node send.mjs messages.json
// messages.json: [{ "name": "...", "contactId": "...", "conversationId": "...", "message": "..." }]
// The 24-hour WhatsApp window must be open; templates cannot be sent from the API.
import fs from "fs";

const B = "https://services.leadconnectorhq.com";
const H = { Authorization: "Bearer x", Version: "2021-04-15", "Content-Type": "application/json" };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const list = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const sent = [];
for (const x of list) {
  const body = { type: "WhatsApp", contactId: x.contactId, message: x.message };
  if (x.conversationId) body.conversationId = x.conversationId;
  const r = await fetch(B + "/conversations/messages", { method: "POST", headers: H, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  console.log(x.name, r.status, j.messageId || JSON.stringify(j).slice(0, 160));
  sent.push([x.name, j.conversationId || x.conversationId, j.messageId]);
  await sleep(500);
}
await sleep(15000);
for (const [name, conv, mid] of sent) {
  if (!mid) { console.log(name, "NOT SENT"); continue; }
  const ms = ((await (await fetch(`${B}/conversations/${conv}/messages?limit=5`, { headers: H })).json()).messages || {}).messages || [];
  const m = ms.find(y => y.id === mid);
  console.log(name, "status:", m?.status, (m?.error || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 120));
}
