/* ---------- AQI engine (CPCB) ---------- */
export const EDGES={pm25:[0,30,60,90,120,250,380],pm10:[0,50,100,250,350,430,510],no2:[0,40,80,180,280,400,520],
so2:[0,40,80,380,800,1600,2000],co:[0,1,2,10,17,34,50],o3:[0,50,100,168,208,748,1000]};
export const IDX=[0,50,100,200,300,400,500];
export const CATS=[
{n:"Good",r:"0–50",i:"✔",off:"Minimal impact."},
{n:"Satisfactory",r:"51–100",i:"◔",off:"May cause minor breathing discomfort to sensitive people."},
{n:"Moderate",r:"101–200",i:"▲",off:"May cause breathing discomfort to people with lung disease such as asthma, and discomfort to people with heart disease, children and older adults."},
{n:"Poor",r:"201–300",i:"◆",off:"May cause breathing discomfort to most people on prolonged exposure, and discomfort to people with heart disease."},
{n:"Very Poor",r:"301–400",i:"■",off:"May cause respiratory illness on prolonged exposure."},
{n:"Severe",r:"401–500",i:"✖",off:"May affect healthy people and seriously affect those with existing diseases."}];
export const NAMES={pm25:"PM2.5",pm10:"PM10",no2:"NO₂",so2:"SO₂",co:"CO",o3:"O₃"};
export const UNITS={pm25:"µg/m³",pm10:"µg/m³",no2:"µg/m³",so2:"µg/m³",co:"mg/m³",o3:"µg/m³"};
export const EXPL={pm25:"Fine particles under 2.5 µm; reach deep into lungs and bloodstream. Sources: vehicles, burning, industry.",
pm10:"Coarse dust under 10 µm; irritates eyes, nose and throat. Sources: road and construction dust.",
no2:"Gas from traffic and combustion; can inflame airways, worsens asthma.",
so2:"Gas from burning coal and oil; irritates airways.",
co:"Colourless gas from incomplete combustion; reduces oxygen delivery in blood.",
o3:"Ground-level ozone formed by sunlight acting on vehicle/industry emissions; irritates lungs."};
export function subIndex(p,c){
 if(typeof c!=="number"||!isFinite(c)||c<0||!EDGES[p])return null;
 const e=EDGES[p];
 for(let i=0;i<6;i++)if(c<=e[i+1])return Math.round((IDX[i+1]-IDX[i])/(e[i+1]-e[i])*(c-e[i])+IDX[i]);
 return 500;
}
export function categoryIndex(a){return a<=50?0:a<=100?1:a<=200?2:a<=300?3:a<=400?4:5}
export function computeAqi(r){
 r=r&&typeof r==='object'?r:{};
 const subs={};for(const p in EDGES)subs[p]=subIndex(p,r[p]);
 const v=Object.entries(subs).filter(e=>e[1]!==null);
 if(v.length<3||(subs.pm25===null&&subs.pm10===null))return null;
 const [dominant,aqi]=v.reduce((a,b)=>b[1]>a[1]?b:a);
 return{aqi,dominant,subs,cat:categoryIndex(aqi)};
}
export const SUG=[
["Normal outdoor play and activity is fine.","Enjoy usual outdoor activity.","No special measures needed.","Normal activity is fine."],
["Normal play is fine; watch for coughing.","Usual activity; take breaks if tired.","Usual work; stay hydrated.","Keep reliever medicine handy if prescribed."],
["Shorten intense outdoor play; prefer indoor activity.","Reduce long outdoor exertion.","Take breaks; consider a well-fitted N95/FFP2 mask.","Limit prolonged outdoor exertion; follow your doctor’s plan."],
["Keep children mostly indoors; avoid strenuous play.","Stay indoors where possible; avoid exertion.","Limit time outside; wear a well-fitted N95/FFP2 mask.","Stay indoors; use clean-air rooms or purifiers if available."],
["Keep children indoors; close windows.","Stay indoors; avoid all outdoor exertion.","Avoid outdoor work where possible; N95/FFP2 mask if unavoidable.","Stay indoors; seek medical advice if symptoms appear."],
["Keep children indoors with windows closed.","Stay indoors; avoid any exertion.","Avoid outdoor work; use respirator protection if you must go out.","Stay indoors; contact a doctor promptly if breathing is difficult."]];
export const GROUPS=["Children","Older adults","Outdoor workers","Sensitive individuals (e.g. asthma, heart conditions)"];

export function cleanValue(v){return typeof v==="number"&&Number.isFinite(v)&&v>=0?v:undefined}
export function cleanReading(r){const o={t:r&&r.t};if(r&&typeof r==="object")for(const p in EDGES)o[p]=cleanValue(r[p]);return o}
export function advisoryFor(cat){
 if(!Number.isInteger(cat)||cat<0||cat>5)return null;
 return{official:CATS[cat].off,suggestions:GROUPS.map((g,i)=>({group:g,text:SUG[cat][i]}))};
}
