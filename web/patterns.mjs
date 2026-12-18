import {monthNames,periods,week,labels,hourly,canadianMonths,usMonths,annualTotal,chartMonths,peaks,csv} from './pattern-model.mjs';

const query=new URLSearchParams(location.search), view=query.get('view');
const $=id=>document.getElementById('bp-'+id);
const el=(tag,text='',cls='')=>{
  const n=document.createElement(tag);
  n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
const number=n=>n==null?'—':n.toLocaleString('en-CA',{maximumFractionDigits:2});
const hours=view==='hours';
const val=id=>$(id).value;
const hoursLabel=h=>String(h).padStart(2,'0')+':00';
const names=hours?Array.from({length:24},(_,i)=>hoursLabel(i)):monthNames;
const stored=new Map();
let meta, groups, yearChoices, selected, seq=0, download, inPercent;
let ca, us, early, quarter, evidence;
const mode=()=>val('direction');
const choose=(field,setting)=>{
  const key=String(setting);
  if([...$(field).options].some(o=>o.value===key))$(field).value=key;
};
function fill(id,pairs,preset) {
  $(id).replaceChildren(...pairs.map(([key,label])=>new Option(label,String(key))));
  choose(id,preset);
}
function populate(id,code,preset) {
  const ports=Object.entries(meta[code]).sort(([,a],[,b])=>a[0].localeCompare(b[0],'en-CA'));
  fill(id,ports.map(([key,[name,place]])=>[key,[name,place,code==='hours'?'':key].filter(Boolean).join(' · ')]),preset);
}
async function file(name) {
  if(!stored.has(name)) {
    const address=new URL('./patterns/'+name+'.json',import.meta.url);
    address.search=new URL(import.meta.url).search;
    const r=await fetch(address);
    if(!r.ok)throw Error('Unavailable file');
    stored.set(name,await r.json());
  }
  return stored.get(name);
}
function reading(row) {
  if(row.high===null)return 'No value';
  const unit=inPercent?'%':hours?' min':'';
  return (row.low===row.high?'':number(row.low)+'–')+number(row.high)+unit;
}
function shortcuts(examples) {
  const links=$('shortcuts');
  links.append(el('strong','Try'));
  for(const [label,preset] of examples) {
    const a=el('a',label);
    a.href='?'+new URLSearchParams({view,...preset});
    links.append(a);
  }
}
function startHours() {
  for(const [id,entry] of Object.entries(early.ports)) {
    if(!meta.hours[id])meta.hours[id]=[entry.sources['2014Q3.csv'][0],entry.sources['2014Q3.csv'][1]+' · Jul–Aug 2014 only'];
    else if(meta.hours[id][1]==='#N/A')meta.hours[id][1]='';
  }
  populate('place','hours','blue-water-bridge');
  fill('stat',Object.entries(labels),'p90');
  const years=[['all','2015–2019'],['early','2010–2014'],...Array.from({length:10},(_,i)=>[2010+i,2010+i]),['2020','Q1 2020 · Jan–Mar']];
  for(const prefix of ['a','b']) {
    fill(prefix+'y',years,'all');
    fill(prefix+'m',[...Object.entries(periods),...monthNames.map((m,i)=>[i+1,m])],prefix==='a'?'summer':'winter');
    fill(prefix+'w',Object.entries(week),'weekend');
  }
  shortcuts([
    ['Blue Water weekends',{}],
    ['Peace Arch · two eras',{place:'peace-arch',ay:'early',by:'all',am:'summer',bm:'summer',hour:'14'}],
    ['Clair · 2014',{place:'clair',ay:'2014',by:'2014',am:'7',bm:'8',aw:'all',bw:'all'}],
    ['Coutts · February',{place:'coutts',ay:'2019',by:'2020',am:'2',bm:'2',aw:'all',bw:'all',hour:'16'}],
    ['Sumas evenings',{place:'sumas',hour:'18'}],
    ['Weekdays at Ambassador Bridge',{place:'ambassador-bridge',am:'all',bm:'all',aw:'weekday',bw:'weekend',stat:'over'}],
    ['Pacific Highway trucks',{place:'pacific-highway',kind:'1',aw:'weekday',bw:'weekday'}],
    ['July at Rainbow Bridge',{place:'rainbow-bridge',am:'7',bm:'7',ay:'2018',by:'2019',aw:'all',bw:'all'}]
  ]);
  return ['place','kind','stat','ay','am','aw','by','bm','bw'];
}
function startTraffic() {
  populate('ca','ca','8135');
  populate('us','us','3004');
  shortcuts([
    ['Douglas & Blaine',{}],
    ['Niagara region',{ca:'4272',us:'0901',year:'2019'}],
    ['Windsor & Detroit',{ca:'4531',us:'3801',year:'2024'}],
    ['Trucks into Pembina',{direction:'us',us:'3401',measure:'Trucks',year:'2023'}]
  ]);
  return ['direction','ca','us','year','measure','scale'];
}
function writeLink() {
  const u=new URLSearchParams({view});
  const fields=hours?['place','kind','stat','ay','am','aw','by','bm','bw']:
    ['direction','year','scale',...(mode()==='us'?[]:['ca']),...(mode()==='ca'?[]:['us']),...(mode()==='us'?['measure']:[])];
  for(const key of fields)u.set(key,val(key));
  u.set(hours?'hour':'month',String(selected+(hours?0:1)));
  $('link').href='?'+u;
  history.replaceState(null,'','?'+u);
}
function makeCSV() {
  const rows=hours?
    [['crossing','lane','year','season_or_month','day','statistic','hour_local','lower','upper','usable','excluded','closed','no_delay']]:
    [['direction','port_code','port','year','measure','month','monthly_count','days_reported','days_in_month','days_suppressed']];
  for(const g of groups)g.points.forEach((r,i)=>{
    rows.push(hours?
      [meta.hours[val('place')][0],$('kind').selectedOptions[0].text,yearLabel(g.year),g.period,g.day,labels[val('stat')],names[i],r.low,r.high,r.n,r.missing,r.closed,r.uncertain]:
      [g.code==='ca'?'Into Canada':'Into US',val(g.code),meta[g.code][val(g.code)][0],val('year'),g.unit,names[i],r.count,r.reported,r.totalDays,r.withheld]);
  });
  if(download)URL.revokeObjectURL(download);
  download=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));
  $('csv').href=download;
}
function seasonLabel(m) {return periods[m]?.split(' · ')[0]||monthNames[+m-1]}
const yearLabel=v=>v==='all'?'2015–2019':v==='early'?'2010–2014':v==='2020'?'Q1 2020':v;
const isEarly=v=>v==='early'||+v<2015;
function availablePeriods(reset) {
  const series=early.ports[val('place')];
  const short=Object.keys(series.sources).length===1;
  for(const k of ['a','b']) {
    for(const opt of $(k+'y').options) {
      opt.disabled=short?opt.value!=='2014':Number(opt.value)<Number(series.first.slice(0,4));
    }
    if(short) {
      choose(k+'y','2014');
      if(reset) {
        choose(k+'m',k==='a'?'7':'8');
        choose(k+'w','all');
      }
    } else if($(k+'y').selectedOptions[0].disabled)choose(k+'y','early');
    const partial=val(k+'y')==='2020';
    for(const opt of $(k+'m').options){
      opt.disabled=partial&&!['all','1','2','3'].includes(opt.value);
      if(opt.value==='all')opt.text=partial?'Jan–Mar':periods.all;
    }
    if($(k+'m').selectedOptions[0].disabled)choose(k+'m','all');
  }
  $('coverage').textContent=(short?'Only a short period was reported. ':'Earlier file coverage · ')+
    series.first+' to '+series.last+' at this port. Gaps are possible.'+
    (short?' This crossing has no later quarterly data.':' The 2010–2014 and 2015–2019 selections use separate files.');
  if(val('ay')==='2020'||val('by')==='2020')
    $('coverage').textContent+=' Q1 2020 covers January through March only. The French file has repeated timestamps. Conflicting readings are excluded by lane. March travel restrictions limit comparisons.';
}
async function getHourly() {
  const code=val('place'), kind=+val('kind'), metric=val('stat');
  const sets=['a','b'].map(k=>({year:val(k+'y'),period:val(k+'m'),day:val(k+'w')}));
  const [old,newer,q1]=await Promise.all([
    sets.some(g=>isEarly(g.year))?file('early-'+code):null,
    sets.some(g=>!isEarly(g.year)&&g.year!=='2020')?file('hours-'+code):null,
    sets.some(g=>g.year==='2020')?file('q1-'+code):null
  ]);
  return sets.map(({year,period,day})=>{
    const older=isEarly(year),partial=year==='2020';
    const title=[partial&&period==='all'?'Jan–Mar':seasonLabel(period),week[day],yearLabel(year)].join(' · ');
    const points=hourly((older?old:partial?q1:newer)[kind],older?early.ports[code].first:partial?quarter.first:meta.first,
      {year:year==='early'?'all':year,period,day,metric});
    return {title,year,period,day,points};
  });
}
function traceHours() {
  const code=val('place'), origins=early.ports[code].sources;
  const box=$('files');
  const lane=val('kind')==='0'?'Travellers Flow':'Commercial Flow';
  box.replaceChildren(el('p','Use the listed office name, Updated local time and '+lane+
    ' for the chosen dates. Keep the final reading per local hour. Links cover the source files for each selected year or range.'));
  const links=new Map();
  for(const g of groups) {
    if(g.year==='2020'){
      const p=quarter.ports[code];
      links.set(quarter.file,p.name+' · '+p.city);
    } else if(isEarly(g.year)) {
      for(const [name,[label]] of Object.entries(origins)) {
        if(name.startsWith('2014Q')&&g.year!=='early'&&g.year!=='2014')continue;
        links.set(name,label);
      }
    } else {
      for(let year=2015;year<=2019;year++)if(g.year==='all'||year===+g.year)
        for(let q=1;q<=4;q++)links.set(year+'Q'+q+'.csv',meta.hours[code][0]);
    }
  }
  if(links.has(quarter.file)){
    const p=quarter.ports[code],laneIndex=+val('kind');
    const field=laneIndex?'Débit / Expéditions commerciales':'Débit / Voyageurs';
    box.append(el('p','Q1 2020 · Nom du bureau, Mise à jour and '+field+'. The zone is printed twice. Across the full quarter at this port, '+number(p.conflicts[laneIndex])+' of '+number(p.hours)+' reported hours had conflicting values in this lane.'));
  }
  const ul=el('ul');
  for(const [name,label] of links) {
    const li=el('li'), a=el('a',name+' · '+label);
    a.href=evidence.files[name].url;
    li.append(a);
    ul.append(li);
  }
  box.append(ul);
  $('proof').hidden=false;
}
async function getTraffic(ticket,preset) {
  const showCA=mode()!=='us',showUS=mode()!=='ca';
  $('ca-field').hidden=!showCA;
  $('us-field').hidden=!showUS;
  $('us-field').classList.toggle('bp-b',mode()==='both');
  $('measure-field').hidden=mode()!=='us';
  const [canadian,american]=await Promise.all([showCA?file('ca-'+val('ca')):null,showUS?file('us-'+val('us')):null]);
  if(ticket!==seq)return;
  ca=canadian;
  us=american;
  const measure=mode()==='both'?'Personal Vehicle Passengers':
    (preset?.get('measure')||val('measure')||'Personal Vehicle Passengers');
  if(showUS)fill('measure',Object.keys(us).sort().map(k=>[k,k]),measure);
  // Keep sparse ports visible, including years where one side lacks data.
  const earliest=showCA?2018:1996,latest=Number((showUS&&!showCA?meta.usLast:meta.caLast).slice(0,4));
  yearChoices=Array.from({length:latest-earliest+1},(_,i)=>earliest+i);
  const preferred=Number(preset?.get('year')||val('year')||2024);
  fill('year',yearChoices.slice().reverse().map(y=>[y,y]),yearChoices.includes(preferred)?preferred:2024);
  const series=[];
  if(showCA)series.push({code:'ca',title:'Into Canada · '+meta.ca[val('ca')][0],unit:'Land travellers',
    months:y=>canadianMonths(ca,y)});
  if(showUS) {
    const category=mode()==='both'?'Personal Vehicle Passengers':val('measure');
    series.push({code:'us',title:'Into the U.S. · '+meta.us[val('us')][0],unit:category,months:y=>usMonths(us,category,y)});
  }
  for(const item of series)item.total=annualTotal(item.months(val('year')));
  const canShare=series.every(item=>item.total>0);
  $('scale').options[1].disabled=!canShare;
  if(!canShare)$('scale').value='counts';
  $('caveat').textContent=(showCA&&showUS?'Compare seasonal timing. Canada counts all land travellers at a reporting point. The U.S. series counts personal vehicle passengers at a port that may span several crossings. Each selection is independent. ':
      showCA?'These are travellers entering Canada by land. A separate commercial code may exist for the same crossing. ':
      'These are entries into U.S. ports on the Canadian border. Passenger and vehicle counts use different units. ')+
    'Annual shares require twelve complete months with a positive total.';
  for(const item of series)item.points=chartMonths(item.months(val('year')),val('scale')==='share');
  return series;
}
function highlight() {
  $('summary').replaceChildren();
  groups.forEach((g,index)=>{
    const block=el('div','',index?'bp-b':'');
    const high=peaks(g.points),p=g.points[high[0]];
    block.append(el('strong',g.title));
    const first=high.length===g.points.length?"All "+high.length+" tied":high.length?names[high[0]]+(high.length>1?' + '+(high.length-1)+' tied':''):'';
    if(hours) {
      const n=g.points.reduce((a,r)=>a+r.n,0),all=g.points.reduce((a,r)=>a+r.n+r.missing,0);
      block.append(el('b',n?first+' · '+reading(p):'No usable reports'),
        el('small',number(n)+' of '+number(all)+' hours usable'+(high.length?' · Highest upper estimate':'')));
    } else {
      const count=g.points.filter(r=>r.count!==null).length;
      block.append(el('b',high.length?first+' · '+reading(p):'No complete months'),
        el('small',g.unit+' · '+(g.total===null?count+' of 12 months available':number(g.total)+' in '+val('year'))));
    }
    $('summary').append(block);
  });
}
// A compact link to the selected data before the controls, including on phones.
function preview() {
  const preview=$('preview');
  const head=el('strong',hours?meta.hours[val('place')][0]+' · '+labels[val('stat')]:val('year')+' · '+(inPercent?'Monthly share':'Monthly entries'));
  const compact=el('span','','bp-spark');
  compact.setAttribute('aria-hidden','true');
  const max=Math.max(1,...groups.flatMap(g=>g.points.map(r=>r.high||0)));
  names.forEach((_,i)=>{
    const pair=el('span');
    groups.forEach((g,j)=>{
      const v=g.points[i].high;
      const bar=el('i','',j?'bp-b':'');
      bar.style.height=(v===null?'0':Math.max(2,v/max*100))+'%';
      pair.append(bar);
    });
    compact.append(pair);
  });
  const caption=el('span',hours?'See all 24 local hours ↓':'See all 12 months ↓');
  preview.replaceChildren(head,compact,caption);
  preview.hidden=false;
}
function draw() {
  const plot=$('plot');
  plot.replaceChildren();
  const high=Math.max(1,...groups.flatMap(g=>g.points.map(r=>r.high||0)));
  plot.style.setProperty('--columns',names.length);
  plot.classList.toggle('hourly',hours);
  names.forEach((name,i)=>{
    const b=el('button','','bp-point');
    b.type='button';
    const marks=el('span','','bp-marks');
    const description=[name];
    groups.forEach((g,j)=>{
      const r=g.points[i];
      const mark=el('span','',j?'bp-b':'');
      mark.style.setProperty('--value',(r.high||0)/high*100+'%');
      mark.style.setProperty('--lower',r.high?r.low/r.high*100+'%':'0%');
      if(r.high===null)mark.classList.add('bp-none');
      else if(!r.high)mark.classList.add('bp-zero');
      mark.append(el('i'));
      marks.append(mark);
      description.push(g.title+' · '+reading(r));
    });
    b.title=description.join(' / ');
    b.setAttribute('aria-label',b.title);
    b.append(marks,el('span',hours?name.slice(0,2):name,'bp-tick'));
    b.addEventListener('click',()=>{selected=i;detail()});
    plot.append(b);
  });
  $('notation').textContent='Scale · 0 to '+number(high)+(inPercent?'%':hours?' minutes':' entries')+
    (hours?' · Local hour at the crossing':' · Highest monthly value shown for each selection');
  $('guide').textContent=hours?
    'Choose any hour to inspect its reports. Stripes span the possible range for “No delay”. A dash marks missing data. Short solid ticks show zero.':
    'Choose a month to see the same month in other years. A dash marks missing or incomplete data. Short solid ticks show zero.';
  preview();
  highlight();
  detail();
  makeCSV();
  if(hours)traceHours();
}
function detail() {
  const readout=$('readout');
  readout.replaceChildren();
  [...$('plot').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
  const title=el('h3',names[selected]+(hours?' local time':' '+val('year')));
  const prev=el('button','←'),next=el('button','→');
  const head=el('div','','bp-step');
  for(const [b,label,delta] of [[prev,'Previous',-1],[next,'Next',1]]) {
    b.type='button';
    b.setAttribute('aria-label',label+(hours?' hour':' month'));
    b.addEventListener('click',()=>{
      selected=(selected+delta+names.length)%names.length;
      detail();
      $('readout').querySelectorAll('button')[delta===1?1:0].focus();
    });
  }
  head.append(prev,title,next);
  readout.append(head);
  const pair=el('div','','bp-two');
  groups.forEach((g,i)=>{
    const r=g.points[selected];
    const card=el('div','',i?'bp-b':'');
    card.append(el('strong',g.title));
    if(hours) {
      card.append(el('b',reading(r)),el('p',number(r.n)+' usable · '+number(r.over)+' over 15 minutes · '+number(r.uncertain)+' marked “No delay”'),
        el('small',number(r.missing)+' excluded hours, including '+number(r.closed)+' closed and '+number(r.unavailable)+' marked not applicable.'));
    } else {
      card.append(el('b',r.count!==null?number(r.count)+' '+g.unit.toLowerCase():'No complete total'));
      if(r.days)card.append(el('small',r.reported+' of '+r.totalDays+' days reported · '+r.withheld+' masked values'));
      if(g.total>0&&r.count!==null)card.append(el('p',number(100*r.count/g.total)+'% of the annual total'));
      const prior=g.months(+val('year')-1)[selected].count;
      if(prior>0 && r.count!==null)card.append(el('p',number(Math.abs(100*(r.count/prior-1)))+'% '+(r.count<prior?'below':r.count>prior?'above':'change from')+' '+names[selected]+' '+(+val('year')-1)));
    }
    pair.append(card);
  });
  readout.append(pair);
  if(!hours)yearly();
  writeLink();
}
function yearly() {
  const wrap=$('yearly');
  wrap.replaceChildren();
  const canadian=groups.find(g=>g.code==='ca');
  if(canadian) {
    const r=canadian.points[selected];
    const box=el('details');
    box.append(el('summary','Daily land travellers · '+canadian.title+' · '+names[selected]+' '+val('year')));
    const grid=el('div','','bp-days');
    const offset=new Date(Date.UTC(+val('year'),selected,1)).getUTCDay();
    'Sun Mon Tue Wed Thu Fri Sat'.split(' ').forEach(d=>grid.append(el('strong',d)));
    const high=Math.max(1,...r.days.map(v=>v||0));
    r.days.forEach((v,i)=>{
      const cell=el('div');
      if(!i)cell.style.gridColumnStart=offset+1;
      cell.append(el('small',i+1),el('strong',v===null?'—':v===-1?'*':number(v)));
      cell.style.backgroundColor='rgba(27,120,112,'+Math.max(0,v/high*.24)+')';
      grid.append(cell);
    });
    box.append(grid,el('p','Darker days have more recorded travellers. An asterisk means the count was masked. A dash means no report.'));
    wrap.append(box);
  }
  wrap.append(el('h3',names[selected]+' through the years'),el('p','Select a year to open it. Bars use counts, even when the monthly chart shows shares. A dash means no complete total.'));
  const rows=yearChoices.slice().reverse().map(y=>[y,groups.map(g=>g.months(y)[selected].count)]);
  const max=Math.max(1,...rows.flatMap(([,counts])=>counts));
  const legend=el('div','','bp-past bp-labels');
  legend.append(el('strong','Year'));
  groups.forEach((g,i)=>legend.append(el('span',g.code==='ca'?'Into Canada':'Into the U.S.',i?'bp-b':'')));
  wrap.append(legend);
  for(const [year,counts] of rows) {
    const b=el('button','','bp-past');
    b.type='button';
    b.setAttribute('aria-pressed',String(year===+val('year')));
    b.append(el('strong',year));
    counts.forEach((count,i)=>{
      const cell=el('span',number(count),i?'bp-b':'');
      cell.style.setProperty('--count',(count||0)*100/max+'%');
      cell.title=groups[i].title+' · '+groups[i].unit;
      cell.setAttribute('aria-label',cell.title+' '+number(count));
      b.append(cell);
    });
    b.addEventListener('click',()=>{
      $('year').value=year;
      refresh();
      $('title').scrollIntoView({block:'start'});
    });
    wrap.append(b);
  }
}
async function refresh(preset) {
  const ticket=++seq;
  $('status').textContent='Opening the historical files…';
  $('status').hidden=false;
  $('results').setAttribute('aria-busy','true');
  try {
    const next=hours?await getHourly():await getTraffic(ticket,preset);
    if(ticket!==seq)return;
    groups=next;
    inPercent=hours?val('stat')==='over':val('scale')==='share';
    $('title').textContent=hours?meta.hours[val('place')][0]+' · '+labels[val('stat')]:
      val('year')+' · '+(inPercent?'Share of the year':'Monthly crossings');
    $('results').removeAttribute('aria-busy');
    $('results').hidden=false;
    $('status').hidden=true;
    draw();
  } catch(e) {
    if(ticket!==seq)return;
    $('status').hidden=false;
    $('status').textContent='This selection could not load. Try another port or open the sources below.';
    $('results').hidden=true;
    $('preview').hidden=true;
    console.error(e);
  }
}
async function init() {
  document.getElementById('wait-view').hidden=true;
  document.getElementById('patterns').hidden=false;
  document.getElementById('current-tab').removeAttribute('aria-current');
  document.getElementById(view+'-tab').setAttribute('aria-current','page');
  document.querySelector('.skip').href='#patterns';
  document.querySelector('.skip').textContent='Skip to historical patterns';
  document.querySelector('a[href="#method"]').href='#bp-method';
  document.querySelector('.jump').hidden=true;
  const hero=document.querySelector('.hero');
  hero.classList.add('bp-hero');
  const preview=el('a');
  preview.id='bp-preview';
  preview.href='#bp-results';
  preview.hidden=true;
  hero.append(preview);
  document.querySelector('.hero .eyebrow').textContent=hours?'ENTERING CANADA · 2010–2019 + Q1 2020':'LAND ENTRIES · CANADA & THE UNITED STATES';
  document.querySelector('.intro').textContent=hours?'Compare local hours for a Canadian port across seasons, years or days of the week. These are historical wait estimates.':
    'Explore travellers entering Canada and people or vehicles entering the United States. Counts describe recorded crossings. For delays, choose Waits by hour.';
  $('question').textContent=hours?'When were waits longer?':'Which months saw more crossings?';
  $(view).hidden=false;
  $(hours?'wait-source':'volume-source').hidden=false;
  const index=Number(query.get(hours?'hour':'month'))-(hours?0:1);
  selected=query.has(hours?'hour':'month')&&Number.isInteger(index)&&index>=0&&index<names.length?index:hours?14:7;
  try {
    meta=await file('ports');
    if(hours)[early,quarter,evidence]=await Promise.all([file('early'),file('q1'),file('wait-sources')]);
    const fields=hours?startHours():startTraffic();
    for(const field of fields) {
      if(query.has(field))choose(field,query.get(field));
      $(field).addEventListener('change',()=>{
        if(hours&&['place','ay','by'].includes(field))availablePeriods(field==='place');
        refresh();
      });
    }
    if(hours)availablePeriods(!query.has('am')&&!query.has('bm'));
    await refresh(query);
  } catch(e) {
    $('status').textContent='The port directory is unavailable. Please reload the page or open the original data below.';
    console.error(e);
  }
}
if(hours||view==='traffic')init();
