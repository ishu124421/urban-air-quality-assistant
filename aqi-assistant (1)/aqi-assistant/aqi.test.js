import test from "node:test";import assert from "node:assert/strict";
import {subIndex,categoryIndex,computeAqi,cleanValue,cleanReading,advisoryFor,CATS} from "./aqi.js";
import {buildUrl,parseOpenMeteo,fetchSeries,ProviderError} from "./provider.js";
test("PM2.5 breakpoints map to CPCB index edges",()=>{
 [[0,0],[30,50],[60,100],[90,200],[120,300],[250,400],[380,500],[999,500]].forEach(([c,a])=>assert.equal(subIndex("pm25",c),a));
 assert.equal(subIndex("pm25",45),75);
});
test("invalid readings give null sub-index",()=>{
 for(const v of [NaN,Infinity,-Infinity,-1,"5",null,undefined,{}])assert.equal(subIndex("pm25",v),null);
 assert.equal(subIndex("xyz",5),null);
});
test("category boundaries",()=>{
 [[0,0],[50,0],[51,1],[100,1],[101,2],[200,2],[201,3],[300,3],[301,4],[400,4],[401,5],[500,5]].forEach(([a,c])=>assert.equal(categoryIndex(a),c,String(a)));
});
test("computeAqi uses max sub-index and reports dominant pollutant",()=>{
 const r=computeAqi({pm25:45,pm10:60,no2:20});
 assert.deepEqual([r.aqi,r.dominant,r.cat],[75,"pm25",1]);
});
test("computeAqi needs >=3 pollutants incl. a PM value",()=>{
 assert.equal(computeAqi({pm25:45,pm10:60}),null);
 assert.equal(computeAqi({no2:20,so2:10,o3:30}),null);
 assert.equal(computeAqi(null),null);
 assert.ok(computeAqi({pm10:60,no2:20,so2:10}));
 assert.equal(computeAqi({pm25:NaN,pm10:60,no2:20}),null);
});
test("cleanValue/cleanReading drop non-finite and negative values",()=>{
 assert.equal(cleanValue(0),0);assert.equal(cleanValue(-0.1),undefined);assert.equal(cleanValue(Infinity),undefined);
 const o=cleanReading({t:1,pm25:5,pm10:"x",no2:NaN,evil:"<img>"});
 assert.deepEqual(o,{t:1,pm25:5,pm10:undefined,no2:undefined,so2:undefined,co:undefined,o3:undefined});
 assert.deepEqual(cleanReading(null),{t:null});
});
test("advisories exist for every category and 4 groups; invalid category is null",()=>{
 CATS.forEach((c,i)=>{const a=advisoryFor(i);assert.equal(a.official,c.off);assert.equal(a.suggestions.length,4);a.suggestions.forEach(s=>assert.ok(s.text))});
 assert.equal(advisoryFor(6),null);assert.equal(advisoryFor(-1),null);assert.equal(advisoryFor("2"),null);
});
const NOW=Date.UTC(2026,10,29,9,30);
const J={hourly:{time:["2026-11-29T08:00","2026-11-29T09:00","2026-11-29T10:00","bad"],
 pm2_5:[10,20,30,40],pm10:[null,50,60,70],nitrogen_dioxide:[5,"x",7,8],sulphur_dioxide:[1,2,3,4],carbon_monoxide:[500,1000,1500,2000],ozone:[30,-5,40,50]}};
