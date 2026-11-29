import fs from "fs";
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<5;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500);continue;}return await r.json();}catch(e){await sleep(2000);}}return {};}
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const f=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit",hour12:false});
const fd=s=>{const d=new Date(s.replace(" ","T")+"+08:00");return d.toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});};
const rows=fs.readFileSync(process.argv[2],"utf8").split("\n").filter(l=>/^\d\d:\d\d \| /.test(l));
const auto=/^(I have submitted my details.*|Contact\s.*Phone Number.*|English|Chinese|Malay|中文|华语|Bahasa Melayu|hi+|hello)$/is;
for(const r of rows){const p=r.split(" | ");const t=p[0],nm=p[1].replace(/ - RM199 WABA/,""),ph=p[2],br=p[7]||"-",src=p[4];
 const c=(await g(`/contacts/search/duplicate?locationId=${L}&number=${encodeURIComponent(ph)}`,"2021-07-28")).contact;
 if(!c){console.log([t,nm,ph,br,"?","找不到联系人"].join(" | "));continue;}
 const ap=((await g(`/contacts/${c.id}/appointments`,"2021-07-28")).events||[]);
 const live=ap.filter(e=>!/cancel/i.test(e.appointmentStatus||""));const canc=ap.filter(e=>/cancel/i.test(e.appointmentStatus||""));
 const cvs=((await g(`/conversations/search?locationId=${L}&contactId=${c.id}`)).conversations||[]);
 let ms=[];for(const x of cvs){const m=((await g(`/conversations/${x.id}/messages?limit=40`)).messages||{}).messages||[];ms.push(...m);}
 ms=ms.filter(m=>!/ACTIVITY/.test(m.messageType||"")).sort((a,b)=>Date.parse(a.dateAdded)-Date.parse(b.dateAdded));
 const ins=ms.filter(m=>m.direction==="inbound");const staff=ms.filter(m=>m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&m.status!=="failed");
 const fails=ms.filter(m=>m.direction==="outbound"&&m.status==="failed");
 const lastIn=ins.at(-1),lastSt=staff.at(-1);
 const realIns=ins.filter(m=>!auto.test((m.body||"").trim()));
 let st;
 if(live.length) st="✅BOOKED "+live.map(e=>fd(e.startTime)).join(",");
 else if(!ins.length) st=fails.length?"❌NO_REPLY_FAILED":"⚪NO_REPLY";
 else if(lastIn && (!lastSt||Date.parse(lastIn.dateAdded)>Date.parse(lastSt.dateAdded))) st=(realIns.length?"🔴WAIT_STAFF":"⚪ONLY_FORM");
 else st="🟡WAIT_CUST";
 if(canc.length&&!live.length) st+=" (cancelled "+canc.length+")";
 const lastCust=(realIns.at(-1)?.body||"").replace(/\s+/g," ").slice(0,60);
 console.log([t,nm,ph,br,src,st,"staff:"+(lastSt?(users[lastSt.userId]||"客服API")+" "+f(lastSt.dateAdded):"-"),"cust:"+lastCust,fails.length?"FAIL:"+(fails.at(-1).error||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,40):""].join(" | "));
 await sleep(80);}
