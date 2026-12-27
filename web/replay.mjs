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
 for(const row of root.querySelectorAll('.rp-row')){
  row.onclick=()=>show(place.value,row.dataset.at);
 }
}
