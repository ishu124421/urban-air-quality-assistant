import {cleanValue} from "./aqi.js";
export class ProviderError extends Error{constructor(m){super(m);this.name="ProviderError"}}
const FIELDS={pm25:"pm2_5",pm10:"pm10",no2:"nitrogen_dioxide",so2:"sulphur_dioxide",co:"carbon_monoxide",o3:"ozone"};
const API_URL="https://air-quality-api.open-meteo.com/v1/air-quality";
export function buildUrl(lat,lon){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new ProviderError("Invalid coordinates.");
 const q=new URLSearchParams({latitude:lat.toFixed(2),longitude:lon.toFixed(2),hourly:Object.values(FIELDS).join(","),past_days:"1",forecast_days:"1",timezone:"UTC"});
 return `${API_URL}?${q}`;
}
export function parseOpenMeteo(json,now=Date.now()){
 const h=json&&json.hourly;
 if(!h||!Array.isArray(h.time))throw new ProviderError("Unexpected response from the data provider.");
 const rows=[];
 h.time.forEach((ts,i)=>{
  const t=Date.parse(String(ts)+"Z");
  if(!Number.isFinite(t)||t>now)return;
  const row={t};let n=0;
  for(const [k,f] of Object.entries(FIELDS)){
   let v=cleanValue(Array.isArray(h[f])?h[f][i]:undefined);
   if(v!==undefined&&k==="co")v=Math.round(v)/1000; // µg/m³ → mg/m³ (CPCB unit)
   row[k]=v;if(v!==undefined)n++;
  }
  if(n)rows.push(row);
 });
 if(!rows.length)throw new ProviderError("The provider returned no usable readings for this location.");
 return rows.slice(-24);
}
export async function fetchSeries(lat,lon,{fetchImpl=globalThis.fetch,timeoutMs=8000,now=Date.now()}={}){
 const url=buildUrl(lat,lon),ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeoutMs);
 let res;
 try{res=await fetchImpl(url,{signal:ctl.signal,headers:{Accept:"application/json"}})}
 catch(e){throw new ProviderError(e&&e.name==="AbortError"?"The data provider timed out. Please try again.":"Couldn’t reach the data provider (network error or request blocked).")}
 finally{clearTimeout(timer)}
 if(res.status===429)throw new ProviderError("Rate limit reached. Please wait a minute and try again.");
 if(!res.ok)throw new ProviderError(`The data provider returned an error (HTTP ${Number(res.status)||"unknown"}).`);
 let json;try{json=await res.json()}catch{throw new ProviderError("The data provider sent an unreadable response.")}
 return parseOpenMeteo(json,now);
}
