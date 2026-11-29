import {CATS} from "./aqi.js";
/* Context-based decision logic: AQI category + who + activity + duration -> verdict. Pure and deterministic. */
export const GROUP_SENS={general:0,outdoor:0,children:1,elderly:1,sensitive:2};
export const ACT={light:0,moderate:1,heavy:2};
const BASE=[0,1,2,4,6,8]; // risk contributed by each CPCB category
const V=[{key:"go",label:"Good to go",icon:"✔"},{key:"precautions",label:"Go, with precautions",icon:"▲"},
{key:"reduce",label:"Reduce or shorten outdoor time",icon:"◆"},{key:"avoid",label:"Avoid outdoor activity",icon:"✖"}];
const ACTIONS={
 go:["Normal outdoor activity is fine.","Re-check the AQI if conditions change."],
 precautions:["Prefer greener, lower-traffic routes.","Take breaks; slow down if you cough or feel breathless."],
 reduce:["Shorten the activity or move it indoors.","Avoid busy roads and peak traffic hours.","Wear a well-fitted N95/FFP2 mask if you must go out."],
 avoid:["Stay indoors with windows closed where possible.","Postpone exercise and non-essential trips.","Seek medical advice if you feel unwell or have trouble breathing."]};
export function decide({cat,group="general",activity="light",minutes=30}={}){
 if(!Number.isInteger(cat)||cat<0||cat>5)return null;
 const g=Object.hasOwn(GROUP_SENS,group)?group:"general",a=Object.hasOwn(ACT,activity)?activity:"light";
 const m=Number.isFinite(minutes)?Math.min(600,Math.max(5,Math.round(minutes))):30;
 const long=m>=120?1:0,mods=ACT[a]+GROUP_SENS[g]+long;
 const risk=BASE[cat]+Math.min(mods,cat); // extra factors only matter once air is polluted
 const v=V[risk<=2?0:risk<=4?1:risk<=6?2:3];
 const reasons=[`Current AQI category: ${CATS[cat].n}.`];
 if(GROUP_SENS[g])reasons.push("This group is more sensitive to polluted air.");
 if(ACT[a])reasons.push("Harder exertion means breathing in more polluted air.");
 if(long)reasons.push("Two hours or more outdoors increases exposure.");
 const actions=[...ACTIONS[v.key]];
 if(v.key==="precautions"&&cat>=2)actions.push("Consider a well-fitted N95/FFP2 mask.");
 if(a==="heavy"&&risk>=3)actions.push("Swap intense exercise for a lighter or indoor activity.");
 return{...v,risk,group:g,activity:a,minutes:m,reasons,actions};
}
