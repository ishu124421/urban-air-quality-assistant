import {EDGES,CATS,NAMES,UNITS,EXPL,SUG,GROUPS,computeAqi,categoryIndex,cleanReading} from "./aqi.js";
import {fetchSeries,ProviderError} from "./provider.js";
import {decide} from "./assistant.js";
"use strict";
/* ---------- Demo data (sample only, never live) ---------- */
const CITIES={Kolkata:[22.57,88.36,{pm25:78,pm10:140,no2:48,so2:14,co:1.4,o3:38}],
Delhi:[28.61,77.21,{pm25:160,pm10:290,no2:70,so2:20,co:2.2,o3:45}],
Mumbai:[19.08,72.88,{pm25:55,pm10:110,no2:42,so2:16,co:1.1,o3:40}],
Chennai:[13.08,80.27,{pm25:40,pm10:85,no2:30,so2:10,co:0.9,o3:36}],
Bengaluru:[12.97,77.59,{pm25:28,pm10:60,no2:28,so2:8,co:0.8,o3:42}]};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function demoSeries(city,now){
 const base=CITIES[city][2],hr=Math.floor(now/36e5),out=[];
 for(let k=23;k>=0;k--){
  const h=hr-k,r=rng(h*31+city.length*997),hod=new Date(h*36e5).getHours();
  const f=0.75+0.35*Math.cos((hod-8)/24*2*Math.PI)*0.5+0.4*r(),row={t:h*36e5};
  for(const p in base)row[p]=Math.round(base[p]*f*10)/10;
  out.push(row);
 }
 return out;
}
/* ---------- UI ---------- */
const $=id=>document.getElementById(id);
const fmt=t=>new Date(t).toLocaleString([], {dateStyle:"medium",timeStyle:"short"});
/* msg must be a trusted static string; untrusted text goes in detail and is set via textContent */
function status(msg,kind,detail){
 const d=$("status");d.textContent="";if(!msg)return;
 const b=document.createElement("div");b.className="banner "+(kind||"");b.innerHTML=msg;
 if(detail){const s=document.createElement("span");s.textContent=" "+detail;b.append(s)}
 d.append(b);
}
const sel=$("city");
Object.keys(CITIES).forEach(c=>sel.add(new Option(c,c)));
sel.value="Kolkata";
let pos=null;const cache=new Map();
async function load(){
 $("out").hidden=true;
 const live=$("src").value==="live";
 if(live&&!navigator.onLine){status("<strong>You appear to be offline.</strong> Live data needs a connection. Reconnect and press Refresh, or use Demo mode.","warn");return}
 status("Loading air quality data…");
 try{
  const city=sel.value;
  if(!live){render(pos?"Nearest demo city: "+city:city,demoSeries(city,Date.now()).map(cleanReading),false);return}
  const [lat,lon]=pos?[pos.lat,pos.lon]:CITIES[city];
  const key=lat.toFixed(2)+","+lon.toFixed(2),hit=cache.get(key);
  let series;
  if(hit&&Date.now()-hit.at<6e5)series=hit.series;
  else{series=await fetchSeries(lat,lon);cache.set(key,{at:Date.now(),series})}
  render(pos?`Your location (${lat.toFixed(2)}, ${lon.toFixed(2)})`:city,series,true);
 }catch(e){status("<strong>Couldn’t load data.</strong>","err",e instanceof ProviderError?e.message:"Unexpected error. Please try again.")}
}
function render(city,series,live){
 const last=series[series.length-1],res=computeAqi(last);
 if(!res){status("<strong>Not enough data.</strong> CPCB needs at least three pollutants, including PM2.5 or PM10.","warn");return}
 const c=CATS[res.cat];
 status(live?"<strong>Live data</strong> from the Open-Meteo CAMS atmospheric model: modelled estimates for this grid cell, not ground-station readings.":"<strong>DEMO MODE:</strong> these are generated sample values, not live measurements.",live?"":"warn");
 $("out").hidden=false;$("cname").textContent=city;
 $("aqi").textContent=res.aqi;$("aqi").className="big c"+res.cat;
 $("cat").textContent=`${c.i} ${c.n}`;$("cat").className="badge c"+res.cat;
 $("dom").textContent=`Main pollutant: ${NAMES[res.dominant]} · AQI scale 0–500`;
 $("meta").textContent=`Source: ${live?"Open-Meteo CAMS model (live)":"demo sample data (not live)"} · Last updated: ${fmt(last.t)}`;
 $("pols").innerHTML=Object.keys(EDGES).map(p=>{const v=last[p],s=res.subs[p];
  return `<div class="pol"><div class="mut">${NAMES[p]}</div><b>${v??"n/a"}</b> <span class="mut">${v!==undefined?UNITS[p]:""}</span><div class="mut">${s!==null?"Sub-index "+s:"Data missing"}</div></div>`}).join("");
 $("expl").innerHTML=Object.keys(EDGES).map(p=>`<li><strong>${NAMES[p]}:</strong> ${EXPL[p]}</li>`).join("");
 $("off").textContent=c.off;lastCat=res.cat;plan();
 $("sug").innerHTML=SUG[res.cat].map((s,i)=>`<li><strong>${GROUPS[i]}:</strong> ${s}</li>`).join("");
 chart(series);
 $("cats").innerHTML="<tr><th>Category</th><th>AQI</th></tr>"+CATS.map((k,i)=>`<tr><td class="c${i}">${k.i} ${k.n}</td><td>${k.r}</td></tr>`).join("");
 $("src-note").textContent=live?"Data source: Open-Meteo air-quality API (CAMS model). Your location is rounded to 2 decimals for the request and never stored.":"Data source: demo generator (client-side sample data). No personal data is collected or stored.";
}
function chart(series){
 const pts=series.map(r=>({t:r.t,a:(computeAqi(r)||{aqi:0}).aqi}));
 const W=640,H=220,L=36,B=24,mx=Math.max(100,...pts.map(p=>p.a))*1.1;
 const x=i=>L+i*(W-L-8)/(pts.length-1),y=v=>H-B-v/mx*(H-B-8);
 const line=pts.map((p,i)=>`${x(i)},${y(p.a)}`).join(" ");
 const grid=[0,50,100,200,300,400].filter(g=>g<=mx).map(g=>`<line x1="${L}" x2="${W-8}" y1="${y(g)}" y2="${y(g)}" stroke="currentColor" opacity=".15"/><text x="${L-4}" y="${y(g)+4}" text-anchor="end" font-size="11" fill="currentColor">${g}</text>`).join("");
 const lo=Math.min(...pts.map(p=>p.a)),hi=Math.max(...pts.map(p=>p.a));
 $("chart").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of hourly AQI over the last 24 hours, ranging from ${lo} to ${hi}. A data table follows."><g style="color:var(--mut)">${grid}</g>
 <polyline points="${line}" fill="none" stroke="var(--ac)" stroke-width="3"/>
 ${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.a)}" r="3.5" fill="var(--card)" stroke="var(--ac)" stroke-width="2"/>`).join("")}
 <text x="${L}" y="${H-6}" font-size="11" fill="currentColor" style="color:var(--mut)">${new Date(pts[0].t).getHours()}:00</text>
 <text x="${W-8}" y="${H-6}" font-size="11" text-anchor="end" fill="currentColor" style="color:var(--mut)">now</text></svg>`;
 $("tbl").innerHTML="<tr><th>Hour</th><th>AQI</th><th>Category</th></tr>"+pts.map(p=>`<tr><td>${new Date(p.t).getHours()}:00</td><td>${p.a}</td><td>${CATS[categoryIndex(p.a)].n}</td></tr>`).join("");
}
let lastCat=null;
const VC={go:"c0",precautions:"c2",reduce:"c3",avoid:"c4"};
function plan(){
 const box=$("plan-out");box.textContent="";
 const d=lastCat===null?null:decide({cat:lastCat,group:$("pg").value,activity:$("pa").value,minutes:Number($("pm").value)});
 if(!d)return;
 const p=document.createElement("p"),b=document.createElement("span");
 b.className="badge "+VC[d.key];b.textContent=d.icon+" "+d.label;p.append(b);
 const ul=(items)=>{const u=document.createElement("ul");items.forEach(t=>{const li=document.createElement("li");li.textContent=t;u.append(li)});return u};
 box.append(p,ul(d.reasons),ul(d.actions));
}
["pg","pa","pm"].forEach(id=>$(id).addEventListener("input",plan));
sel.onchange=()=>{pos=null;load()};$("src").onchange=load;$("refresh").onclick=load;
$("loc").onclick=()=>{
 if(!navigator.geolocation){status("<strong>Location isn’t supported</strong> by this browser. Choose a city instead.","warn");return}
 status("Requesting your location…");
 navigator.geolocation.getCurrentPosition(p=>{
  pos={lat:p.coords.latitude,lon:p.coords.longitude};
  let best=null,bd=1e9;
  for(const [n,v] of Object.entries(CITIES)){const d=(v[0]-p.coords.latitude)**2+(v[1]-p.coords.longitude)**2;if(d<bd){bd=d;best=n}}
  sel.value=best;load();
 },e=>status(e.code===1?"<strong>Location permission denied.</strong> Nothing was stored. Please choose a city from the list.":"<strong>Couldn’t get your location.</strong> Please choose a city from the list.","warn"),{timeout:8000,maximumAge:600000});
};
addEventListener("offline",load);addEventListener("online",load);
load();
