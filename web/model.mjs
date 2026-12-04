import {quantile} from './shared.mjs';
export const present=rows=>rows;
export function bounds(rows,p=.5){return{lower:quantile(rows.map(r=>r.lower),p),upper:quantile(rows.map(r=>r.upper),p),n:rows.filter(r=>Number.isFinite(r.lower)&&Number.isFinite(r.upper)).length};}
export function analyse(rows,state,data){const selected=state.facets.crossing_name||data.records.find(r=>r.crossing_name)?.crossing_name,all=data.records.filter(r=>r.crossing_name===selected),historic=all.filter(r=>r.series==='2019 Q4 hourly archive'),current=all.find(r=>r.series==='Current report'),b=bounds(historic),p90=bounds(historic,.9),cells=[];for(let d=0;d<7;d++)for(let h=0;h<24;h++){const subset=historic.filter(r=>r.weekday===d&&r.hour===h),v=bounds(subset);cells.push({weekday:d,hour:h,value:v.upper,detail:v.n?`Median ${v.lower}–${v.upper} minutes from ${v.n} usable reports`:'No usable reports'});}return{metrics:[{label:selected||'Crossing',value:current?.wait||'No current report',note:'Canada-bound traveller traffic'},{label:'2019 usable reports',value:b.n,note:'Missing/conflicting reports excluded'},{label:'2019 median bound',value:b.n?`${b.lower}–${b.upper} min`:'—',note:'No delay preserved as 0–5'},{label:'2019 90th percentile bound',value:p90.n?`${p90.lower}–${p90.upper} min`:'—',note:'Historical sample, not a prediction'}],panels:[{type:'heatmap',title:'2019 Q4 weekday/hour median bounds · '+selected,items:cells,note:'Cells show the upper median bound in minutes. Hover for the interval and sample count. Source-local hours; Mon–Sun. All-crossing views show the first crossing only.'},{type:'line',title:'Monthly percentage meeting service standard · '+selected,unit:'%',items:all.filter(r=>r.series==='Monthly service standard').sort((a,b)=>a.month.localeCompare(b.month)).map(r=>({label:r.month,value:r.service_standard_met_percent})),note:'Monthly percentages are a different series from minute wait estimates.'}]};}

export function reportAge(reported,now=Date.now(),staleMinutes=120){const minutes=(now-Date.parse(reported))/60000;if(!Number.isFinite(minutes))return 'Source time unavailable';if(minutes < -10)return 'Source time is in the future; check the original report';return `${Math.max(0,Math.floor(minutes))} min old${minutes>staleMinutes?' · STALE REPORT':''}`;}

export function dayStats(rows){
 const usable=rows.filter(r=>Number.isFinite(r.lower)&&Number.isFinite(r.upper));
 const median=bounds(usable);
 const high=usable.length?{
  lower:Math.max(...usable.map(r=>r.lower)),
  upper:Math.max(...usable.map(r=>r.upper))
 }:null;
 return {median,high,usable:usable.length,total:rows.length};
}
export function interval(range){
 if(!range||!Number.isFinite(range.lower)||!Number.isFinite(range.upper))return 'Unavailable';
 return (range.lower===range.upper?range.lower:range.lower+'–'+range.upper)+' min';
}
export function daysFor(records,id){
 const days=new Map();
 for(const r of records){
  if(r.crossing!==id||!['Collected reports','2019 Q4 hourly archive'].includes(r.series))continue;
  const day=r.local_time?.slice(0,10);
  if(!day)continue;
  if(!days.has(day))days.set(day,[]);
  days.get(day).push(r);
 }
 for(const rows of days.values())rows.sort((a,b)=>a.local_time.localeCompare(b.local_time));
 return days;
}
