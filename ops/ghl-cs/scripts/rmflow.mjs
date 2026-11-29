// Remove contacts from every published RM199 / NeckFix workflow
// (appointment confirmation / reminder / directions workflows are kept).
// Only run after the owner has approved the list.
//
// Usage: node rmflow.mjs <contactId> [<contactId> ...]
const B = "https://services.leadconnectorhq.com", L = "JOBK6AFJoAgvBGGODD6q";
const H = { Authorization: "Bearer x", Version: "2021-07-28" };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const w = await (await fetch(`${B}/workflows/?locationId=${L}`, { headers: H })).json();
const wfs = (w.workflows || []).filter(x =>
  x.status === "published" && /rm199|neckfix/i.test(x.name) &&
  !/booked - stop|appt directions|appt outlet|appt reply/i.test(x.name));
console.log("target workflows:", wfs.length);

for (const cid of process.argv.slice(2)) {
  const res = {};
  for (const x of wfs) {
    const r = await fetch(`${B}/contacts/${cid}/workflow/${x.id}`, { method: "DELETE", headers: H });
    res[r.status] = (res[r.status] || 0) + 1;
    await sleep(120);
  }
  console.log(cid, JSON.stringify(res));
}
