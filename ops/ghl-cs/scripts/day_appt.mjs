// Appointments scheduled ON a given day (by start time), per branch and status.
// Usage: node day_appt.mjs YYYY-MM-DD
const B="https://services.leadconnectorhq.com",L="JOBK6AFJoAgvBGGODD6q";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function g(p,v="2021-04-15"){for(let i=0;i<6;i++){try{const r=await fetch(B+p,{headers:{Authorization:"Bearer x",Version:v}});if(r.status===429||r.status>=500){await sleep(1500);continue;}return await r.json();}catch(e){await sleep(2000);}}return{};}
const day0=Date.parse(process.argv[2]+"T00:00:00+08:00"),day1=day0+86400e3;
const cals=(await g(`/calendars/?locationId=${L}`)).calendars||[];
const rows=[];
for(const c of cals){await sleep(90);const j=await g(`/calendars/events?locationId=${L}&calendarId=${c.id}&startTime=${day0}&endTime=${day1}`);
 for(const e of j.events||[]){if(e.deleted)continue;const t=Date.parse(e.startTime);if(t<day0||t>=day1)continue;
  const ct=((await g(`/contacts/${e.contactId}`,"2021-07-28")).contact||{});
  rows.push([t,new Date(t).toLocaleTimeString("en-GB",{timeZone:"Asia/Kuala_Lumpur",hour:"2-digit",minute:"2-digit"}),(e.title||"").trim(),ct.phone||"",c.name.replace(/^SANS\s+/i,"").replace(/\s+APT$/i,""),e.appointmentStatus]);}}
rows.sort((a,b)=>a[0]-b[0]);
for(const r of rows)console.log(r.slice(1).join(" | "));
const st={};rows.forEach(r=>st[r[5]]=(st[r[5]]||0)+1);
console.log("TOTAL",rows.length,JSON.stringify(st));
