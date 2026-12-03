// 需要回复 = 顾客最后一条信息(含按 button) 之后，没有客服手动回复（workflow/群发不算）
const B = "https://services.leadconnectorhq.com", L = "JOBK6AFJoAgvBGGODD6q";
const HOURS = Number(process.argv[2] || 48);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function g(p, v="2021-04-15") { for (let i=0;i<6;i++){ try { const r = await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}}); if (r.status===429||r.status>=500){await sleep(1500*(i+1));continue;} return await r.json(); } catch(e) { await sleep(2000*(i+1)); } } return {}; }
const users = {}; ((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name||u.email);
const since = Date.now() - HOURS*3600e3;
let convs = [], after;
for (let page=0; page<100; page++) {
  const j = await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);
  const list = j.conversations||[]; let stop=false;
  for (const c of list) { if (c.lastMessageDate < since) { stop=true; break; } convs.push(c); }
  if (stop || list.length<100) break;
  const last = list[list.length-1]; after = (last.sort&&last.sort[0])||last.lastMessageDate;
}
const f = t => new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
const who = m => m.direction==="inbound" ? "顾客" : m.source==="workflow" ? "自动" : m.source==="bulk_actions" ? "群发" : (users[m.userId]||"客服");
const out = [], fails = [];
for (const c of convs) {
  await sleep(100);
  const raw = (((await g(`/conversations/${c.id}/messages?limit=60`)).messages||{}).messages||[]).slice().reverse();
  const ms = raw.filter(m => !/ACTIVITY|CALL/.test(m.messageType||""));
  { const nb=s=>(s||"").replace(/\s+/g," ").trim().slice(0,80);
    for (const m of ms) { if (m.direction!=="outbound"||m.status!=="failed"||Date.parse(m.dateAdded)<since) continue;
      const t=Date.parse(m.dateAdded);
      if (ms.some(x=>x.direction==="outbound"&&x.status!=="failed"&&Date.parse(x.dateAdded)>t&&nb(x.body)===nb(m.body))) continue;
      fails.push(`${f(t)} | ${c.fullName||c.contactName} ${c.phone} | ${who(m)} | ${(m.error||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,70)} | ${(m.body||"[附件]").replace(/\s+/g," ").slice(0,70)}`); } }
  const ins = ms.filter(m => m.direction==="inbound");
  const staff = ms.filter(m => m.direction==="outbound" && m.source!=="workflow" && m.source!=="bulk_actions" && m.status!=="failed");
  const lastIn = ins[ins.length-1]; if (!lastIn) continue;
  const lastStaff = staff[staff.length-1];
  const tIn = Date.parse(lastIn.dateAdded), tSt = lastStaff ? Date.parse(lastStaff.dateAdded) : 0;
  if (tIn <= tSt || tIn < since) continue;
  const pending = ins.filter(m => Date.parse(m.dateAdded) > tSt);
  const firstPending = Date.parse(pending[0].dateAdded);
  out.push({ conv: c.id, firstPending, cid: c.contactId, name: c.fullName||c.contactName, phone: c.phone, waitMin: Math.round((Date.now()-firstPending)/60000), lastIn: f(tIn),
    lastStaff: lastStaff ? `${f(tSt)} ${who(lastStaff)}` : "从没有客服回过",
    tail: ms.slice(-5).map(m => `${f(Date.parse(m.dateAdded))} ${who(m)}：${(m.body||(m.attachments&&m.attachments.length?"[附件]":"")).replace(/\s+/g," ").slice(0,110)}`) });
}
for (const o of out) { await sleep(60); const ct=((await g(`/contacts/${o.cid}`,"2021-07-28")).contact||{}); o.branch=(ct.address1||"").replace(/^KL\/Sel-?\s*/,"")||"-"; }
const norm = s => String(s||"").toLowerCase().replace(/\(.*?\)|[^a-z\u4e00-\u9fff]/g, "");
const isStaffMsg = m => m.direction==="outbound" && m.source!=="workflow" && m.source!=="bulk_actions" && m.status!=="failed" && !/ACTIVITY|CALL/.test(m.messageType||"");
for (const o of out) {
  const nn = norm(o.name); if (nn.length < 4) continue;
  await sleep(60);
  const sj = await g(`/conversations/search?locationId=${L}&query=${encodeURIComponent(o.name)}&limit=10`);
  for (const oc of (sj.conversations||[])) {
    if (oc.id === o.conv) continue;
    const on = norm(oc.fullName||oc.contactName); if (!on || !(on===nn || on.includes(nn) || nn.includes(on))) continue;
    if ((oc.lastMessageDate||0) < o.firstPending) continue;
    const oms = (((await g(`/conversations/${oc.id}/messages?limit=20`)).messages||{}).messages||[]);
    if (oms.some(m => isStaffMsg(m) && Date.parse(m.dateAdded) > o.firstPending)) { o.otherHandled = `${oc.phone||oc.id}`; break; }
  }
}
const handled = out.filter(o => o.otherHandled);
console.log("OTHER_NUMBER_HANDLED", handled.length); for (const o of handled) console.log(`OTHER| ${o.name} ${o.phone} -> 已在另一个号码/对话回过: ${o.otherHandled}`);
out.splice(0, out.length, ...out.filter(o => !o.otherHandled));
out.sort((a,b)=>a.waitMin-b.waitMin);
console.log("now", f(Date.now()), "scanned", convs.length, "need reply", out.length);
console.log("FAILED_COUNT", fails.length); for (const x of fails) console.log("FAILED| "+x);
for (const o of out) console.log(`## ${o.name} ${o.phone} [${o.branch}] | 等 ${o.waitMin} 分钟 | 最后客服回复: ${o.lastStaff}\n${o.tail.join("\n")}`);
