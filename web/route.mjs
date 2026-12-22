import {difference,findCrossings} from './route-model.mjs';
import {interval,reportAge} from './model.mjs';

const $=id=>document.getElementById(id);
function el(tag,text,cls) {
 const n=document.createElement(tag);
 if(text!=null)n.textContent=text;
 if(cls)n.className=cls;
 return n;
}
function routeLabel(row){
 return (row.location||row.province||'').split('/').reverse().join(' → ');
}
function lane(name,value,part){
 const box=el('div',null,part);
 const time=Number.isFinite(value?.lower)&&Number.isFinite(value?.upper)?interval(value):value?.raw||'Unavailable';
 box.append(el('span',name),el('strong',time,Number.isFinite(value?.lower)?'':'missing'));
 return box;
}
export function reportCard(report,name,side,settings) {
 const box=el('article',null,'port-card '+side);
 const header=el('div',null,'port-header');
 header.append(el('span',side,'waypoint '+side),el('h2',name));
 box.append(header);
 if(!report){
  box.append(el('p','No current report. Choose a saved date for past waits.','warning'));
  return box;
 }
 box.append(el('p',routeLabel(report),'destination'));
 const wait=el('div',null,'waits');
 wait.append(lane('Travellers',report,'cars'),lane('Commercial',report.commercial,'freight'));
 const timing=el('p',null,'timing');
 timing.append('CBSA reported '+report.local_time.slice(11)+' '+report.reported_zone+' · '+report.local_time.slice(0,10));
 const source=el('div',null,'port-links');
 const age=el('span',null,'age');
 const link=el('a','Office hours ↗','hours-link');
 const office=settings.offices[report.crossing];
 link.href=office?'./offices/'+office+'/':'./offices/';
 link.setAttribute('aria-label','Office hours for '+name+(office?'':' in the CBSA directory'));
 source.append(age,link);
 box.append(wait,timing,source);
 return box;
}

export function updateReport(a,b,settings){
 const now=Date.now();
 const reports=[a,b];
 document.querySelectorAll('#answer .port-card').forEach((card,i)=>{
  const age=card.querySelector('.age');
  if(!age)return;
  const status=reportAge(reports[i].reported_at,now,settings.stale_report_minutes);
  if(age.textContent!==status)age.textContent=status;
  age.classList.toggle('outdated',/STALE|unavailable|future/.test(status));
 });
 if(!b)return;
 const extra=$('detour').valueAsNumber;
 const {reason,lower,upper}=difference(a,b,extra,now,settings.stale_report_minutes);
 let result=reason;
 if(!reason){
  if(lower===0&&upper===0)result='Same estimated time for A and B.';
  else if(lower>0)result='B is '+interval({lower,upper})+' quicker at these waits.';
  else if(upper<0)result='A is '+interval({lower:-upper,upper:-lower})+' quicker at these waits.';
  else if(lower===0)result='B could tie or save up to '+upper+' min.';
  else if(upper===0)result='A could tie or save up to '+(-lower)+' min.';
  else result='The time ranges overlap. Either crossing could be quicker.';
 }
 if($('difference').textContent!==result)$('difference').textContent=result;
 $('sum').textContent=reason?'':('A · '+interval(a)+'    /    B · '+interval(b)+' + '+extra+' min drive');
}

export function finder(latest,choose){
 const input=$('road-search'),list=$('road-list'),form=$('road-form');
 const clear=()=>{
  list.hidden=true;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
 };
 const pick=r=>{
  clear();
  input.value='';
  choose(r.crossing);
 };
 let rows=[],index=-1;
 function mark(i){
  index=i;
  [...list.children].forEach((n,j)=>n.setAttribute('aria-selected',String(j===i)));
  if(i>=0){
   const node=list.children[i];
   input.setAttribute('aria-activedescendant',node.id);
   node.scrollIntoView({block:'nearest'});
  }
 }
 function results(){
  rows=findCrossings([...latest.values()],input.value);
  list.replaceChildren();
  clear();
  index=-1;
  if(!input.value.trim())return;
  for(const [i,r] of rows.entries()){
   const option=el('li');
   option.setAttribute('role','option');
   option.id='port-'+i;
   option.dataset.id=r.crossing;
   option.append(el('strong',r.crossing_name),el('small',routeLabel(r)));
   option.onclick=()=>pick(r);
   list.append(option);
  }
  if(!rows.length)list.append(el('li','No matching reports. Try a crossing name, town or province code.'));
  list.hidden=false;
  input.setAttribute('aria-expanded','true');
 }
 input.oninput=results;
 input.onfocus=results;
 input.onkeydown=e=>{
  if(e.key==='Escape'){clear();return;}
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();
  if(list.hidden)results();
  if(rows.length)mark(e.key==='ArrowDown'?(index+1)%rows.length:(index<1?rows.length:index)-1);
 };
 form.onsubmit=e=>{
  e.preventDefault();
  if(list.hidden)results();
  if(rows.length)pick(rows[Math.max(0,index)]);
  else input.focus();
 };
 // Keep focus in the combobox during a pointer selection.
 list.onmousedown=e=>e.preventDefault();
 document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))clear()});
 form.onfocusout=e=>{if(!form.contains(e.relatedTarget))clear()};
 input.disabled=$('find-port').disabled=false;
}

export function copyView(){
 const button=$('copy-link');
 button.onclick=async ()=>{
  const url=$('permalink').href;
  try {
   await navigator.clipboard.writeText(url);
   if(url===$('permalink').href)button.textContent='Link copied';
  } catch {
   $('manual-url').hidden=false;
   $('manual-url').value=url;
   $('manual-url').select();
  }
 };
}
