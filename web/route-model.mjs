// Only preselect familiar pairs. Administrative boundaries alone cannot
// identify usable alternatives and no location permission is needed here.
export function suggestion(id,latest,groups) {
 for(const group of groups) {
  if(group.includes(id))return group.find(other=>other!==id&&latest.has(other))||'';
 }
 return '';
}

const text=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function findCrossings(rows,query){
 const words=text(query).split(' ').filter(Boolean);
 if(!words.length)return [];
 return rows.filter(r=>{
  const key=text([r.crossing_name,r.source_name,r.location,r.province].join(' '));
  return words.every(word=>key.includes(word));
 }).sort((a,b)=>Number(text(b.crossing_name).startsWith(words[0]))-Number(text(a.crossing_name).startsWith(words[0]))||a.crossing_name.localeCompare(b.crossing_name));
}

// B's possible time saving after its extra approach drive. The lower bound
// pairs the shortest A wait with the longest B wait, and conversely.
export function difference(a,b,extra,now,maxAge) {
 const usable=r=>r&&Number.isFinite(r.lower)&&Number.isFinite(r.upper)&&r.lower>=0&&r.lower<=r.upper;
 if(!usable(a)||!usable(b))return {reason:'Both crossings need a reported traveller wait to compare times.'};
 const times=[a,b].map(r=>Date.parse(r.reported_at));
 if(times.some(t=>!Number.isFinite(t)||now-t>maxAge*60000||t>now+10*60000))
  return {reason:'Check the source times. At least one report is old or has an uncertain time.'};
 if(Math.abs(times[0]-times[1])>15*60000)
  return {reason:'The reports are more than 15 minutes apart. Check their local times before comparing.'};
 if(!Number.isInteger(extra)||extra<0||extra>1440)
  return {reason:'Enter extra driving time from 0 to 1,440 whole minutes.'};
 return {lower:a.lower-b.upper-extra,upper:a.upper-b.lower-extra};
}
