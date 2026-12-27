import {chartFor} from './day-chart.mjs';
import {finder,updateReport,reportCard,copyView} from './route.mjs';
import {suggestion} from './route-model.mjs';
import {daysFor,dayStats,interval} from './model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const dayLabel=d=>new Intl.DateTimeFormat('en-CA',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
const stamp=d=>d.replace('T',' ').slice(0,16)+' UTC';
const metric=(label,value)=>{
 const box=el('div');box.append(el('span',label),el('strong',value));return box;
};
function dayCard(day,rows){
 const stats=dayStats(rows),card=el('article',null,'day-card');
 card.append(el('h3',dayLabel(day)));
 const figures=el('div',null,'figures');
 figures.append(metric('Median wait',interval(stats.median)),metric('Highest reported',interval(stats.high)));
 card.append(figures,el('p',stats.usable+' of '+stats.total+' saved traveller reports had usable waits.'));
 if(stats.high && stats.high.upper===stats.high.lower){
  const peak=rows.find(r=>r.lower===stats.high.lower);
  card.append(el('p','First report at the highest value · '+peak.local_time.slice(11)+' '+(peak.reported_zone||'')));
 }
 const detail=el('details'),table=el('table');
 detail.append(el('summary','See reports by local time'));
 const head=table.createTHead().insertRow();
 for(const title of ['Time','Travellers','Commercial'])head.append(el('th',title));
 const body=table.createTBody();
 for(const r of rows){
  const tr=body.insertRow();
  for(const value of [r.local_time.slice(11)+' '+(r.reported_zone||''),r.wait,r.commercial_wait||'Unavailable'])tr.insertCell().textContent=value;
 }
 detail.append(table);card.append(detail);
 const old=rows[0].series==='2019 Q4 hourly archive';
 const source=el('a',old?'Saved 2019 observations':'Saved CBSA observations');
 source.href=old?'./data/baseline.json':'./data/observations.json';
 card.append(source);
 return card;
}
export function startLookup(data,settings,favourites,toggle,pending){
 const crossing=$('crossing'),day=$('day'),compare=$('compare'),answer=$('answer');
 const province=$('crossing-province'),versus=$('versus');
 const regions=new Map(data.records.filter(r=>r.province).map(r=>[r.crossing,r.province]));
 const latest=new Map(data.records.filter(r=>r.series==='Current report').map(r=>[r.crossing,r]));
 const names=new Map(data.records.map(r=>[r.crossing,r.crossing_name]));
 // Include places with only archived reports, even when no current wait is given.
 for(const [id,row] of latest)if(row.province)regions.set(id,row.province);
 for(const area of [...new Set(regions.values())].sort())province.add(new Option(area,area));
 const initial=new URLSearchParams(location.search);
 let ageTimer;
 let selected=initial.get('crossing')||favourites().find(id=>names.has(id))||'peace-arch';
 if(!names.has(selected))selected=latest.keys().next().value;
 let days,dates;
 function visibleCrossings(){
  return [...names.keys()].filter(id=>!province.value||regions.get(id)===province.value).sort((a,b)=>Number(favourites().includes(b))-Number(favourites().includes(a))||names.get(a).localeCompare(names.get(b)));
 }
 function options(){
  crossing.replaceChildren(...visibleCrossings().map(id=>new Option((favourites().includes(id)?'★ ':'')+names.get(id)+(regions.has(id)?' · '+regions.get(id):''),id)));
  crossing.value=selected;
  crossing.title=crossing.selectedOptions[0]?.text||'';
 }
 function setPair(id,choice){
  const sorted=[...latest.values()].filter(r=>r.crossing!==id).sort((a,b)=>
   Number(b.province===regions.get(id))-Number(a.province===regions.get(id))||a.crossing_name.localeCompare(b.crossing_name));
  versus.replaceChildren(new Option('One crossing',''),...sorted.map(r=>new Option(r.crossing_name+' · '+r.province,r.crossing)));
  if(choice==null)choice=suggestion(id,latest,settings.comparison_groups);
  versus.value=choice!==id&&latest.has(choice)?choice:'';
  $('detour').value='0';
 }
 function choose(id,date='',other='',save=true,pair=null){
  selected=id;
  setPair(id,pair);
  options();
  dayOptions(date);
  show(other,save);
 }
 function dayOptions(date){
  days=daysFor(data.records,selected);dates=[...days.keys()].sort().reverse();
  day.replaceChildren(new Option('Latest report',''),...dates.map(d=>new Option(dayLabel(d),d)));
  if(days.has(date))day.value=date;
 }
 function show(other='',save=true){
  clearInterval(ageTimer);
  const report=latest.get(selected),d=day.value;
  answer.replaceChildren(el('h2',names.get(selected)));
  $('compare-label').hidden=!d||dates.length<2;
  $('versus-label').hidden=Boolean(d);
  $('swap-routes').hidden=Boolean(d)||!versus.value||!report;
  $('detour-panel').hidden=Boolean(d)||!versus.value||!report;
  $('stamp').textContent=d?'CBSA · local dates at A':'Feed checked '+stamp(data.checked_at||data.captured_at);
  $('detour').oninput=null;
  $('manual-url').hidden=true;
  $('copy-link').hidden=false;
  $('copy-link').textContent='Copy link';
  compare.replaceChildren(new Option('Just this day',''),...dates.filter(x=>x!==d).map(x=>new Option(dayLabel(x),x)));
  if(other!==d && days.has(other))compare.value=other;
  $('swap-days').hidden=!d||!compare.value;
  $('latest').hidden=!d;
  $('past').hidden=Boolean(d)||!dates.length;
  $('past').textContent=dates.length?'See reports for '+dayLabel(dates[0]):'No saved dates';
  if(!d){
   const otherReport=latest.get(versus.value);
   const cards=el('div',null,'port-pair');
   cards.append(reportCard(report,names.get(selected),'A',settings));
   if(otherReport)cards.append(reportCard(otherReport,otherReport.crossing_name,'B',settings));
   answer.replaceChildren(cards);
   function tick(){updateReport(report,otherReport,settings)}
   tick();
   ageTimer=setInterval(tick,60000);
   $('detour').oninput=tick;
  }else{
   answer.append(el('p','Saved Canada-bound waits · local dates and times reported by CBSA. Only dates with saved reports are listed.'));
   if(compare.value){
    const a=dayStats(days.get(d)),b=dayStats(days.get(compare.value));
    if(a.high && b.high){
     const note=interval(a.median)===interval(b.median)
       ? 'Both days had a median of '+interval(a.median)+'.'
       : 'The reported median was '+interval(a.median)+' on the first day and '+interval(b.median)+' on the second.';
     answer.append(el('p',note+' The highest saved waits were '+interval(a.high)+' and '+interval(b.high)+', respectively.','comparison'));
    }
   }
   const grid=el('div',null,'day-grid');
   for(const date of [d,compare.value].filter(Boolean))grid.append(dayCard(date,days.get(date)));
   answer.append(chartFor([d,compare.value].filter(Boolean).map(date=>({day:date,rows:days.get(date)})),names.get(selected)),grid,el('p','The median is the middle reported wait. A range preserves “No delay” as 0–5 minutes. Closed, missing and conflicting reports are excluded. Gaps and partial days can affect comparisons. These are samples, not forecasts.','help'));
  }
  const url=new URL(location.href);
  url.searchParams.delete('replay');
  url.searchParams.delete('at');
  url.searchParams.set('crossing',selected);
  for(const [name,value] of [['day',d],['compare',compare.value]])value?url.searchParams.set(name,value):url.searchParams.delete(name);
  if(!d)url.searchParams.set('versus',versus.value||'off');
  else url.searchParams.delete('versus');
  url.hash='quick';
  $('permalink').href=url;$('permalink').hidden=false;
  if(save)history.replaceState(null,'',url);
  saveLabel();
 }
 function saveLabel(){
  const saved=favourites().includes(selected);
  $('save-crossing').hidden=false;
  $('save-crossing').textContent=saved?'★ A saved on this device':'☆ Save A';
  $('save-crossing').setAttribute('aria-pressed',String(saved));
 }
 province.disabled=crossing.disabled=versus.disabled=false;
 day.disabled=pending;
 $('swap-routes').onclick=()=>{
  const next=versus.value;
  if(!next)return;
  if(province.value&&province.value!==regions.get(next))province.value='';
  choose(next,'','',true,selected);
 };
 versus.onchange=()=>{
  $('detour').value='0';
  show();
 };
 finder(latest,id=>{
  province.value='';
  choose(id);
  $('quick').scrollIntoView({block:'start'});
  crossing.focus({preventScroll:true});
 });
 copyView();
 province.onchange=()=>{
  if(!province.value||regions.get(selected)===province.value){options();return;}
  // Preserve the old share format. The crossing ID is enough to restore the report.
  const first=visibleCrossings()[0];
  if(first)choose(first);
 };
 $('swap-days').onclick=()=>{
  if(!day.value||!compare.value)return;
  const previous=day.value;
  day.value=compare.value;
  show(previous);
 };
 crossing.onchange=()=>choose(crossing.value);
 day.onchange=()=>show(compare.value);
 compare.onchange=()=>show(compare.value);
 $('latest').onclick=()=>{day.value='';show()};
 $('past').onclick=()=>{day.value=dates[0];show()};
 $('save-crossing').onclick=()=>toggle(selected);
 choose(selected,initial.get('day'),initial.get('compare'),false,initial.get('versus'));
 if((initial.has('versus')&&initial.get('versus')!=='off'&&initial.get('versus')!==versus.value)||(initial.has('crossing')&&initial.get('crossing')!==selected)||initial.get('day')&&initial.get('day')!==day.value||initial.get('compare')&&initial.get('compare')!==compare.value)
  answer.prepend(el('p','Part of this link is unavailable. Check the crossing and dates shown before using the results.','warning'));
 return {
  name:()=>names.get(selected), refresh(){options();saveLabel();},
  withHistory(expanded){
   data=expanded;
   for(const r of data.records){
    if(!names.has(r.crossing))names.set(r.crossing,r.crossing_name);
    if(!regions.has(r.crossing)&&r.province)regions.set(r.crossing,r.province);
   }
   options();
   dayOptions('');
   day.disabled=false;
   $('past').hidden=!dates.length;
   if(dates.length)$('past').textContent='See reports for '+dayLabel(dates[0]);
  }
 };
}
