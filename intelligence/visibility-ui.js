/* Independent read-only adapter to the existing global forecast state. */
(()=>{'use strict';const E=globalThis.SnowRadarVisibility,D=document,root=D.getElementById('visibility-risk');if(!E||!root)return;
 const $=id=>D.getElementById('srv-'+id),names={ecmwf_ifs025:'ECMWF',gfs_seamless:'GFS',icon_seamless:'ICON',gem_global:'GEM',jma_seamless:'JMA',ukmo_global_deterministic_10km:'UKMO'};
 const node=(tag,text,parent)=>{const e=D.createElement(tag);if(text!==undefined)e.textContent=String(text);if(parent)parent.append(e);return e};
 const num=v=>Number.isFinite(v)?new Intl.NumberFormat('en-US',{useGrouping:false,maximumFractionDigits:1}).format(v):'—';
 const quantity=(v,unit,precision)=>Number.isFinite(v)?v.toFixed(precision)+(unit==='%'?'':' ')+unit:'—';
 const meters=v=>quantity(v,'m',0);
 const warning={unknown:'داده دید مستقل موجود نیست؛ خطر نامشخص است.',severe:'هشدار شدید آزمایشی دید: دست‌کم دو مدل در همین ساعت دید کمتر از ۵۰۰ متر پیش‌بینی می‌کنند.',poor:'دست‌کم یک مدل دید کمتر از ۱ کیلومتر پیش‌بینی می‌کند؛ احتیاط و بررسی وضعیت پیست لازم است.',reduced:'دست‌کم یک مدل دید کمتر از ۲ کیلومتر پیش‌بینی می‌کند.',no_signal:'هشدار چندمدلی فعال نیست؛ این به معنی تضمین دید مناسب نیست.'};
 const short={unknown:'اطلاعات ناکافی',severe:'خطر کاهش شدید دید',poor:'دید ضعیف',reduced:'کاهش دید',no_signal:'بدون هشدار کاهش دید'};
 const distance=v=>!Number.isFinite(v)?'—':v>=1000?(v/1000).toFixed(1)+' km':v.toFixed(0)+' m';
 let operationReports=globalThis.SnowRadarOperationalReports||[],operationText=null;
 function readOperationsCache(){try{const raw=localStorage.getItem('snowradar-intelligence-v1');if(raw===operationText)return false;operationText=raw;const report=JSON.parse(raw);const map=new Map((globalThis.SnowRadarOperationalReports||[]).map(r=>[r.id,r]));if(Array.isArray(report?.operations))for(const r of report.operations.slice(0,10000))if(r&&typeof r.id==='string'&&typeof r.localDate==='string'&&Array.isArray(r.slopes)&&r.numericalTrainingEligible===false)map.set(r.id,r);operationReports=[...map.values()].sort((a,b)=>b.localDate.localeCompare(a.localDate));return true}catch{return false}}
 let current=null,currentContext='',lastResults,lastEnsemble,lastContext='',scheduled=0,detailDirty=true;
 const intel=node('details');intel.id='srv-intelligence';intel.className='srv';node('summary','جزئیات تخصصی دید و مه',intel);const context=node('p','',intel),chart=node('div',undefined,intel),hourly=node('div',undefined,intel),air=node('div',undefined,intel),history=node('div',undefined,intel);
 const host=$('detail-host')||D.getElementById('sri-body');
 host?.append(intel);
 const technical=$('technical');
 const panes={};
 if(technical){
  const sections=[
   ['models','مقایسه پیش‌بینی مدل‌ها',[context,$('models'),$('daily')]],
   ['hours','تحلیل ساعتی دید',[hourly,$('hours')]],
   ['chart','نمودار اختلاف مدل‌ها',[chart]],
   ['air','تحلیل شرایط تشکیل مه',[air,$('fog')]],
   ['history','تاریخچه فعالیت و تعطیلی پیست',[history]],
   ['science','منابع و محدودیت‌های علمی',[technical.querySelector(':scope > p:last-child')]]
  ];
  for(const [id,title,children] of sections){
   const pane=node('details',undefined,intel);pane.id='srv-pane-'+id;
   node('summary',title,pane);pane.append(...children.filter(Boolean));panes[id]=pane;
   pane.addEventListener('toggle',()=>{detailDirty=true;renderDetails()});
  }
 }
 const expanded=id=>!panes[id]||panes[id].open;
 const link=D.getElementById('sri-fog-link');
 link?.addEventListener('click',()=>{$('fold').open=true;intel.open=true});
 for(const detail of [intel,...Object.values(panes),D.getElementById('sri-advanced')].filter(Boolean)){
  const key='snowradar-open-'+detail.id;
  try{detail.open=localStorage.getItem(key)==='true'}catch{}
  detail.addEventListener('toggle',()=>{try{localStorage.setItem(key,String(detail.open))}catch{}});
 }
 function table(parent,headers,rows,caption){parent.replaceChildren();const wrap=node('div',undefined,parent);wrap.className='srv-scroll';wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',caption);const t=node('table',undefined,wrap);node('caption',caption,t);const tr=node('tr',undefined,node('thead',undefined,t));headers.forEach(h=>{node('th',h,tr).scope='col'});const body=node('tbody',undefined,t);for(const row of rows){const r=node('tr',undefined,body);row.forEach((value,i)=>{const td=node('td',value,r);td.dir='auto'})}return body}
 function plot(rows){chart.replaceChildren();if(!rows.some(r=>r.minimum!==null))return;const ns='http://www.w3.org/2000/svg',svg=D.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 160');svg.setAttribute('role','img');svg.setAttribute('aria-label','دامنه دید مدل‌های مستقل و پیش‌بینی ترکیبی، متر؛ مقادیر دقیق در جدول');chart.append(svg);const max=Math.max(500,...rows.flatMap(r=>[r.maximum,r.combined]).filter(Number.isFinite));const y=v=>135-v/max*115;
 for(const [key,color,dash] of [['minimum','#e8b17f',''],['maximum','#8ccce8','4 3'],['combined','#b1b8f5','']]){let d='',pen=false;rows.forEach((r,i)=>{const v=r[key];if(v===null){pen=false;return}d+=(pen?'L':'M')+(48+i*570/Math.max(1,rows.length-1))+','+y(v)+' ';pen=true});const p=D.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',color);p.setAttribute('stroke-width','2');if(dash)p.setAttribute('stroke-dasharray',dash);svg.append(p)}
 for(const v of [0,max]){const t=D.createElementNS(ns,'text');t.setAttribute('x','2');t.setAttribute('y',y(v));t.setAttribute('fill','currentColor');t.setAttribute('font-size','11');t.textContent=num(v);svg.append(t)}
 const label=D.createElementNS(ns,'text');label.setAttribute('x','48');label.setAttribute('y','155');label.setAttribute('fill','currentColor');label.setAttribute('font-size','11');label.textContent=(rows[0]?.time.slice(11)||'')+' → '+(rows.at(-1)?.time.slice(11)||'')+' · Tehran';svg.append(label);
 node('p','کمینه: نارنجی · بیشینه: آبی خط‌چین · ترکیبی اصلی: بنفش · مقیاس خطی، متر. این دامنه احتمال نیست.',chart).className='srv-note';
 }
 function renderDetails(){if(!intel.open||!current||!detailDirty)return;detailDirty=false;context.textContent=currentContext+' · '+point().lat+', '+point().lon+' · همگام با روز و ارتفاع داشبورد اصلی؛ مقادیر هم‌زمان، متر.';if(expanded('chart'))plot(current.rows);
 if(expanded('hours'))table(hourly,['ساعت تهران',...E.INDEPENDENT.map(id=>names[id]),'Best Match (جدا)','ترکیبی اصلی','کمینه','بیشینه','میانه','<500 m','<1 km','<2 km','مدل موجود','خطر'],current.rows.map(r=>[r.time.slice(11),...r.models.map(m=>meters(m.value)),meters(r.bestMatch),meters(r.combined),meters(r.minimum),meters(r.maximum),meters(r.median),num(r.below500),num(r.below1000),num(r.below2000),num(r.available)+'/6',short[r.level]]),'مقایسه ساعتی مدل‌های مستقل · — یعنی داده موجود نیست');
 const r=current.rows.find(r=>r.time===$('hour').value);  if(r&&expanded('models'))table($('models'),['مدل','دید همین ساعت (m)','زمان دریافت تهران','وضعیت'],[...r.models.map(m=>[names[m.id],meters(m.value),m.retrieved?new Date(m.retrieved).toLocaleString('fa-IR-u-nu-latn',{timeZone:'Asia/Tehran'}):'—',!m.available?'ناموجود':m.stale?'قدیمی (≥۲۴ ساعت)':m.cached?'ذخیره دستگاه':m.retrieved?'دریافت‌شده':'زمان دریافت نامشخص']),['Best Match (خارج از توافق)',meters(r.bestMatch),'—','مدل ترکیبی منبع']],'دید هم‌زمان مدل‌ها؛ داده ذخیره‌شده ممکن است قدیمی باشد');
  if(expanded('hours'))table($('hours'),['ساعت تهران','ترکیبی m','کمینه m','مدل زیر ۵۰۰ متر','مدل موجود','خطر'],current.rows.map(r=>[r.time.slice(11),meters(r.combined),meters(r.minimum),num(r.below500),num(r.available)+'/6',short[r.level]]),'خطر ساعتی روز انتخاب‌شده؛ قاعده هر ساعت جداگانه ارزیابی می‌شود');
 if(expanded('air'))table(air,['مدل','RH %','T−Td °C','پایه ابر AMSL m','ابر پایین %','برف cm','باد km/h','نشانه مه'],(r?.models||[]).map(m=>{const a=m.atmosphere;return [names[m.id],quantity(a.humidity,'%',0),quantity(a.dewPointDepression,'°C',1),meters(a.cloudBaseElevation),quantity(a.lowCloud,'%',0),quantity(a.snowfall,'cm',1),quantity(a.wind,'km/h',1),a.possibleInCloud?'درون ابر محتمل':a.possibleFog?'مه محتمل':'تأیید نشده']}),'متغیرهای جوی ساعت انتخاب‌شده؛ داده‌های درخواست‌نشده یا فاقد مرجع ارتفاع با — مشخص‌اند');
 if(expanded('air'))node('p','پایه ابر به‌تنهایی اثبات نمی‌کند پیست داخل ابر است؛ سقف ابر ناموجود است. باد و برف عوامل زمینه‌ای‌اند؛ دید کم الزاماً مه نیست. آستانه‌های RH≥95% و T−Td≤2°C اکتشافی‌اند.',air).className='srv-note';
 const reports=operationReports,statusLabel={closed:'بسته',open:'باز',unknown:'نامشخص'};if(expanded('history'))table(history,['تاریخ محلی','پیست','وضعیت','شیب اصلی','مبتدی','دلیل','زمان دقیق UTC','پایان UTC','منبع','اعتبار'],reports.map(r=>[r.localDate,r.resort==='tochal'?'توچال':r.resort,r.status==='partial_closure'?'تعطیلی بخشی':r.status,statusLabel[r.slopes.find(s=>s.name==='main')?.status]||'نامشخص',statusLabel[r.slopes.find(s=>s.name==='beginner')?.status]||'نامشخص',r.reason==='fog_and_poor_visibility'?'مه و دید ضعیف':r.reason,r.occurredAt||'نامشخص',r.endedAt||'نامشخص',r.source?.reference||'نامشخص',r.verification==='unverified'?'گزارش کاربر؛ تأییدنشده':'تأییدشده']),'تاریخچه کیفی عملیات؛ این گزارش‌ها اندازه‌گیری دید یا وضعیت زنده نیستند');
 if(expanded('history'))node('p','گزارش ۱ دسامبر ۲۰۲۶ از درخواست مالک ثبت شده؛ زمان بسته‌شدن و تأیید رسمی موجود نیست. داده عملیاتی برای آموزش عددی استفاده نمی‌شود.',history).className='srv-note';
 }
 function showHour(){for(const b of $('timeline')?.children||[])b.setAttribute('aria-pressed',String(b.dataset.time===$('hour').value));const r=current?.rows.find(r=>r.time===$('hour').value);$('metrics').replaceChildren();$('models').replaceChildren();if(!r){$('warning').textContent=short.unknown;$('warning').dataset.level='unknown';$('fog').textContent='متغیر جوی هم‌زمان در دسترس نیست.';detailDirty=true;renderDetails();return}
  $('warning').textContent=short[r.level];$('warning').dataset.level=r.level;
  for(const [label,value] of [['دید ترکیبی',distance(r.combined)],['کمترین دید',distance(r.minimum)],['مدل با دید زیر یک کیلومتر',num(r.below1000)+' از '+num(r.available)]]){const box=node('div',undefined,$('metrics'));box.className='srv-metric';node('small',label,box);node('strong',value,box)}
  $('fog').textContent=(r.inCloudModels.length?'نشانه آزمایشی درون ابر: '+r.inCloudModels.map(id=>names[id]).join('، '):r.fogModels.length?'نشانه آزمایشی مه / ابر نزدیک سطح: '+r.fogModels.map(id=>names[id]).join('، '):'مه تأیید نشده است؛ نبود نشانه یا داده به معنی نبود مه نیست.')+(r.models.some(m=>m.atmosphere.snowMayReduceVisibility)?' بارش برف نیز می‌تواند دید را کاهش دهد.':'');
detailDirty=true;renderDetails();
 }
 function update(){scheduled=0;if(D.hidden)return;const opsChanged=readOperationsCache();let members,combined,p,day;try{p=point();day=selected;members=models.map((m,i)=>({id:m[1],data:results[i]?.data,stamp:results[i]?.stamp,cached:results[i]?.cached}));combined=ensemble?{...ensemble,utc_offset_seconds:12600}:null;const key=[day,p.lat,p.lon,p.elev].join('|');if(lastResults===results&&lastEnsemble===ensemble&&lastContext===key){if(opsChanged){detailDirty=true;renderDetails()}return;}lastResults=results;lastEnsemble=ensemble;lastContext=key}catch{return}
  const prior=$('hour').value;current=E.evaluate({members,combined,elevation:p.elev,day});currentContext=p.name+' · '+num(p.elev)+' m · '+(day||'روز نامشخص');$('context').textContent=currentContext;
  $('daily').textContent='کمینه ترکیبی اصلی در '+current.dailyWindow+': '+meters(current.dailyCombinedMinimum)+(current.dailyCombinedMinimumTimes.length?' · ساعت '+current.dailyCombinedMinimumTimes.map(t=>t.slice(11)).join('، '):'')+'؛ این مقدار میانگین کمینه‌های جداگانه مدل‌ها نیست.';
  $('hour').replaceChildren();for(const r of current.rows){const option=node('option',r.time.slice(11)+' · '+short[r.level],$('hour'));option.value=r.time}
  const preferred=[...current.rows].filter(r=>+r.time.slice(11,13)>=8&&+r.time.slice(11,13)<=16);const candidates=preferred.length?preferred:current.rows;const worst=[...candidates].sort((a,b)=>Number(b.severe)-Number(a.severe)||b.below500-a.below500||(a.minimum??Infinity)-(b.minimum??Infinity))[0];$('hour').value=current.rows.some(r=>r.time===prior)?prior:worst?.time||'';$('hour').disabled=!current.rows.length;
  const timeline=$('timeline');
 if(timeline){timeline.replaceChildren();for(const row of current.rows){const b=node('button',row.time.slice(11,13),timeline);b.type='button';b.dataset.time=row.time;b.dataset.level=row.level;b.setAttribute('aria-label',row.time.slice(11)+' '+short[row.level]);b.addEventListener('click',()=>{$('hour').value=row.time;showHour()})}}
 showHour();resetStrip();
 }
 function resetStrip(){const strip=$('timeline'),first=strip?.querySelector?.('[data-time$="T08:00"]');if(first)strip.scrollLeft=first.offsetLeft}
 $('fold')?.addEventListener('toggle',resetStrip);
 function access(time){
  if(!current?.rows.some(row=>row.time===time))return;
  const fold=$('fold');
  if(root.hidden){
   root.hidden=false;root.style.display='';
   const restore=()=>{if(!fold.open){root.hidden=true;root.style.display='none';fold.removeEventListener('toggle',restore)}};
   fold.addEventListener('toggle',restore);
  }
  if(!fold.open){
   // A jump is temporary. Persist only subsequent intentional header toggles.
   fold.addEventListener('toggle',event=>event.stopImmediatePropagation(),{capture:true,once:true});
   fold.open=true;
  }
  $('hour').value=time;showHour();
  root.scrollIntoView({block:'start'});$('hour').focus({preventScroll:true});
 }
 function integrate(){
  if(!current||!D.querySelectorAll)return;
  const rank=['unknown','no_signal','reduced','poor','severe'];
  const adverse=row=>row&&rank.indexOf(row.level)>=2;
  const rows=current.rows;
  const displayed=new Set((activeData()?.hourly?.time||[]).filter(t=>t.startsWith(selected+'T')));
  const relevant=rows.filter(r=>displayed.has(r.time));
  const ride=relevant.filter(r=>+r.time.slice(11,13)>=8&&+r.time.slice(11,13)<=16);
  const windowRows=ride.length?ride:relevant;
  const worst=windowRows.reduce((a,b)=>!a||rank.indexOf(b.level)>rank.indexOf(a.level)?b:a,null);
  const low=windowRows.filter(r=>Number.isFinite(r.minimum)).sort((a,b)=>a.minimum-b.minimum)[0];
  const hour=rows.find(r=>r.time.slice(11)===D.getElementById('tlTime')?.textContent);
  function annotate(selector,label,row,daily){
   const card=[...D.querySelectorAll(selector)].find(e=>e.querySelector('small')?.textContent===label);
   if(!card)return;
   let button=card.querySelector('.risk-jump');
   if(!row||(daily&&!adverse(row))){button?.remove();return}
   if(!button){button=node('button',undefined,card);button.type='button';button.className='risk-jump'}
   const min=daily?low:row;
   const title=short[row.level]+(adverse(row)&&min?' · '+distance(min.minimum)+' ('+min.time.slice(11)+')':'');
   if(button.textContent!==title)button.textContent=title;
   button.dataset.level=row.level;button.onclick=()=>access(row.time);
  }
  annotate('#metrics .metric','کمترین دید',worst,true);
  annotate('#tlMetrics .metric','دید',hour,false);
  const heat=D.getElementById('sr3Heat');
  for(const cell of heat?.querySelectorAll('button[title*=" · دید km"]')||[]){
   const row=rows.find(r=>r.time===cell.title.split(' · ')[0]);
   cell.classList.toggle('risk-edge',!!adverse(row));
   if(adverse(row)){cell.dataset.riskTime=row.time;cell.setAttribute('aria-label',cell.title+' · '+short[row.level])}
   else{delete cell.dataset.riskTime;cell.setAttribute('aria-label',cell.title)}
  }
  if(heat&&!heat.querySelector('.risk-key-note')&&heat.querySelector('.risk-edge'))node('small','خط زیر خانهٔ دید: هشدار مدل‌ها؛ برای جزئیات لمس کنید.',heat).className='risk-key-note';
 }
 D.getElementById('sr3Heat')?.addEventListener('click',e=>{const time=e.target.closest('[data-risk-time]')?.dataset.riskTime;if(time){e.stopPropagation();access(time)}},true);
 function schedule(){if(!scheduled&&!D.hidden)scheduled=requestAnimationFrame(()=>{update();integrate()})}
 const observer=new MutationObserver(schedule);for(const id of ['metrics','status','days','locmeta','tlMetrics','sr3Heat','sri-status','sri-results']){const el=D.getElementById(id);if(el)observer.observe(el,{childList:true,subtree:true,characterData:true})}
 $('hour').addEventListener('change',showHour);intel.addEventListener('toggle',renderDetails);D.addEventListener('visibilitychange',()=>{if(D.hidden&&scheduled){cancelAnimationFrame(scheduled);scheduled=0}else if(!D.hidden){lastContext='';schedule()}});window.addEventListener('pageshow',schedule);schedule();
})();
