// The archive supplies matched, exact waits. The drive is a local what-if only.
export function detour(left,right,extra,via,other){
 if(!Number.isInteger(extra)||extra<0||extra>1440){
  return {verdict:'Check the drive time',equation:'Enter whole minutes from 0 to 1,440.'};
 }
 const total=left+extra;
 const delta=right-total;
 return {
  verdict:delta?`${Math.abs(delta)} min ${delta>0?'faster':'slower'} via ${via}`:'Same time either way',
  equation:`${left} min wait + ${extra} min drive = ${total} min vs ${right} min at ${other}.`
 };
}

function compare(example){
 const row=example.querySelector('.rp-row[aria-pressed=true]');
 const [via,other]=example.querySelectorAll('.rp-head span');
 const input=example.querySelector('.rp-drive input');
 const result=detour(Number(row.dataset.left),Number(row.dataset.right),input.valueAsNumber,via.textContent,other.textContent);
 example.querySelector('.rp-plan h2').textContent=result.verdict;
 example.querySelector('.rp-plan p').textContent=result.equation.replace(/(\d) min\b/g,'$1\u00a0min');
}

// The build renders the diagram from matched reports, independent of live requests.
export function enableReplay(){
 const root=document.getElementById('replay');
 const place=document.getElementById('rp-place');
 const examples=[...root.querySelectorAll('[data-replay]')];
 function show(key,at,write=true){
  const example=examples.find(el=>el.dataset.replay===key) || examples[0];
  for(const el of examples)el.hidden=el!==example;
  place.value=example.dataset.replay;
  const rows=[...example.querySelectorAll('.rp-row')];
  const active=rows.find(el=>el.dataset.at===at) || rows.find(el=>el.dataset.at===example.dataset.start);
  for(const el of rows)el.setAttribute('aria-pressed',String(el===active));
  example.querySelector('.rp-date span').textContent=active.querySelector('b').textContent;
  compare(example);
  example.querySelector('.rp-result').textContent=active.dataset.summary;
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('replay',place.value);
  url.searchParams.set('at',active.dataset.at);
  url.hash='replay';
  example.querySelector('.rp-share').href=url;
  if(write)history.replaceState(null,'',url);
 }
 const query=new URLSearchParams(location.search);
 show(query.get('replay'),query.get('at'),false);
 place.onchange=()=>show(place.value);
 for(const example of examples){
  example.querySelector('.rp-drive input').oninput=()=>compare(example);
 }
 for(const row of root.querySelectorAll('.rp-row')){
  row.onclick=()=>show(place.value,row.dataset.at);
 }
}
