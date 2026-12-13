export const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const periods = {all:"All months",winter:"Winter · Dec, Jan, Feb",spring:"Spring · Mar–May",summer:"Summer · Jun–Aug",fall:"Fall · Sep–Nov"};
export const week = {all:"All days",weekday:"Monday to Friday",weekend:"Saturday & Sunday",sun:"Sunday",mon:"Monday",tue:"Tuesday",wed:"Wednesday",thu:"Thursday",fri:"Friday",sat:"Saturday"};
export const labels = {median:"Median wait",p90:"90th percentile wait",over:"Share over 15 minutes"};
const seasons = [null,"winter","winter","spring","spring","spring","summer","summer","summer","fall","fall","fall","winter"];
const dow = ["sun","mon","tue","wed","thu","fri","sat"];
export function matches(d, year, period, day) {
  const m=d.getUTCMonth()+1, w=d.getUTCDay();
  return (year==="all"||+year===d.getUTCFullYear()) &&
    (period==="all"||period===seasons[m]||+period===m) &&
    (day==="all"||day===dow[w]||day===(w===0||w===6?"weekend":"weekday"));
}
function percentile(values, metric) {
  // Nearest-rank 90th percentile. Take the midpoint of the two central observations for even medians.
  const n=values.length;
  values.sort((a,b)=>a-b);
  if(metric==="p90")return values[Math.ceil(n*.9)-1];
  return (values[Math.floor((n-1)/2)] + values[Math.floor(n/2)])/2;
}
function summary(values,metric) {
  const valid=values.filter(v=>v!==null&&v>=-1);
  const n=valid.length;
  const point={n,missing:values.length-n,closed:values.filter(v=>v===-2).length,unavailable:values.filter(v=>v===-4).length,
    uncertain:valid.filter(v=>v===-1).length,over:valid.filter(v=>v>15).length,low:null,high:null};
  if(!n)return point;
  if(metric==="over")point.low=point.high=100*point.over/n;
  else {
    point.low=percentile(valid.map(v=>v===-1?0:v),metric);
    point.high=percentile(valid.map(v=>v===-1?5:v),metric);
  }
  return point;
}
export function hourly(series,first,{year,period,day,metric}) {
  const buckets=Array.from({length:24},()=>[]);
  const start=Date.parse(first+"T00:00:00Z");
  for(let i=0;i<series.length;i+=24) {
    if(!matches(new Date(start+i*3600000),year,period,day))continue;
    for(let h=0;h<24;h++)buckets[h].push(series[i+h]);
  }
  return buckets.map(row=>summary(row,metric));
}
export function canadianMonths(daily,year) {
  return monthNames.map((m,i)=>{
    const key=year+"-"+String(i+1).padStart(2,"0");
    const days=daily[key]||Array(new Date(Date.UTC(Number(year),i+1,0)).getUTCDate()).fill(null);
    const values=days.filter(v=>Number.isFinite(v)&&v>=0);
    return {count:values.length===days.length?values.reduce((a,b)=>a+b,0):null, days, totalDays:days.length,reported:values.length,
      withheld:days.filter(v=>v===-1).length};
  });
}
export function usMonths(measures,measure,year) {
  return monthNames.map((m,i)=>({count:measures[measure]?.[year]?.[i]??null}));
}
export function annualTotal(months) {
  return months.length===12&&months.every(r=>Number.isFinite(r.count))?months.reduce((a,b)=>a+b.count,0):null;
}
export function chartMonths(months,share) {
  const total=annualTotal(months);
  return months.map((r,i)=>{
    const value=share?(total?100*r.count/total:null):r.count;
    return {...r,low:value,high:value};
  });
}
export function peaks(points) {
  const valid=points.map((point,i)=>[point.high,i]).filter(r=>Number.isFinite(r[0]));
  if(!valid.length)return [];
  const max=Math.max(...valid.map(([v])=>v));
  return valid.filter(([v])=>v===max).map(([,i])=>i);
}
export function csv(rows) {
  return rows.map(row=>row.map(value=>'"'+String(value??"").replaceAll('"','""')+'"').join(",")).join("\r\n")+"\r\n";
}
