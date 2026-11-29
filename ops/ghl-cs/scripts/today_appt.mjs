const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500);continue;}return await r.json();}catch(e){await sleep(2000);}}return{};}
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const day0=Date.parse(process.argv[2]+"T00:00:00+08:00");
const cals=(await g(`/calendars/?locationId=${L}`)).calendars||[];
const ev=new Map();
for(const c of cals)for(let a=day0;a<day0+120*86400e3;a+=30*86400e3){await sleep(90);const j=await g(`/calendars/events?locationId=${L}&calendarId=${c.id}&startTime=${a}&endTime=${a+30*86400e3}`);for(const e of j.events||[])if(!e.deleted&&Date.parse(e.dateAdded)>=day0)ev.set(e.id,{...e,cal:c.name.replace(/^SANS\s+/i,"").replace(/\s+APT$/i,"")});}
const f=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
const ft=t=>new Date(t).toLocaleTimeString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit"});
const list=[...ev.values()].sort((a,b)=>Date.parse(a.dateAdded)-Date.parse(b.dateAdded));
const msgs={};
async function M(cid){if(msgs[cid])return msgs[cid];const cj=await g(`/conversations/search?locationId=${L}&contactId=${cid}&limit=3`);let ms=[];for(const c of cj.conversations||[]){await sleep(80);ms.push(...(((await g(`/conversations/${c.id}/messages?limit=60`)).messages||{}).messages||[]));}return msgs[cid]=ms;}
const ct={};async function C(cid){if(ct[cid])return ct[cid];return ct[cid]=((await g(`/contacts/${cid}`,"2021-07-28")).contact||{});}
const rows=[];
for(const e of list){const t=Date.parse(e.dateAdded);const ms=await M(e.contactId);const c=await C(e.contactId);
 const st=ms.filter(m=>m.direction==="outbound"&&m.source==="app"&&m.userId&&!/ACTIVITY/.test(m.messageType||"")&&Date.parse(m.dateAdded)<=t+60e3).sort((a,b)=>Date.parse(b.dateAdded)-Date.parse(a.dateAdded));
 const book=st.find(m=>/booking|帮你约|帮您预约|Book/i.test(m.body||"")&&t-Date.parse(m.dateAdded)<=30*60e3);
 let who=book?users[book.userId]:(st[0]&&t-Date.parse(st[0].dateAdded)<=15*60e3?users[st[0].userId]:null),how=who?"对话":"";
 rows.push({e,t,c,who,how});}
// companion check
for(const r of rows){if(r.who)continue;
 const mates=rows.filter(o=>o!==r&&Math.abs(o.t-r.t)<=3*60e3);
 const ph=(r.c.phone||"").replace(/\D/g,"").slice(-8);const nm=((r.c.firstName||"")+"").toLowerCase();
 for(const o of mates){const ms=await M(o.e.contactId);if(ms.some(m=>m.direction==="inbound"&&((ph&&(m.body||"").replace(/\D/g,"").includes(ph))||(nm.length>2&&(m.body||"").toLowerCase().includes(nm))))){r.who=o.who||"Anna";r.how=`同伴(${(o.e.title||"").trim()})`;break;}}
 if(!r.who){r.who="Anna";r.how="没有客服对话";}}
for(const r of rows)console.log([ft(r.t),(r.e.title||"").trim(),r.c.phone||"",r.e.cal,f(r.e.startTime),r.e.appointmentStatus,r.who,r.how].join(" | "));
console.log("TOTAL",rows.length);