test("parseOpenMeteo converts CO, drops future/bad rows, cleans values",()=>{
 const r=parseOpenMeteo(J,NOW);
 assert.equal(r.length,2);assert.equal(r[0].co,0.5);assert.equal(r[0].pm10,undefined);
 assert.equal(r[1].no2,undefined);assert.equal(r[1].o3,undefined);assert.equal(r[1].co,1);
});
test("parseOpenMeteo rejects malformed or empty payloads",()=>{
 assert.throws(()=>parseOpenMeteo(null),ProviderError);
 assert.throws(()=>parseOpenMeteo({hourly:{}}),ProviderError);
 assert.throws(()=>parseOpenMeteo({hourly:{time:["2026-11-29T08:00"],pm2_5:[null]}},NOW),ProviderError);
});
test("buildUrl validates and rounds coordinates",()=>{
 assert.match(buildUrl(22.5726,88.3639),/latitude=22.57&longitude=88.36/);
 for(const [a,b] of [[NaN,1],[91,0],[0,181],[Infinity,0]])assert.throws(()=>buildUrl(a,b),ProviderError);
});
const ok=j=>async()=>({ok:true,status:200,json:async()=>j});
test("fetchSeries success",async()=>assert.equal((await fetchSeries(22.57,88.36,{fetchImpl:ok(J),now:NOW})).length,2));
test("fetchSeries maps 429, HTTP errors, bad JSON, network errors",async()=>{
 await assert.rejects(fetchSeries(1,1,{fetchImpl:async()=>({ok:false,status:429})}),/Rate limit/);
 await assert.rejects(fetchSeries(1,1,{fetchImpl:async()=>({ok:false,status:500})}),/HTTP 500/);
 await assert.rejects(fetchSeries(1,1,{fetchImpl:async()=>({ok:true,status:200,json:async()=>{throw new Error("x")}})}),/unreadable/);
 await assert.rejects(fetchSeries(1,1,{fetchImpl:async()=>{throw new TypeError("secret detail")}}),e=>e instanceof ProviderError&&!/secret/.test(e.message));
});
test("fetchSeries times out",async()=>{
 const hang=(u,{signal})=>new Promise((_,rej)=>signal.addEventListener("abort",()=>rej(Object.assign(new Error("a"),{name:"AbortError"}))));
 await assert.rejects(fetchSeries(1,1,{fetchImpl:hang,timeoutMs:20}),/timed out/);
});
import {decide} from "./assistant.js";
test("decide: invalid category returns null; bad inputs fall back safely",()=>{
 for(const c of [-1,6,1.5,"2",null,undefined])assert.equal(decide({cat:c}),null);
 const d=decide({cat:2,group:"constructor",activity:{},minutes:NaN});
 assert.deepEqual([d.group,d.activity,d.minutes],["general","light",30]);
 assert.equal(decide({cat:2,minutes:99999}).minutes,600);assert.equal(decide({cat:2,minutes:-5}).minutes,5);
});
test("decide: known scenarios",()=>{
 const v=o=>decide(o).key;
 assert.equal(v({cat:0,group:"sensitive",activity:"heavy",minutes:300}),"go");
 assert.equal(v({cat:1,group:"sensitive",activity:"heavy",minutes:300}),"go");
 assert.equal(v({cat:2,group:"children"}),"precautions");
 assert.equal(v({cat:3,activity:"light"}),"precautions");
 assert.equal(v({cat:3,activity:"heavy"}),"reduce");
 assert.equal(v({cat:5,activity:"light"}),"avoid");
 assert.equal(v({cat:3,group:"sensitive",activity:"heavy"}),"avoid");
});
test("decide: risk never decreases as category, sensitivity or exertion increase",()=>{
 for(const g of Object.keys(GS))for(const a of ["light","moderate","heavy"])for(let c=0;c<5;c++)
  assert.ok(decide({cat:c+1,group:g,activity:a}).risk>=decide({cat:c,group:g,activity:a}).risk);
 for(let c=0;c<6;c++){
  assert.ok(decide({cat:c,group:"sensitive"}).risk>=decide({cat:c,group:"general"}).risk);
  assert.ok(decide({cat:c,activity:"heavy"}).risk>=decide({cat:c,activity:"light"}).risk);}
});
test("decide: every verdict has reasons and actions",()=>{
 for(let c=0;c<6;c++){const d=decide({cat:c});assert.ok(d.reasons.length&&d.actions.length&&d.label)}
});
const GS={general:0,outdoor:0,children:1,elderly:1,sensitive:2};
