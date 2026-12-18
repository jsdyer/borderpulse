import {period,key,percent,points,comparison,select,tableCSV} from './standards-model.mjs';
const $=id=>document.getElementById('std-'+id);
function node(tag,text,cls='') {
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  return el;
}
const qs=new URLSearchParams(location.search);
if(qs.get('view')==='standards') start();
async function start() {
  document.getElementById('standards').hidden=false;
  document.getElementById('wait-view').hidden=true;
  document.getElementById('current-tab').removeAttribute('aria-current');
  document.getElementById('standards-tab').setAttribute('aria-current','page');
  document.querySelector('.skip').href='#standards';
  document.querySelector('.skip').textContent='Skip to service standards';
  document.querySelector('a[href="#method"]').href='#std-method';
  document.querySelector('.jump').hidden=true;
  document.querySelector('.hero .eyebrow').textContent='ENTERING CANADA · APRIL 2019 – OCTOBER 2025';
  document.querySelector('.intro').textContent='How often did a port meet its service standard? Compare monthly percentages across 26 ports. For wait estimates in minutes, use Waits by hour.';
  try {
    const data=await load('./patterns/standards.json');
    const sources=await load('./patterns/wait-sources.json');
    const source=sources.files['standards.csv'].url;
    let {picked,index}=select(data,qs.get('port'),qs.get('month'));
    data.ports.forEach(p=>$('port').add(new Option(p.name.trim(),key(p.name))));
    data.months.slice().reverse().forEach(m=>$('month').add(new Option(period(m).label,m)));
    function render(redraw) {
      const month=data.months[index], date=period(month);
      const {value,prior,change}=comparison(picked,index);
      $('port').value=key(picked.name);
      $('month').value=month;
      const url='?'+new URLSearchParams({view:'standards',port:key(picked.name),month});
      $('link').href=url;
      history.replaceState(null,'',url);
      const priorText=prior===null?'No prior-year comparison in this release.':
        points(change)+' percentage points from '+date.month+' '+(date.year-1)+' ('+percent(prior)+').';
      $('answer').replaceChildren(node('strong',percent(value)),node('span',picked.name.trim()+' · '+date.label+
        ' · share of time meeting the standard'),node('span',priorText));
      $('title').textContent=picked.name.trim()+' · time meeting the standard (%)';
      if(redraw) drawGrid(data,picked,i=>{ index=i;render(false); });
      for(const b of $('grid').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.index===index));
      const link=node('a','Original CSV');
      link.href=source;
      $('evidence').replaceChildren(link,document.createTextNode(' · Find “'+picked.name.trim()+'” under Port of Entry, '+
        date.month+' in fiscal year '+date.fiscal+'. Percentage Met Service Standard is '+percent(value)+'.'+
        (prior!==null?' The same month in '+period(data.months[index-12]).fiscal+' was '+percent(prior)+'. The change subtracts that earlier percentage.':'')));
      $('peers').textContent='All ports · '+date.label;
      $('list').replaceChildren();
      const labels=node('div','','std-columns');
      labels.append(node('span','Port of entry'),node('span','Met'),node('span','Change (pp)'));
      $('list').append(labels);
      for(const port of data.ports) {
        const b=node('button','','std-columns');
        b.type='button';
        const result=comparison(port,index);
        b.append(node('span',port.name.trim()),node('b',percent(result.value)),node('span',points(result.change)));
        b.setAttribute('aria-pressed',String(picked===port));
        b.addEventListener('click',()=>{
          picked=port;render(true);
          $('port').focus({preventScroll:true});
          $('panel').scrollIntoView();
        });
        $('list').append(b);
      }
      download('csv',tableCSV(data,[picked],data.months.map((_,i)=>i),source),'cbsa-'+key(picked.name)+'.csv');
      download('all',tableCSV(data,data.ports,[index],source),'cbsa-ports-'+month+'.csv');
    }
    $('port').onchange=()=>{picked=select(data,$('port').value,null).picked;render(true)};
    $('month').onchange=()=>{index=data.months.indexOf($('month').value);render(false)};
    render(true);
    $('panel').hidden=false;
    $('status').hidden=true;
  } catch(e) {
    $('status').textContent='The monthly archive could not be opened. Use the original CSV below.';
    console.error(e);
  }
}
async function load(url) {
  const r=await fetch(url);
  if(!r.ok)throw Error('Archive unavailable');
  return r.json();
}
function download(id,text,filename) {
  const old=$(id).href;
  $(id).href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  $(id).download=filename;
  if(old.startsWith('blob:'))URL.revokeObjectURL(old);
}
function drawGrid(data,port,onChange) {
  const grid=$('grid');
  grid.replaceChildren();
  for(let year=+data.months[0].slice(0,4);year<=+data.months.at(-1).slice(0,4);year++) {
    const row=node('div','','std-year');
    row.append(node('strong',year));
    for(let m=1;m<=12;m++) {
      const stamp=year+'-'+String(m).padStart(2,'0');
      const i=data.months.indexOf(stamp);
      const day=period(stamp);
      const el=node(i<0?'div':'button','','std-cell');
      const value=port.values[i];
      el.append(node('span',day.month.slice(0,3)),node('b',i<0?'—':percent(value)));
      if(i<0)el.setAttribute('aria-label',day.label+' outside release');
      else {
        el.dataset.index=i;
        el.type='button';
        el.setAttribute('aria-label',day.label+' · '+percent(value));
        el.style.setProperty('--shade',Math.min(.59,Math.max(.06,(10000-value)/6900)));
        el.addEventListener('click',()=>onChange(i));
      }
      row.append(el);
    }
    grid.append(row);
  }
}
