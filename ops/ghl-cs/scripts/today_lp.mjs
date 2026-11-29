const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q",PIPE="sYg6anFDy4ulSXbx8j0F",SRC="rHjutxehegaOX3HfZvY1";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-07-28"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500);continue;}return await r.json();}catch(e){await sleep(2000);}}return{};}
const day=process.argv[2]; const d0=Date.parse(day+"T00:00:00+08:00");
const [y,m,dd]=day.split("-"); const prev=new Date(d0-86400e3); const mdy=d=>`${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}-${d.getUTCFullYear()}`;
const opps=[];let sa,sid;for(let p=0;p<10;p++){const q=new URLSearchParams({location_id:L,pipeline_id:PIPE,date:mdy(prev),endDate:`${m}-${dd}-${y}`,limit:"100",order:"added_desc"});if(sa){q.set("startAfter",sa);q.set("startAfterId",sid);}const j=await g(`/opportunities/search?${q}`);const list=j.opportunities||[];opps.push(...list);const mt=j.meta||{};if(list.length<100||!mt.startAfterId)break;sa=mt.startAfter;sid=mt.startAfterId;}
const t=opps.filter(o=>{const c=Date.parse(o.createdAt);return c>=d0&&c<d0+86400e3;});
const f=x=>new Date(x).toLocaleTimeString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit"});
for(const o of t.sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt))){await sleep(70);const c=(await g(`/contacts/${o.contactId}`)).contact||{};
 const src=((c.customFields||[]).find(x=>x.id===SRC)||{}).value||"(空白)";const at=o.attributions||[];const a=at.find(x=>x.isFirst)||at[0]||{};
 console.log([f(o.createdAt),(c.contactName||o.name),c.phone,src,a.medium||"-",a.utmSource||"",(a.pageUrl||a.url||"").replace(/\?.*/,"").replace("https://",""),c.address1||""].join(" | "));}
console.log("TOTAL",t.length,"now",new Date().toLocaleString("en-GB",{timeZone:"Asia/Kuala_Lumpur"}));
