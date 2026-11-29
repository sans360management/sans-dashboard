// 24h 窗口还开着，顾客只有：提交资料 / 分享号码 / 选语言 / Hi —— 没有说过其他话
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500*(i+1));continue;}return await r.json();}catch(e){await sleep(2000*(i+1));}}return {};}
const users={};((await g(`/users/?locationId=${L}`,"2021-07-28")).users||[]).forEach(u=>users[u.id]=u.name);
const now=Date.now(),since=now-24*3600e3;
let convs=[],after;
for(let p=0;p<15;p++){const j=await g(`/conversations/search?locationId=${L}&sortBy=last_message_date&sort=desc&limit=100${after?`&startAfterDate=${after}`:""}`);const list=j.conversations||[];let stop=false;for(const c of list){if(c.lastMessageDate<since){stop=true;break;}convs.push(c);}if(stop||list.length<100)break;const last=list.at(-1);after=(last.sort&&last.sort[0])||last.lastMessageDate;}
const auto=/^(I have submitted my details.*|Contact\s.*Phone Number.*|English|Chinese|Malay|中文|华语|Bahasa Melayu|English please|hi+|hello|hai|yes,? hold my slot)$/is;
const lang=/^(English|Chinese|Malay|中文|华语|Bahasa Melayu|English please)$/i;
const recruit=/招聘|Recruitment|recruitment|Form submitted/;
const f=t=>new Date(t).toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false});
const res=[];
for(const c of convs){await sleep(80);
 const ms=(((await g(`/conversations/${c.id}/messages?limit=40`)).messages||{}).messages||[]).filter(m=>!/ACTIVITY|CALL/.test(m.messageType||"")).reverse();
 const ins=ms.filter(m=>m.direction==="inbound");if(!ins.length)continue;
 const lastIn=Date.parse(ins.at(-1).dateAdded);if(lastIn<since)continue;
 if(ins.some(m=>recruit.test(m.body||"")))continue;
 const bodies=ins.map(m=>(m.body||"").trim());
 if(!bodies.every(b=>b&&auto.test(b)))continue;
 const nm=(c.fullName||c.contactName||"");if(/^(sans|sww)\b/i.test(nm))continue;
 const staff=ms.filter(m=>m.direction==="outbound"&&m.source!=="workflow"&&m.source!=="bulk_actions"&&m.status!=="failed");
 const ls=staff.at(-1);
 const chosen=bodies.filter(b=>lang.test(b));
 res.push({nm,ph:c.phone||"",cid:c.contactId,firstIn:f(ins[0].dateAdded),lastIn,closes:f(lastIn+24*3600e3),left:((lastIn+24*3600e3-now)/36e5).toFixed(1),lang:chosen.at(-1)||"",kind:chosen.length?"选了语言":"只提交资料",staff:ls?`${users[ls.userId]||"客服(手机/API)"} ${f(ls.dateAdded)}${Date.parse(ls.dateAdded)>lastIn?" (之后有回)":""}`:"从没有客服回过"});
}
res.sort((a,b)=>a.lastIn-b.lastIn);
for(const o of res){const ct=(await g(`/contacts/${o.cid}`,"2021-07-28")).contact||{};o.branch=ct.address1||"-";await sleep(50);
 console.log([o.kind,o.nm,o.ph,o.branch,o.lang,"进来 "+o.firstIn,"窗口关 "+o.closes,"剩 "+o.left+"h",o.staff].join(" | "));}
console.log("TOTAL",res.length,"convs",convs.length);
