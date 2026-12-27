import {enableReplay} from './replay.mjs';
import {startLookup} from './lookup.mjs';
import config from './config.mjs';
import {asOf,filterRows,counts,csv,textValue,format} from './shared.mjs';
import {analyse,present,reportAge} from './model.mjs';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(label,url)=>{const a=el('a',label);if(/^https:\/\//.test(url)||/^\.\//.test(url))a.href=url;return a;};
let current,data,history=[],visible=[],page=0,loadVersion=0;const size=40;const state={q:'',facets:{},min:'',max:'',days:'30'};
// Keep examples and source dates beside the active reports on all four tabs.
const tab=new URLSearchParams(location.search).get('view');
const notes=$('site-notes');
if(tab==='standards')$('std-method').before(notes);
else if(tab==='hours'||tab==='traffic')$('bp-method').before(notes);
else $('quick').after(notes);
const showsReports=!['hours','traffic','standards'].includes(tab);
if(showsReports)enableReplay();
else $('road-tools').hidden=$('replay').hidden=true;
const settings=showsReports?await loadJSON('./settings.json').catch(()=>null):null;
let favourites=[];try{favourites=JSON.parse(localStorage.getItem('coolcode:borderpulse:favourites')||'null')||settings?.favourites||[];if(!Array.isArray(favourites))favourites=[];}catch{}
const overview=el('section',undefined,'panel');overview.id='national-current';$('national-slot').append(overview);
let lookup,initialFeed;
function toggleFavourite(id){
 favourites=favourites.includes(id)?favourites.filter(x=>x!==id):[...favourites,id];
 try{localStorage.setItem('coolcode:borderpulse:favourites',JSON.stringify(favourites));}catch{}
 if(data)currentBoard();lookup?.refresh();
}
function inspect(name){state.q=$('query').value='';state.facets={crossing_name:name,series:'Current report'};page=0;makeControls();render();$('advanced').open=true;$('explorer').scrollIntoView();}
$('use-crossing').onclick=()=>inspect(lookup.name());
function currentBoard(){overview.replaceChildren(el('h2',$('snapshot').value==='current'?'Current national reports':'Reports in selected capture'));const tools=el('p');tools.append(link('Official Canadian office hours','https://www.cbsa-asfc.gc.ca/do-rb/menu-eng.html'),' · ',link('U.S.-bound reports from CBP','https://bwt.cbp.gov/'));overview.append(tools,el('p','Entering Canada only. Approach-road queues are excluded. Check office hours before setting out; a wait report does not establish opening hours.'));const list=el('div',undefined,'crossing-cards');for(const r of data.records.filter(r=>r.series==='Current report').sort((a,b)=>Number(favourites.includes(b.crossing))-Number(favourites.includes(a.crossing))||a.crossing_name.localeCompare(b.crossing_name))){const card=el('article',undefined,'crossing-card'),pick=el('button',r.crossing_name);pick.addEventListener('click',()=>{inspect(r.crossing_name);});const fav=el('button',favourites.includes(r.crossing)?'★ Saved':'☆ Save');fav.setAttribute('aria-label','Save '+r.crossing_name);fav.setAttribute('aria-pressed',String(favourites.includes(r.crossing)));fav.addEventListener('click',()=>{toggleFavourite(r.crossing);});card.append(pick,el('p',`${r.location||r.province||''} · Travellers ${r.wait} · Commercial ${r.commercial_wait||'Not in this capture'}`),el('small',`${r.local_time} ${r.reported_zone} · ${$('snapshot').value==='current'?reportAge(r.reported_at,Date.now(),settings.stale_report_minutes):'Archived report'}`),fav);list.append(card);}overview.append(list);}
document.documentElement.style.setProperty('--accent',config.accent);document.documentElement.style.setProperty('--tint',config.tint);
for(const k of ['eyebrow','intro','explorer-title','method-title','cadence'])if(config[k] && $(k))$(k).textContent=config[k];
for(const p of config.method)$('explanation').append(el('p',p));
for(const r of config.related)$('related').append(link(r.label,r.url));
function setOptions(select,values,first){select.replaceChildren();if(first)select.append(new Option(first,''));for(const v of values)select.append(new Option(textValue(v),textValue(v)));}
function makeControls(){
 $('facets').replaceChildren();for(const f of config.facets){const label=el('label',f.label),select=el('select');select.id='filter-'+f.key;setOptions(select,[...new Set(data.records.flatMap(r=>Array.isArray(r[f.key])?r[f.key]:[r[f.key]??'']))].filter(v=>v!=='').sort((a,b)=>String(a).localeCompare(String(b))),'All '+f.label.toLowerCase());select.value=state.facets[f.key]||'';select.addEventListener('change',()=>{state.facets[f.key]=select.value;page=0;render();});label.append(select);$('facets').append(label);}
}
for(const x of config.controls||[]){const label=el('label',x.label),input=el(x.options?'select':'input');input.id='control-'+x.key;if(x.options){for(const o of x.options)input.append(new Option(o.label,o.value));}else{input.type=x.type||'number';input.min='0';input.placeholder=x.placeholder||'No limit';}input.value=x.default??'';state[x.key]=input.value;input.addEventListener('input',async()=>{state[x.key]=input.value;page=0;if(x.key==='province'||x.key==='version'){state.facets={...(config.defaults||{})};await reloadSelection();}else render();});label.append(input);$('extra-controls').append(label);}
function panel(spec){const section=el('section',undefined,'panel');section.append(el('h3',spec.title));if(spec.note)section.append(el('p',spec.note));const items=spec.items||[];
 if(spec.type==='heatmap'){const wrap=el('div',undefined,'heat-scroll'),grid=el('div',undefined,'heatmap');grid.append(el('span',''));for(let h=0;h<24;h++)grid.append(el('span',String(h),'axis'));for(let d=0;d<7;d++){grid.append(el('span',['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][d],'axis'));for(let h=0;h<24;h++){const item=items.find(x=>x.weekday===d&&x.hour===h);const cell=el('div',item?.value==null?'·':Math.round(item.value),'heatcell');cell.style.background=item?.value==null?'#e9eef0':`hsl(188 50% ${Math.max(30,95-Math.min(item.value,90)*.65)}%)`;cell.style.color=item?.value>50?'white':'#142b35';cell.title=item?.detail||'No usable reports';grid.append(cell);}}wrap.append(grid);section.append(wrap);
 }else if(spec.type==='line'){
 const points=items.filter(x=>Number.isFinite(x.value));if(points.length){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 700 180');svg.setAttribute('role','img');svg.setAttribute('aria-label',spec.title);svg.setAttribute('class','spark');let lo=Math.min(...points.map(p=>p.value)),hi=Math.max(...points.map(p=>p.value));if(lo===hi)hi=lo+1;const poly=document.createElementNS(ns,'polyline');poly.setAttribute('points',points.map((p,i)=>`${20+i/Math.max(1,points.length-1)*660},${145-(p.value-lo)/(hi-lo)*125}`).join(' '));poly.setAttribute('fill','none');poly.setAttribute('stroke',config.accent);poly.setAttribute('stroke-width','2');svg.append(poly);section.append(svg,el('p',`${points[0].label} to ${points.at(-1).label} · range ${format(lo)}–${format(hi)} ${spec.unit||''}`));const detail=el('details');detail.append(el('summary','Read chart values'));const list=el('ul');for(const p of points)list.append(el('li',`${p.label}: ${format(p.value)} ${spec.unit||''}`));detail.append(list);section.append(detail);}
 }else {const top=items.slice(0,12),max=Math.max(...top.map(x=>x.value),1);for(const p of top){const row=el('div',undefined,'bar'),name=el('span',p.label,'bar-label');name.title=p.label;const track=el('div',undefined,'bar-track'),fill=el('div',undefined,'bar-fill');fill.style.width=Math.max(0,p.value/max*100)+'%';track.append(fill);row.append(name,track,el('span',format(p.value)+(spec.unit||''),'bar-value'));section.append(row);}if(!top.length)section.append(el('p','No comparable records in this selection.'));}
 return section;
}
function detail(r){$('detail').hidden=false;$('detail').replaceChildren(el('h3',textValue(r[config.columns[0].key])));const dl=el('dl');for(const [k,v] of Object.entries(r)){if(k.startsWith('_')||v===null)continue;dl.append(el('dt',config.labels?.[k]||k.replaceAll('_',' ')));const dd=el('dd');if(k.includes('url')||k==='source'){dd.append(link('Open original source',String(v)));}else dd.textContent=typeof v==='object'&&!Array.isArray(v)?JSON.stringify(v,null,2):Array.isArray(v)&&typeof v[0]==='object'?JSON.stringify(v,null,2):textValue(v);dl.append(dd);}$('detail').append(dl);if(config.id==='contractpatterns'&&r.group_key){const linked=data.records.filter(x=>x.group_key===r.group_key).sort((a,b)=>(a.reporting_quarter||a.date).localeCompare(b.reporting_quarter||b.date));$('detail').append(el('h3','Potentially related disclosures'),el('p',r.link_status+' · reporting quarter does not necessarily date amendment approval.'));const table=el('table'),head=el('tr');for(const t of ['Reference','Type','Reporting quarter','Original value','Incremental amendment','Reported total'])head.append(el('th',t));table.append(head);for(const x of linked){const tr=el('tr');for(const k of ['reference','kind','reporting_quarter','original_value','amendment_value','reported_contract_value'])tr.append(el('td',textValue(x[k])));table.append(tr);}const wrap=el('div',undefined,'table-wrap');wrap.append(table);$('detail').append(wrap);}$('detail').scrollIntoView({behavior:'smooth',block:'nearest'});}
function render(){
 $('detail').hidden=true;currentBoard();
 const filtered=filterRows(data.records,state);visible=present?present(filtered,state,data):filtered;const output=analyse(filtered,state,data);$('metrics').replaceChildren(...output.metrics.map(m=>{const a=el('article',undefined,'metric');a.append(el('span',m.label),el('strong',format(m.value)),el('small',m.note||''));return a;}));$('analysis').replaceChildren(...output.panels.map(panel));
 $('results').textContent=`${visible.length.toLocaleString()} displayed records · ${filtered.length.toLocaleString()} source records in this selection`;$('head').replaceChildren();const tr=el('tr');for(const c of config.columns)tr.append(el('th',c.label));$('head').append(tr);$('rows').replaceChildren();page=Math.max(0,Math.min(page,Math.ceil(visible.length/size)-1));for(const r of visible.slice(page*size,(page+1)*size)){const row=el('tr');config.columns.forEach((c,i)=>{const td=el('td');if(i===0){const b=el('button',textValue(r[c.key]));b.addEventListener('click',()=>detail(r));td.append(b);}else td.textContent=c.money&&Number.isFinite(r[c.key])?'$'+format(r[c.key],2):c.percent&&Number.isFinite(r[c.key])?format(r[c.key],2)+'%':textValue(r[c.key]);row.append(td);});$('rows').append(row);}
 $('empty').hidden=Boolean(visible.length);$('previous').disabled=page===0;$('next').disabled=(page+1)*size>=visible.length;$('page').textContent=`Page ${page+1} of ${Math.max(1,Math.ceil(visible.length/size))}`;$('export').disabled=!visible.length;
}
async function loadJSON(path){const response=await fetch(path);if(!response.ok)throw new Error('Saved data unavailable');if(path.endsWith('.gz')){const stream=response.body.pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(stream).text());}return response.json();}
async function expand(raw){
 const result={...raw,records:[...raw.records]};
 if(raw.source_shards){const shard=raw.source_shards.find(s=>s.province===state.province&&s.version===state.version);if(!shard)throw new Error('Province/version shard unavailable');result.records=await loadJSON('./'+shard.file);result.loaded_shard=shard;}
 if(raw.baseline_file){const [baseline,observations]=await Promise.all([loadJSON(raw.baseline_file),raw.observations_file&&loadJSON(raw.observations_file)]);result.records=[...baseline.records,...result.records];result.baseline=baseline;if(observations){result.records.push(...asOf(observations,raw.captured_at));}}
 return result;
}
async function reloadSelection(){const version=++loadVersion;$('export').disabled=true;$('status').textContent='Loading selected saved dataset…';try{const raw=$('snapshot').value==='current'?current:await loadJSON('./'+$('snapshot').value);const expanded=await expand(raw);if(version!==loadVersion)return;data=expanded;makeControls();metadata();render();}catch(e){if(version===loadVersion){$('snapshot').value=data===initialFeed?'current':history.find(h=>h.captured_at===data.captured_at)?.file||'current';makeControls();render();$('status').textContent='That capture could not be loaded. The previous report is still shown. Try another time.';}console.error(e);}}
function metadata(){
 $('advanced-date').textContent=($('snapshot').value==='current'?'Latest national feed':'Archived national feed')+' · captured '+data.captured_at+'. Change the capture under Compare all crossings. The historical charts describe separate periods.';
 $('status').textContent=`Feed checked ${data.checked_at?.replace('T',' ').slice(0,16)||data.captured_at?.slice(0,10)} UTC · snapshot ${data.captured_at?.slice(0,10)}`;$('coverage').textContent=data.coverage;$('notices').replaceChildren(...(data.warnings||[]).map(w=>el('p',w)));$('sources').replaceChildren(...data.sources.map(s=>{const li=el('li');li.append(link(s.label||new URL(s.url).hostname,s.url));if(s.updated)li.append(el('small',' · source dated '+s.updated));return li;}));$('changes').replaceChildren();const corrected=history.find(h=>h.captured_at===data.captured_at)?.verified_changes;
 const c=corrected??data.changes;
 if(corrected)$('changes').append(el('p','We checked these changes against both saved reports. The original download keeps the earlier, incorrect comparison.'));
 if(c){$('changes').append(el('h3',c.initial?'Baseline established':`${c.added} added · ${c.changed} changed · ${c.removed} absent from this capture`));if(!c.initial&&c.examples.length){const list=el('ul',undefined,'changes-list');for(const e of c.examples){const r=e.after||e.before;list.append(el('li',`${e.kind}: ${r.name||r.title||r.domain||r.institution||r.id}`));}$('changes').append(list);}}
}
$('query').addEventListener('input',()=>{state.q=$('query').value;page=0;render();});$('previous').addEventListener('click',()=>{page--;render();});$('next').addEventListener('click',()=>{page++;render();});$('snapshot').addEventListener('change',async()=>{state.facets={...(config.defaults||{})};page=0;await reloadSelection();});
$('export').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([csv(visible,config.columns)],{type:'text/csv;charset=utf-8'}));const a=link('CSV',u);a.href=u;a.download=config.id+'-filtered.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
// Give the small, most recent feed priority. The archive is much larger.
// A dated link waits for the saved day rather than flashing today's values.
async function loadReports(){
 const initial=new URLSearchParams(location.search);
 try {
  current=await loadJSON('./data/current.json');
  if(!settings)throw Error('Missing settings');
  if(!initial.has('day')&&(!initial.has('crossing')||current.records.some(r=>r.crossing===initial.get('crossing')))){
   lookup=startLookup(current,settings,()=>favourites,toggleFavourite,true);
  }
  const [archive,expanded]=await Promise.all([loadJSON('./data/history.json'),expand(current)]);
  history=archive;
  data=initialFeed=expanded;
  if(lookup)lookup.withHistory(data);
  else lookup=startLookup(data,settings,()=>favourites,toggleFavourite,false);
  $('archive-count').textContent=history.length+' capture'+(history.length===1?'':'s');
  $('archive-date').textContent='Archive began '+history[0].captured_at.slice(0,10);
  for(const h of [...history].reverse()){
   const o=el('option',h.captured_at.replace('T',' ').slice(0,16)+' UTC · '+h.count.toLocaleString()+' records');
   o.value=h.file;
   $('snapshot').append(o);
  }
  for(const h of [...history].reverse().slice(0,16)){
   const li=el('li');
   li.append(el('strong',h.captured_at.slice(0,10)),el('span',h.initial?'First captured baseline':h.added+' added · '+h.changed+' changed · '+h.removed+' removed'),
    el('small',h.count.toLocaleString()+' records'),link('Download capture','./'+h.file));
   $('history').append(li);
  }
  $('use-crossing').disabled=false;
  state.facets={...(config.defaults||{})};
  makeControls();
  metadata();
  render();
 } catch(e) {
  const message=lookup?'Saved days could not load. Latest reports are still shown.':
   'The saved reports could not load. Try reloading or follow the official CBSA link below.';
  if(lookup)$('stamp').textContent=message;
  else $('answer').textContent=message;
  $('status').textContent=message;
  console.error(e);
 }
}
if(showsReports)await loadReports();

function revealAnchor(){
 const target=document.getElementById(location.hash.slice(1));
 if(!target)return;
 const fold=target.closest('details.fold');
 if(fold){fold.open=true;target.scrollIntoView();}
}
document.querySelector('.jump').onclick=()=>{$('national').open=true;};
window.addEventListener('hashchange',revealAnchor);
revealAnchor();
