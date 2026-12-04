// Raw data for the daily appointment report. Self-contained (no other files needed).
// Usage: node daily_report.mjs morning|evening [YYYY-MM-DD]   (default: today, Malaysia time)
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500*(i+1));continue;}return await r.json();}catch(e){await sleep(2000*(i+1));}}return{};}
const mode=process.argv[2]||"evening";
const day=process.argv[3]||new Date(Date.now()+8*3600e3).toISOString().slice(0,10);
const day0=Date.parse(day+"T00:00:00+08:00"),day1=day0+86400e3;
const tm=t=>new Date(t).toLocaleTimeString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit"});
const dt=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const who=m=>m.direction==="inbound"?"顾客":m.source==="workflow"?"自动":m.source==="bulk_actions"?"群发":(users[m.userId]||"客服");
const cals=(await g(`/calendars/?locationId=${L}`)).calendars||[];
const ap=[];
for(const c of cals){await sleep(90);const j=await g(`/calendars/events?locationId=${L}&calendarId=${c.id}&startTime=${day0}&endTime=${day1}`);
 for(const e of j.events||[]){if(e.deleted)continue;const t=Date.parse(e.startTime);if(t<day0||t>=day1)continue;
  ap.push({t,name:(e.title||"").trim(),cid:e.contactId,branch:c.name.replace(/^SANS\s+/i,"").replace(/\s+APT$/i,""),status:e.appointmentStatus});}}
ap.sort((a,b)=>a.t-b.t);
const ok=ap.filter(a=>a.status!=="cancelled"&&a.status!=="invalid");
const per={};ok.forEach(a=>per[a.branch]=(per[a.branch]||0)+1);
console.log(`DATE ${day}  CONFIRMED_PAX ${ok.length}  CANCELLED_APPTS ${ap.length-ok.length}`);
Object.entries(per).sort((a,b)=>b[1]-a[1]).forEach(([b,n])=>console.log(`BRANCH | ${b} | ${n} pax`));
{const cx=[],sn=new Set();for(const a of ap.filter(x=>x.status==="cancelled")){if(sn.has(a.cid))continue;sn.add(a.cid);if(ap.some(x=>x.cid===a.cid&&x.status!=="cancelled"))continue;cx.push(a);}
 console.log(`CANCELLED_CUSTOMERS ${cx.length}  (one per customer, same-day time changes excluded)`);cx.forEach(a=>console.log(`CXL | ${a.branch} | ${a.name} | ${tm(a.t)}`));}
if(mode==="morning")process.exit(0);
console.log("\n=== APPOINTMENTS ===");ap.forEach(a=>console.log(`${tm(a.t)} | ${a.name} | ${a.branch} | ${a.status}`));
async function msgsOf(cid,lim=30){const cs=(await g(`/conversations/search?locationId=${L}&contactId=${cid}&limit=3`)).conversations||[];let ms=[];for(const c of cs){await sleep(80);ms.push(...((((await g(`/conversations/${c.id}/messages?limit=${lim}`)).messages||{}).messages)||[]));}return ms.filter(m=>!/ACTIVITY|CALL/.test(m.messageType||"")).sort((a,b)=>Date.parse(a.dateAdded)-Date.parse(b.dateAdded));}
console.log("\n=== CANCELLED (one per customer; same-day time changes excluded) ===");
const seen=new Set();
for(const a of ap.filter(x=>x.status==="cancelled")){if(seen.has(a.cid))continue;seen.add(a.cid);
 const same=ap.filter(x=>x.cid===a.cid);const sameDayOk=same.some(x=>x.status!=="cancelled");
 const all=((await g(`/contacts/${a.cid}/appointments`)).events||[]).filter(x=>x.appointmentStatus!=="cancelled"&&Date.parse(x.startTime.replace(" ","T")+"+08:00")>=day1);
 console.log(`## ${a.name} | ${same.map(x=>x.branch+" "+tm(x.t)+" "+x.status).join(" ; ")} | ${sameDayOk?"SAME_DAY_RESCHEDULE(不列)":"CANCELLED"} | future appts: ${all.map(x=>x.startTime).join(", ")||"none"}`);
 if(sameDayOk)continue;
 for(const m of (await msgsOf(a.cid))){if(Date.now()-Date.parse(m.dateAdded)>4*86400e3)continue;const w=who(m);if(w==="自动"||w==="群发")continue;console.log(`   ${dt(m.dateAdded)} ${w}：${(m.body||"[附件]").replace(/\s+/g," ").slice(0,160)}`);}}
console.log("\n=== WANTED TODAY BUT NO SLOT (candidates; judge from context) ===");
let convs=[],after;
for(let p=0;p<100;p++){const j=await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);const l=j.conversations||[];let stop=false;for(const c of l){if(c.lastMessageDate<day0){stop=true;break;}convs.push(c);}if(stop||l.length<100)break;const x=l[l.length-1];after=(x.sort&&x.sort[0])||x.lastMessageDate;}
const ask=/today|tdy|tonight|later|今天|今日|今晚|等下|待会|hari ini|walk.?in|petang ni|malam ni/i;
const full=/full|fully booked|no slot|not available|没有空|没空|没位|满了|已满|没有位|penuh|tiada slot|unavailable/i;
for(const c of convs){await sleep(90);
 const ms=((((await g(`/conversations/${c.id}/messages?limit=40`)).messages||{}).messages)||[]).filter(m=>!/ACTIVITY|CALL/.test(m.messageType||"")).reverse().filter(m=>Date.parse(m.dateAdded)>=day0);
 const sf=ms.some(m=>m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&full.test(m.body||""));
 const ca=ms.some(m=>(m.direction==="inbound"||(m.source!=="workflow"&&m.source!=="bulk_actions"&&full.test(m.body||"")))&&ask.test(m.body||""));
 if(!sf||!ca)continue;
 console.log(`## ${c.fullName||c.contactName} ${c.phone||""}`);
 for(const m of ms){const w=who(m);if(w==="自动"||w==="群发")continue;console.log(`   ${tm(m.dateAdded)} ${w}：${(m.body||"[附件]").replace(/\s+/g," ").slice(0,160)}`);}}
console.log("SCANNED_CONVS",convs.length);
