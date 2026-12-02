import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'SnowRadar-UI-'));
const baseline=execFileSync('git',['show','63ad55e:index.html'],{encoding:'utf8'});
const current=fs.readFileSync('index.html','utf8');
const fixture=JSON.parse(fs.readFileSync('intelligence/tests/regression.json'))[0].inputs;
fixture.forEach((m,i)=>{if(m)m.hourly.visibility=m.hourly.time.map((t,j)=>i===1||i===2?j===12?100:800:6200)});
// Use both current Tehran dates so the today/tomorrow comparison has real fixture inputs.
const dates=[0,1].map(n=>new Date(Date.now()+12600000+n*86400000).toISOString().slice(0,10));
for(const m of fixture.filter(Boolean)){
 const h=m.hourly;
 const times=h.time;
 const best=m===fixture[0];
 h.cloud_cover=times.map(()=>best?97:50);
 h.snowfall=times.map((_,i)=>!best&&i===12?1:0);
 h.weather_code=times.map((_,i)=>best?3:i===12?73:2);
 h.wind_speed_10m=times.map(()=>5.5);h.temperature_2m=times.map(()=>-7.4);
 for(const [key,values] of Object.entries(h)){
  h[key]=key==='time'?dates.flatMap(day=>times.map(t=>day+t.slice(10))):[...values,...values];
 }
}
const seed='window.requestAnimationFrame=fn=>setTimeout(fn,16);window.cancelAnimationFrame=clearTimeout;const sample='+JSON.stringify(fixture)+';window.fixtureCalls=0;window.fetch=async input=>{window.fixtureCalls++;const model=new URL(input,location.href).searchParams.get("models");const i=["best_match","ecmwf_ifs025","gfs_seamless","icon_seamless","gem_global","jma_seamless","ukmo_global_deterministic_10km"].indexOf(model);return i<0?new Response(null,{status:404}):new Response(JSON.stringify(sample[i]))};';
function verifyModes(){
 const select=document.querySelector('#displayModel'),count=window.fixtureCalls;
 const choose=value=>{select.value=value;select.dispatchEvent(new Event('change'))};
 const read=id=>document.querySelector(id).textContent;
 const label=()=>read('#days .day .muted');
 const auto=select.value==='auto'&&label().includes('6 منبع مستقل')&&read('#condition').includes('نیمه‌ابری با بارش پراکنده برف')&&document.body.classList.contains('day-flurries');
 const detail=document.querySelector('#tlIcon .wx').classList.contains('snow');
 choose('0');
 const best=label()==='Open-Meteo · Best Match'&&read('#dailySource')===label()&&read('#condition').startsWith('ابری')&&document.body.dataset.appSky==='cloud'&&JSON.parse(localStorage.settings).displayModel==='0';
 choose('3');const individual=label()==='ICON';choose('auto');
 return auto&&detail&&best&&individual&&window.fixtureCalls===count;
}
const probe=`const typographyFixture=document.createElement('p');typographyFixture.id='numeric-probe';typographyFixture.dir='rtl';typographyFixture.textContent='برف ۱۰٫۱ cm · باد ٥٫٥ km/h · دما −۷٫۴ °C · دید ۲٫۴ کیلومتر · ارتفاع ۳٬۹۰۱ متر · رطوبت ۹۴٪ · امتیاز ۷۵ / ۱۰۰ · زمان ۱۰:۰۰ – ۱۲:۰۰';document.body.append(typographyFixture);setTimeout(()=>{try{const q=s=>document.querySelector(s),metric=(p,l)=>[...document.querySelectorAll(p+' .metric')].find(e=>e.querySelector('small')?.textContent===l);const daily=metric('#metrics','کمترین دید'),hour=metric('#tlMetrics','دید'),cells=[...document.querySelectorAll('#sr3Heat button[title*=" · دید km"]')];const smart=q('#smart-skier'),checks={};if(smart){const tokens=[...document.querySelectorAll('#numeric-probe .sr-reading')];checks.typography=tokens.map(b=>b.textContent);checks.direction=tokens.every(b=>getComputedStyle(b).direction==='ltr'&&getComputedStyle(b).unicodeBidi==='isolate');const unit=tokens[2]?.querySelector('.sr-reading-unit');checks.unitSize=!!unit&&parseFloat(getComputedStyle(unit).fontSize)<parseFloat(getComputedStyle(tokens[2]).fontSize);checks.hourlyWind=metric('#tlMetrics','سرعت باد این ساعت')?.querySelector('b')?.textContent;checks.dailyWind=q('#awWind .aw-wind-row b')?.textContent;checks.hero=q('#temperature').textContent;checks.periodWind=[...document.querySelectorAll('#periodTable tr')].find(r=>r.cells[0].textContent==='باد km/h')?.cells[1]?.textContent;checks.summaryUnits=!!q('#smart-indicators .sr-reading-unit');checks.utcHourLtr=!!q('#tlTime .sr-reading');checks.defaultMode=document.body.dataset.skierMode;const old=localStorage.getItem('sr-section-fold-v1');q('[data-mode=professional]').click();checks.professional=document.body.dataset.skierMode==='professional'&&getComputedStyle(q('#compare')).display!=='none';q('[data-mode=simple]').click();checks.keptPreferences=old===localStorage.getItem('sr-section-fold-v1')&&localStorage.getItem('snowradar-skier-mode')==='simple';checks.indicators=q('#smart-indicators').children.length;checks.best=q('#smart-best').textContent;checks.hours=q('#smart-hours').children.length;checks.wrap=getComputedStyle(q('#smart-hours')).flexWrap;checks.warnings=q('#smart-warnings').children.length;q('#smart-hours [data-hour="14:00"]').click();checks.hour=q('#tlTime').textContent;q('#smart-hours [data-hour="12:00"]').click();checks.visibleCompare=q('#smart-compare tbody')?.textContent||q('#smart-compare').textContent}const result={requests:window.fixtureCalls,checks,width:innerWidth,daily:daily?.querySelector('b')?.textContent,hour:hour?.querySelector('b')?.textContent,heat:cells.map(e=>e.textContent),marked:cells.filter(e=>e.classList.contains('risk-edge')).length};daily?.querySelector('.risk-jump')?.click();const strip=q('#srv-timeline');result.open=q('#srv-fold').open;result.selected=q('#srv-hour').value;cells[14]?.click();result.heatSelected=q('#srv-hour').value;hour?.querySelector('.risk-jump')?.click();result.hourSelected=q('#srv-hour').value;result.hours=strip.children.length;result.wrap=getComputedStyle(strip).flexWrap;result.overflow=document.documentElement.scrollWidth>innerWidth;result.panes=q('#srv-intelligence').querySelectorAll('details').length;if(smart)checks.modeClarity=(${verifyModes.toString()})();parent.document.body.dataset.probe=JSON.stringify(result)}catch(e){parent.document.body.dataset.probe=e.message}},1200)`;
const measurements=[];
for(const width of [320,375,390,430,1000])for(const [version,html] of [['prod',baseline],['final',current]]){
 fs.writeFileSync(path.join(directory,'app.html'),html.replace('</head>','<script>'+seed+'<\/script></head>').replace('</body>','<script>'+probe+'<\/script></body>'));
 const file=path.join(directory,'frame.html');fs.writeFileSync(file,'<body><iframe style="width:'+width+'px;height:850px" src="app.html"></iframe></body>');
 const output=execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--allow-file-access-from-files','--disable-background-networking','--user-data-dir='+path.join(directory,version+width),'--virtual-time-budget=4000','--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:18000,maxBuffer:6e6,stdio:['ignore','pipe','pipe']});
 measurements.push({version,width,...JSON.parse(output.match(/data-probe="([^"]+)"/)[1].replaceAll('&quot;','"'))});
}

for(const width of [320,375,390,430,1000]){const [original,final]=measurements.filter(r=>r.width===width);for(const field of ['daily','hour','heat'])if(JSON.stringify(original[field])!==JSON.stringify(final[field]))throw Error('Displayed value changed: '+field+JSON.stringify(measurements));if(JSON.stringify(final.checks.typography)!==JSON.stringify(['10.1 cm','5.5 km/h','-7.4 °C','2.4 km','3901 m','94%','75/100','10:00 – 12:00'])||final.checks.periodWind!=='5.5 km/h'||final.checks.dailyWind!=='5.5 km/h'||final.checks.hourlyWind!=='5.5 km/h'||final.checks.hero!=='-7.4 °C / -7.4 °C'||!final.checks.direction||!final.checks.unitSize||!final.checks.summaryUnits||!final.checks.utcHourLtr)throw Error('Numeric typography failed '+JSON.stringify(final.checks));if(!final.checks.modeClarity||original.requests!==final.requests||!final.checks.visibleCompare.includes('km/h')||final.checks.defaultMode!=='simple'||!final.checks.professional||!final.checks.keptPreferences||final.checks.indicators!==4||final.checks.hours!==24||final.checks.hour!=='14:00'||final.checks.wrap!=='nowrap'||!final.checks.warnings||final.overflow||final.hours!==24||final.panes!==6||!final.open||!final.selected.endsWith('12:00')||!final.heatSelected.endsWith('14:00')||final.wrap!=='nowrap'||final.marked!==24)throw Error('Warning integration failed '+JSON.stringify(final))}
console.log(JSON.stringify(measurements,null,2));
