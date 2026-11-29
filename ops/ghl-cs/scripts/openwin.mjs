// 24h 窗口还开着 + 我们最后发了信息之后顾客没再回 + 没有预约（排除应聘/内部）
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500*(i+1));continue;}return await r.json();}catch(e){await sleep(2000*(i+1));}}return {};}
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const now=Date.now(),since=now-24*3600e3;
let convs=[],after;
for(let p=0;p<15;p++){const j=await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);const list=j.conversations||[];let stop=false;for(const c of list){if(c.lastMessageDate<since){stop=true;break;}convs.push(c);}if(stop||list.length<100)break;const last=list.at(-1);after=(last.sort&&last.sort[0])||last.lastMessageDate;}
const recruit=/招聘|Recruitment|recruitment|resume/i;
const isStaff=m=>m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&m.status!=="failed";
const f=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
const res=[];
for(const c of convs){await sleep(70);
 const nm=c.fullName||c.contactName||"";if(/^(sans|sww)\b/i.test(nm))continue;
 const ms=(((await g(`/conversations/${c.id}/messages?limit=40`)).messages||{}).messages||[]).filter(m=>!/ACTIVITY|CALL/.test(m.messageType||"")).reverse();
 const ins=ms.filter(m=>m.direction==="inbound");if(!ins.length)continue;
 const tIn=Date.parse(ins.at(-1).dateAdded);if(tIn<since)continue;
 if(ms.some(m=>recruit.test(m.body||"")))continue;
 const outsAfter=ms.filter(m=>m.direction==="outbound"&&m.status!=="failed"&&Date.parse(m.dateAdded)>tIn);
 if(!outsAfter.length)continue; // 顾客最后说话 → 属于“要回”名单，不在这里
 const staffAfter=outsAfter.filter(isStaff);const lastOut=outsAfter.at(-1);
 res.push({nm,ph:c.phone||"",cid:c.contactId,tIn,lastInBody:(ins.at(-1).body||"[附件]").replace(/\s+/g," ").slice(0,60),lastOut:f(lastOut.dateAdded),by:staffAfter.length?(users[staffAfter.at(-1).userId]||"客服(手机/API)"):"只有自动信息",outBody:(staffAfter.at(-1)||lastOut).body?.replace(/\s+/g," ").slice(0,70)||""});
}
const out=[];
for(const o of res){const ct=(await g(`/contacts/${o.cid}`,"2021-07-28")).contact||{};const ap=((await g(`/contacts/${o.cid}/appointments`,"2021-07-28")).events||[]).filter(e=>/confirmed|new|booked/i.test(e.appointmentStatus||"")&&Date.parse(e.startTime)>now-86400e3);await sleep(60);
 o.branch=ct.address1||"-";o.booked=ap.length?ap.map(e=>e.startTime.slice(0,16)).join(","):"";out.push(o);}
out.sort((a,b)=>a.tIn-b.tIn);
for(const o of out){if(o.booked)continue;console.log([o.nm,o.ph,o.branch,"窗口关 "+f(o.tIn+864e5),"剩 "+((o.tIn+864e5-now)/36e5).toFixed(1)+"h","顾客最后: "+o.lastInBody,"我们最后 "+o.lastOut+" ("+o.by+"): "+o.outBody].join(" | "));}
console.log("BOOKED_SKIPPED",out.filter(o=>o.booked).length,"TOTAL",out.filter(o=>!o.booked).length);
