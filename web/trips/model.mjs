const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export const serial=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7))-1;
export const iso=i=>Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0');
export const label=s=>months[Number(s.slice(5,7))-1]+' '+s.slice(0,4);
export const list=(first,last,step=1)=>Array.from({length:Math.floor((serial(last)-serial(first))/step)+1},(_,i)=>iso(serial(last)-i*step));
export const series=(d,k,mode,kind=d.types[0])=>d.values[[k,mode,kind].join('|')]||[];
export const read=(d,x,t)=>x[serial(t)-serial(d.first)]??null;
export const change=(n,o)=>n==null||o==null||o===0?null:(n-o)/o*100;
export const percentage=p=>p==null?'—':(p>0?'+':'')+p.toFixed(1)+'%';
export function streak(x,i){
 let sign=0,length=0;
 for(let j=i;j>=12;j--){
  if(x[j]==null||x[j-12]==null)break;
  const delta=Math.sign(x[j]-x[j-12]);
  if(delta===0||sign&&delta!==sign)break;
  sign=delta;length++;
 }
 return {sign,length};
}
export function baselines(d,t,b){
 const y=+t.slice(0,4);
 return [...new Set([y-1,+b,...d.baselines])].filter(k=>k>=Number(d.first.slice(0,4))&&k<y).sort((a,b)=>b-a).map(y=>y+t.slice(4));
}
export function compare(d,t,base,mode){
 return d.regions.filter(r=>r!=='Canada').map(region=>{
  const x=series(d,region,mode),n=read(d,x,t),prior=read(d,x,base);
  return {region,n,prior,growth:change(n,prior)};
 }).sort((a,b)=>(b.n??-1)-(a.n??-1)||a.region.localeCompare(b.region));
}
