import {txt,el,dom,fmt,signed,pretty,fill,init,shortcut,save} from './common.mjs';
import {list,label,serial,iso,series,read,percentage,streak,baselines,change,compare} from './model.mjs';
const pairs=keys=>keys.map(k=>[k,k]);
init((d,p,q,link,previous)=>{
 const all=list(d.first,d.asof),ends=all.slice(0,-12);
 fill('region',pairs(d.regions),q.get('region'));
 fill('mode',pairs(d.modes),q.get('mode'));
 fill('type',pairs(d.types),q.get('type'));
 fill('end',ends.map(t=>[t,label(t)]),q.get('month'));
 let expanded=false;
 function chooseBase(preferred){
  const prev=list(d.first,el('end').value,12).slice(1);
  fill('base',prev.map(t=>[t.slice(0,4),label(t)]),preferred);
 }
 chooseBase(q.get('year'));
 function render(){
  const k=el('region').value,mode=el('mode').value,t=el('end').value,b=el('base').value;
  const base=b+t.slice(4),kind=el('type').value;
  const x=series(d,k,mode),n=read(d,x,t),old=read(d,x,base),pct=change(n,old);
  shortcut(d.modes,mode,name=>{el('mode').value=name;render()});
  txt('subject',label(t)+' · '+k+' · '+mode);
  txt('total',n==null?'No count':fmt(n)+' trips');
  txt('change',n==null||old==null?'Missing count for this comparison.':signed(n-old)+' trips'+(pct!=null?' ('+percentage(pct)+')':'')+' vs '+label(base));
  const seq=streak(x,serial(t)-serial(d.first));
  txt('streak',seq.length>=2?seq.length+' months in a row with '+(seq.sign>0?'more':'fewer')+' trips than the same month a year earlier.':'');
  const refs=baselines(d,t,b);
  const head=dom('p');head.append(dom('span','Baseline'),dom('span','Trips'),dom('span','Change'));
  el('references').replaceChildren(head,...refs.map(day=>{
   const v=read(d,x,day),row=dom('p');row.append(dom('span',label(day)),dom('span',fmt(v)),dom('b',percentage(change(n,v))));return row;
  }));
  txt('scope','Same-month comparisons use unadjusted counts for all trip lengths. '+(refs.some(day=>day<'2022')&&t>='2022'?'Ferry and vehicle classifications changed in January 2022. See the source notes below.':'The province is where the traveller entered Canada.'));
  const points=list(d.first,t,12),visible=expanded?points:points.slice(0,10);
  if(!visible.includes(base))visible.push(base);
  const seqType=series(d,k,mode,kind);
  const high=Math.max(1,...visible.map(day=>read(d,seqType,day)||0));
  txt('caption',k+' · '+mode+' · '+kind+' · '+label(t).split(' ')[0]+' only. Bars run from zero to '+fmt(high)+' trips. Select an earlier year as the comparison.');
  el('bars').replaceChildren(...visible.slice().reverse().map(day=>{
   const v=read(d,seqType,day),row=dom('button',null,day===t?'bar current':'bar'),track=dom('div'),bar=dom('i');
   row.setAttribute('aria-pressed',String(day===base));row.disabled=day===t||v==null;
   bar.style.width=(v==null?0:v/high*100)+'%';track.append(bar);
   row.append(dom('span',day.slice(0,4)),track,dom('b',fmt(v)));
   row.onclick=()=>{el('base').value=day.slice(0,4);render();el('subject').scrollIntoView({block:'center'})};
   return row;
  }));
  el('more').hidden=points.length<=10;txt('more',expanded?'Show recent years':'Show full history');
  const h=dom('tr');
  for(const title of ['Trip type',label(base),label(t),'Change'])h.append(dom('th',title));
  el('splitHead').replaceChildren(h);
  el('split').replaceChildren(...d.types.map((type,i)=>{
   const v=series(d,k,mode,type),a=read(d,v,base),e=read(d,v,t);
   const row=dom('tr');row.append(dom('th',['All','Same-day','Overnight'][i]),dom('td',fmt(a)),dom('td',fmt(e)),dom('td',percentage(change(e,a))));return row;
  }));
  txt('places',mode+' · all lengths · '+label(t)+' trips and change from '+label(base)+'. Select a region for its history.');
  el('ranking').replaceChildren(...compare(d,t,base,mode).map(r=>{
   const row=dom('button',null,'place');
   row.append(dom('span',r.region),dom('span',fmt(r.n)),dom('b',percentage(r.growth),r.growth>0?'up':r.growth<0?'down':''));
   row.onclick=()=>{el('region').value=r.region;render();el('subject').scrollIntoView({block:'center'})};
   return row;
  }));
  const before=p&&read(p,series(p,k,mode),t);
  txt('revision',before!=null&&n!=null?'The previous edition, saved '+pretty(previous.checked_at.slice(0,10))+', reported '+fmt(before)+' trips for '+label(t)+'. Revision '+signed(n-before)+'.':'No earlier saved count for the selected month and series.');
  el('csv').disabled=!x.length;
  el('csv').onclick=()=>save('return-trips-'+k+'-'+mode,[
   ['Edition through','Entry region','Mode','Month',...d.types,'Year-over-year change (%)'],
   ...all.slice().reverse().map(day=>{
    const n=read(d,x,day),old=read(d,x,iso(serial(day)-12));
    return [d.asof,k,mode,day,...d.types.map(type=>read(d,series(d,k,mode,type),day)),change(n,old)?.toFixed(4)];})
  ]);
  link({region:k,mode,month:t,year:b,type:kind});
 }
 el('end').onchange=()=>{chooseBase(el('base').value);render()};
 el('region').onchange=el('mode').onchange=el('base').onchange=el('type').onchange=render;
 el('more').onclick=()=>{expanded=!expanded;render()};
 render();
});
