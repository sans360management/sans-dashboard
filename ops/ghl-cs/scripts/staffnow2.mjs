const B = "https://services.leadconnectorhq.com", L = "JOBK6AFJoAgvBGGODD6q";
const HRS = Number(process.argv[2]||3);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function g(p, v="2021-04-15") { for (let i=0;i<6;i++){ const r = await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}}); if (r.status===429||r.status>=500){await sleep(1500*(i+1));continue;} return r.json(); } return {}; }
const users = {}; ((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name||u.email);
const since = Date.now()-HRS*3600e3; let convs=[], after;
for (let p=0;p<10;p++){ const j = await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);
  const list=j.conversations||[]; let stop=false; for (const c of list){ if (c.lastMessageDate<since){stop=true;break;} convs.push(c);} if(stop||list.length<100)break; const l=list[list.length-1]; after=(l.sort&&l.sort[0])||l.lastMessageDate; }
const f = t => new Date(t).toLocaleTimeString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit"});
const per={}, recent=[];
for (const c of convs){ await sleep(90);
  const ms=(((await g(`/conversations/${c.id}/messages?limit=20`)).messages||{}).messages||[]);
  for (const m of ms){ const t=Date.parse(m.dateAdded); if (t<since) continue;
    if (m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&m.status!=="failed"&&!/ACTIVITY/.test(m.messageType||"")){ const w=users[m.userId]||(m.userId?m.userId:"(没有记录客服名字 / 手机或API)"); (per[w] ||= []).push(t); recent.push([t,w,c.fullName||c.contactName,(m.body||"").replace(/\s+/g," ").slice(0,50)]); } } }
console.log("now", f(Date.now()), "convs", convs.length);
for (const [w,ts] of Object.entries(per)){ ts.sort(); console.log(w, "msgs", ts.length, "first", f(ts[0]), "last", f(ts[ts.length-1])); }
recent.sort((a,b)=>b[0]-a[0]); recent.slice(0,10).forEach(r=>console.log(f(r[0]), r[1], "→", r[2], "|", r[3]));
