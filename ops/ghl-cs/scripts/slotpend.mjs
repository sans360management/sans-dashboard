// 今天：客服给了 slot → 顾客回复了 → 之后客服还没回
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500*(i+1));continue;}return await r.json();}catch(e){await sleep(2000*(i+1));}}return {};}
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const d0=Date.parse(process.argv[2]+"T00:00:00+08:00"),now=Date.now();
let convs=[],after;
for(let p=0;p<15;p++){const j=await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);const list=j.conversations||[];let stop=false;for(const c of list){if(c.lastMessageDate<d0){stop=true;break;}convs.push(c);}if(stop||list.length<100)break;const last=list.at(-1);after=(last.sort&&last.sort[0])||last.lastMessageDate;}
const slotRe=/slot|空档|空挡|空位|可预约|available|Weekdays?\s*[:：]|\b\d{1,2}\/\d{1,2}\b.*\d{1,2}\s*(am|pm)|星期[一二三四五六日].*\d+\s*(am|pm|点)/is;
const isStaff=m=>m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&m.status!=="failed";
const f=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit",hour12:false});
const out=[];
for(const c of convs){await sleep(80);
 const ms=(((await g(`/conversations/${c.id}/messages?limit=40`)).messages||{}).messages||[]).filter(m=>!/ACTIVITY|CALL/.test(m.messageType||"")).reverse();
 const staff=ms.filter(isStaff);if(!staff.length)continue;
 const lastStaff=staff.at(-1),tLS=Date.parse(lastStaff.dateAdded);
 const ins=ms.filter(m=>m.direction==="inbound"&&Date.parse(m.dateAdded)>tLS);if(!ins.length)continue;
 if(Date.parse(ins.at(-1).dateAdded)<d0)continue;
 // 最近一轮客服信息里（最后一条客服之前 30 分钟内）有给 slot
 const round=staff.filter(m=>tLS-Date.parse(m.dateAdded)<=30*60e3);
 const slotMsg=round.slice().reverse().find(m=>slotRe.test(m.body||""));
 if(!slotMsg)continue;
 if(/appointment is confirmed|已为您确认|Booking 🥰 待会|proceed with the booking|帮你Booking|帮你们Booking/i.test(lastStaff.body||""))continue;
 out.push({nm:c.fullName||c.contactName,ph:c.phone||"",cid:c.contactId,staff:users[lastStaff.userId]||"客服(手机/API)",tSlot:f(slotMsg.dateAdded),slot:(slotMsg.body||"").replace(/\s+/g," ").slice(0,160),tIn:Date.parse(ins[0].dateAdded),ins:ins.map(m=>f(m.dateAdded)+" "+((m.body||"[附件]").replace(/\s+/g," ").slice(0,90))),lastIn:Date.parse(ins.at(-1).dateAdded)});
}
out.sort((a,b)=>a.tIn-b.tIn);
for(const o of out){const ct=(await g(`/contacts/${o.cid}`,"2021-07-28")).contact||{};await sleep(50);
 console.log(`## ${o.nm} | ${o.ph} | ${ct.address1||"-"} | 客服 ${o.staff} ${o.tSlot} 给slot | 顾客回复后已等 ${Math.round((now-o.tIn)/60e3)} 分钟`);
 console.log("   SLOT: "+o.slot);for(const x of o.ins)console.log("   顾客: "+x);}
console.log("TOTAL",out.length,"convs",convs.length);
