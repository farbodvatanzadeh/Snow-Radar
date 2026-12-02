/* Display-only adapter. Forecast objects and control values never pass through the writer. */
(()=>{
 const latin=s=>s.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16))
  .replace(/٫/g,'.').replace(/٬/g,'').replace(/٪/g,'%').replace(/\u200e?−/g,'-');
 const decimal='[+-]?\\d+(?:\\.\\d+)?';
 const clock='\\d{1,2}:\\d{2}(?::\\d{2})?';
 const unit='(?:km/h|°C|cm|mm|km|m|h|%|°|کیلومتر|متر)';
 const separator='(?:\\s*(?:→|…|–|/)\\s*)';
 const measurement=decimal+'(?:\\s*'+unit+'(?![a-zA-Z]))?';
 const pattern=new RegExp([
  '\\d{4}[-/]\\d{1,2}[-/]\\d{1,2}(?:T'+clock+'Z?)?',
  clock+'(?:\\s*[–−-]\\s*'+clock+')?',
  measurement+'(?:'+separator+measurement+')*'
 ].join('|'),'g');
 const units=/^(km\/h|°C|cm|mm|km|m|h|%|°|کیلومتر|متر)$/;
 const pieces=/([+-]?\d+(?:\.\d+)?)(\s*)(km\/h|°C|cm|mm|km|m|h|%|°|کیلومتر|متر)?/g;
 const knownUnits={'متر':'m','کیلومتر':'km'};
 function numberRun(raw) {
  const box=document.createElement('bdi');box.dir='ltr';box.className='sr-reading';
  // Dates, times and ratios must stay one left-to-right run, including separators.
  if(raw.includes(':')||/^\d{4}[-/]\d{1,2}[-/]\d/.test(raw)){
   box.textContent=raw.replace(/(\d:\d\d)\s*[-–]\s*(?=\d+:)/,'$1 – ');return box;
  }
  let end=0;
  for(const part of raw.matchAll(pieces)){
   let gap=raw.slice(end,part.index);
   if(/^\s*\/\s*$/.test(gap))gap=(raw.endsWith('/100')||/\/\s*(100|6)$/.test(raw))?'/':' / ';
   const magnitude=part[3]&&['km/h','°C','cm','mm','km','کیلومتر'].includes(part[3])&&!part[1].includes('.')?part[1]+'.0':part[1];
   box.append(gap,magnitude);
   if(part[3]&&units.test(part[3])){
    const symbol=knownUnits[part[3]]||part[3],u=document.createElement('span');
    if(symbol!=='%'&&symbol!=='°')box.append(' ');
    u.className='sr-reading-unit';u.textContent=symbol;box.append(u);
   }
   end=part.index+part[0].length;
  }
  box.append(raw.slice(end));return box;
 }
 const skipped='script,style,textarea,input,svg,footer,#snowradar-version,.sr-reading,[contenteditable=true]';
 // Read the original model and summary for cards whose legacy text was already rounded.
 // Cache by the identity of the selected forecast, including cached/offline responses.
 const summaries=new WeakMap(),forecastDays=new WeakMap();
 function dateAt(data,index){
  if(!data)return null;
  if(!forecastDays.has(data))forecastDays.set(data,Object.keys(dataDays(data)));
  return forecastDays.get(data)[index];
 }
 const indexOf=e=>Array.prototype.indexOf.call(e.parentElement.children,e);
 function daily(data,day){
  if(!data||!day)return {};
  let days=summaries.get(data);if(!days){days=new Map();summaries.set(data,days)}
  if(!days.has(day))days.set(day,summary(data,day));
  return days.get(day);
 }
 const hourlyWind={'سرعت باد این ساعت':'wind_speed_10m','باد':'wind_speed_10m','تندباد این ساعت':'wind_gusts_10m','تندباد':'wind_gusts_10m'};
 function periodGroups(data,day){
  const h=data?.hourly,ii=dataDays(data)[day]||[];
  return /* production period groups */;
 }
 const periodRows={
  'دما °C':['temperature_2m',max],'حس دما °C':['apparent_temperature',min],
  'باد km/h':['wind_speed_10m',max],'تندباد km/h':['wind_gusts_10m',max]
 };
 function precise(host,original){
  const fixed=(v,unit)=>Number.isFinite(v)?v.toFixed(1)+' '+unit:'—';
  if(host.id==='temperature'||host.matches('#days .day > b')){
   const data=activeData(),day=host.id==='temperature'?selected:dateAt(data,indexOf(host.parentElement));
   const s=daily(data,day);
   return Number.isFinite(s.lo)||Number.isFinite(s.hi)?fixed(s.lo,'°C')+' / '+fixed(s.hi,'°C'):'—';
  }
  if(host.matches('#metrics .metric > b')){
   const key={'حداکثر باد ۸–۱۶':['wind','km/h'],'حداکثر تندباد':['gust','km/h'],'کمینه حس دما':['feel','°C']}[host.previousElementSibling?.textContent];
   if(key)return fixed(daily(activeData(),selected)[key[0]],key[1]);
  }
  if(host.matches('#tlMetrics .metric > b')){
   const key=hourlyWind[host.previousElementSibling?.textContent];
   if(key){const h=activeData()?.hourly,i=h?.time.indexOf(selected+'T'+document.getElementById('tlTime').textContent);return fixed(h?.[key]?.[i],'km/h')}
  }
  if(host.matches('#models .model > span:last-child')){
   return fixed(daily(results[indexOf(host.parentElement)]?.data,selected).hi,'°C');
  }
  if(host.matches('#chart .chartlabel:first-child,.sr3-chart-days button')){
   const data=activeData(),isChoice=host.tagName==='BUTTON',day=dateAt(data,indexOf(isChoice?host:host.parentElement));
   const value=daily(data,day)[chartMode],unit=chartDefs[chartMode]?.[1];
   if(Number.isFinite(value)&&unit){
    const reading=fixed(chartMode==='vis'?value/1000:value,unit);
    if(isChoice)return original.split(' · ')[0]+' · '+reading;
    host.parentElement.title=day+' · '+reading;
    return reading;
   }
  }
  if(host.matches('#periodTable td:not(:first-child)')&&/^[+-]?\d+(?:\.\d+)?$/.test(original)){
   const label=host.parentElement.cells[0].textContent,unit=label.split(' ').pop(),row=periodRows[label];
   if(row){
    const indices=periodGroups(tlData,tlDay)[host.cellIndex-1];
    return fixed(agg(tlData?.hourly,row[0],indices,row[1]),unit);
   }
   if(units.test(unit))return original+(unit==='%'?'':' ')+unit;
  }
  if(host.matches('#compact16Body tbody td .sr-num')){
   const cell=host.closest('td'),label=cell.parentElement.cells[0].textContent;
   const unit=label.split(' ').pop();
   if(units.test(unit)){
    if(unit==='°C'||unit==='km/h'){
     const data=activeData(),day=dateAt(data,cell.cellIndex-1),s=daily(data,day);
     return unit==='°C'?fixed(s.lo,unit)+' / '+fixed(s.hi,unit):fixed(s.gust,unit);
    }
    return original+' '+unit;
   }
  }
  if(host.matches('.sr3-heat-grid button')&&host.title){
   const last=host.title.match(/ ([+-]?\d+\.\d) (?:°C|km\/h)$/);
   if(last)return last[1];
  }
  return original;
 }
 function decorate(t){
  const host=t.parentElement;
  if(!host||host.closest(skipped)||!/[\d۰-۹٠-٩]/.test(t.data))return;
  if(host.tagName==='OPTION'){
   // Native pickers accept plain text only. Keep the form value independent of its label.
   if(!host.hasAttribute('value'))return;
   const label=latin(t.data).replace(/[\u2066\u2069]/g,'').replace(pattern,part=>'\u2066'+part+'\u2069');
   if(t.data!==label)t.data=label;
   return;
  }
  // This legacy chart observes its own container. Style its existing leaf in place.
  if(host.closest('#awSnow')){
   if(host.matches('b.aw-numeric')){
    const parts=t.data.match(/^([+-]?\d+(?:\.\d+)?) (cm)$/);
    if(parts){host.dataset.magnitude=parts[1];host.dataset.unit=parts[2]}
   }
   return;
  }
  // The compass looks up this original Persian label by exact text.
  if(host.matches('#metrics .metric small')&&t.data==='حداکثر باد ۸–۱۶'){
   host.dataset.windLabel='';return;
  }
  const value=precise(host,latin(t.data));
  const out=document.createDocumentFragment();let end=0;
  for(const m of value.matchAll(pattern)){
   // Leave Latin identifiers and release numbers intact.
   if(/[a-zA-Z]/.test(value[m.index-1]||'')||/[a-zA-Z]/.test(value[m.index+m[0].length]||''))continue;
   out.append(value.slice(end,m.index),numberRun(m[0]));end=m.index+m[0].length;
  }
  if(end){out.append(value.slice(end));t.replaceWith(out)}
 }
 function visit(n){
  if(n.nodeType===3){decorate(n);return}
  if(n.nodeType!==1||n.closest(skipped))return;
  const walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),texts=[];
  while(walker.nextNode())texts.push(walker.currentNode);
  texts.forEach(decorate);
 }
 const observer=new MutationObserver(records=>{
  observer.disconnect();
  try{for(const r of records){
   if(r.type==='characterData'){if(r.target.isConnected)visit(r.target)}
   else for(const n of r.addedNodes)if(n.isConnected)visit(n);
  }}finally{watch()}
 });
 function watch(){observer.observe(document.body,{subtree:true,childList:true,characterData:true})}
 visit(document.body);watch();
})();
