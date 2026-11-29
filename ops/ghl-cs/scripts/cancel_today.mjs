// 今天被取消的预约（状态 cancelled，且最后更新在今天）
const B = "https://services.leadconnectorhq.com", L = "JOBK6AFJoAgvBGGODD6q";
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function g(p, v = "2021-04-15") { for (let i = 0; i < 6; i++) { try { const r = await fetch(B + p, { headers: { Authorization: "Bearer x", Version: v } }); if (r.status === 429 || r.status >= 500) { await sleep(1500); continue; } return await r.json(); } catch (e) { await sleep(2000); } } return {}; }
const d0 = Date.parse(process.argv[2] + "T00:00:00+08:00"), d1 = d0 + 86400e3;
const cals = (await g(`/calendars/?locationId=${L}`)).calendars || [];
const ev = new Map();
for (const c of cals) for (let a = d0 - 3 * 86400e3; a < d0 + 120 * 86400e3; a += 30 * 86400e3) {
  await sleep(80);
  const j = await g(`/calendars/events?locationId=${L}&calendarId=${c.id}&startTime=${a}&endTime=${a + 30 * 86400e3}`);
  for (const e of j.events || []) { const u = Date.parse(e.dateUpdated || e.dateAdded); if (!e.deleted && /cancel/i.test(e.appointmentStatus || "") && u >= d0 && u < d1) ev.set(e.id, { ...e, cal: c.name.replace(/^SANS\s+/i, "").replace(/\s+APT$/i, "") }); }
}
const f = t => new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const list = [...ev.values()].sort((a, b) => Date.parse(a.dateUpdated) - Date.parse(b.dateUpdated));
for (const e of list) { await sleep(60); const c = (await g(`/contacts/${e.contactId}`, "2021-07-28")).contact || {}; console.log([f(e.dateUpdated), (e.title || "").trim(), c.phone || "", e.cal, "原本 " + f(e.startTime), "建立 " + f(e.dateAdded)].join(" | ")); }
console.log("CANCELLED_TODAY", list.length);
