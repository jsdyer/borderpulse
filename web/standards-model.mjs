import {csv} from './pattern-model.mjs';

const monthNames = 'January February March April May June July August September October November December'.split(' ');
export function period(stamp) {
  const [year,month]=stamp.split('-').map(Number);
  const start=year-(month<4?1:0);
  return {year,month:name(month),fiscal:start+'-'+String(start+1).slice(-2),label:name(month)+' '+year};
}
function name(n) {return monthNames[n-1]}
export const key=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const percent=n=>(n/100).toFixed(2)+'%';
export function points(n) {
  if(n===null)return '—';
  return (n>0?'+':'')+(n/100).toFixed(2);
}
export function comparison(port,index) {
  const value=port.values[index], prior=port.values[index-12]??null;
  return {value,prior,change:prior===null?null:value-prior};
}
export function select(data,port,month) {
  const picked=data.ports.find(p=>key(p.name)===port)??data.ports.find(p=>p.name==='Douglas (Peace Arch)');
  return {picked,index:data.months.indexOf(data.months.includes(month)?month:'2025-08')};
}
export function tableCSV(data,ports,indices,source) {
  const rows=[['Port of Entry','Month','Fiscal Year','Percentage Met Service Standard','calendar_month',
    'previous_year_same_month_pct','change_percentage_points','source_csv']];
  for(const p of ports)for(const i of indices) {
    const {value,prior,change}=comparison(p,i);
    const date=period(data.months[i]);
    rows.push([p.name,date.month,date.fiscal,percent(value),data.months[i],
      prior===null?'':percent(prior),change===null?'':(change/100).toFixed(2),source]);
  }
  return csv(rows);
}
