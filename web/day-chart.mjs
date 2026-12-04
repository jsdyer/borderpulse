// Local clock time stays on a fixed 24-hour axis. Never join observations
// across gaps or turn a "No delay" interval into a single estimate.
const ns='http://www.w3.org/2000/svg';
function svgNode(tag,attrs,text){
 const n=document.createElementNS(ns,tag);
 for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value);
 if(text!=null)n.textContent=text;
 return n;
}
function html(tag,text,cls){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
const label=d=>new Intl.DateTimeFormat('en-CA',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
const usable=r=>Number.isFinite(r.lower)&&Number.isFinite(r.upper);
const description=r=>r.local_time.slice(11)+' '+(r.reported_zone||'')+' · '+r.wait+(usable(r)&&r.lower!==r.upper?' (No delay)':'');
export function chartFor(groups,name){
 const chart=document.createElement('wait-chart');
 chart.groups=groups;chart.dataset.name=name;
 return chart;
}
class WaitChart extends HTMLElement{
 connectedCallback(){
  this.groups??=JSON.parse(this.dataset.groups||'[]');
  if(!this.groups.length)return;
  this.replaceChildren();
  const title=html('h3',this.dataset.name+' · Canada-bound traveller waits');
  const legend=html('p',null,'legend');
  for(const [cls,text] of [['point','Reported minutes'],['range','No delay (0–5 min)'],['absent','Unusable report']])
   legend.append(html('span',text,cls));
  const note=html('p','Each mark is one saved report at local time. Blank stretches have no saved reports. Select a mark or use the time lists below.','help');
  this.plot=html('div');
  this.choices=html('div',null,'time-choices');
  this.append(title,legend,this.plot,note,this.choices);
  this.groups.forEach(({day,rows},i)=>{
   const field=html('label',label(day));
   const select=html('select');
   rows.forEach((r,j)=>select.add(new Option(description(r),j)));
   select.selectedIndex=rows.reduce((best,r,j)=>(r.lower??-1)>(rows[best].lower??-1)?j:best,0);
   select.onchange=()=>this.draw();
   field.append(select);this.choices.append(field);
  });
  this.draw();
  this.resize=new ResizeObserver(()=>this.draw());
  this.resize.observe(this.plot);
 }
 disconnectedCallback(){this.resize?.disconnect();}
 draw(){
  const width=Math.max(220,this.plot.clientWidth),left=37,right=width-19;
  const peak=Math.max(5,...this.groups.flatMap(g=>g.rows.filter(usable).map(r=>r.upper)));
  const step=[1,2,5,10,15,20,30,45,60,90,120,180,240,360].find(n=>n>=peak/4)||Math.ceil(peak/4);
  const max=Math.ceil(peak/step)*step;
  const compact=width<480,band=compact?240:218,height=band*this.groups.length+23;
  const svg=svgNode('svg',{viewBox:'0 0 '+width+' '+height,width:'100%',height,role:'img','aria-label':'Canada-bound traveller waits in minutes by local report time. All days use zero to '+max+' minutes. Exact reports follow.'});
  const add=(tag,attrs,text)=>svg.appendChild(svgNode(tag,attrs,text));
  const x=hour=>left+hour/24*(right-left);
  const selections=this.choices.querySelectorAll('select');
  this.groups.forEach(({day,rows},i)=>{
   const start=i*band,top=start+(compact?57:36),base=top+132;
   const y=value=>base-value/max*(base-top);
   add('text',{x:0,y:start+17,'font-weight':700,'font-size':14},label(day)+' · minutes');
   add('text',{x:compact?0:right,y:start+(compact?37:17),'text-anchor':compact?'start':'end','font-size':13,'font-weight':700},
    description(rows[selections[i].selectedIndex]));
   for(let value=0;value<=max;value+=step){
    add('line',{x1:left,x2:right,y1:y(value),y2:y(value),stroke:value?'#d9e3dd':'#7b9289'});
    add('text',{x:left-8,y:y(value)+4,'text-anchor':'end'},value);
   }
   for(let hour=0;hour<=24;hour+=width<520?6:3){
    add('line',{x1:x(hour),x2:x(hour),y1:top,y2:base,stroke:'#dae3df','stroke-dasharray':'2 4'});
    add('text',{x:x(hour),y:base+34,'text-anchor':'middle'},String(hour).padStart(2,'0')+':00');
   }
   const marks=rows.map((r,j)=>{
    const [hour,minute]=r.local_time.slice(11,16).split(':').map(Number);
    const cx=x(hour+minute/60),cy=usable(r)?y((r.lower+r.upper)/2):base+13;
    const mark=add('g',{'class':'report-mark'});
    mark.append(svgNode('title',{},description(r)));
    if(!usable(r))mark.append(svgNode('path',{d:`M${cx-3},${cy-3}l6,6m0,-6l-6,6`,stroke:'#7c4a62','stroke-width':2}));
    else if(r.lower!==r.upper)mark.append(svgNode('line',{x1:cx,x2:cx,y1:y(r.lower),y2:y(r.upper),stroke:'#b46605','stroke-width':4,'stroke-linecap':'round'}));
    else mark.append(svgNode('circle',{cx,cy,r:3.6,fill:'#08695d'}));
    mark.append(svgNode('circle',{cx,cy,r:8,fill:'transparent'}));
    mark.onclick=event=>{
     const box=svg.getBoundingClientRect(),px=event.clientX-box.left,py=event.clientY-box.top;
     const distance=m=>Math.hypot(m.cx-px,m.cy-py);
     const nearest=marks.reduce((best,m,k)=>distance(m)<distance(marks[best])?k:best,j);
     selections[i].value=String(nearest);this.draw();
    };
    return {cx,cy};
   });
   const active=marks[selections[i].selectedIndex];
   if(active)add('circle',{...active,r:8,fill:'none',stroke:'#162e42','stroke-width':2,'pointer-events':'none'});
  });
  add('text',{x:width/2,y:height-5,'text-anchor':'middle','font-weight':700},'Local time at the crossing');
  this.plot.replaceChildren(svg);
 }
}
customElements.define('wait-chart',WaitChart);
