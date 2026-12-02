import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'SnowRadar-UI-'));
const baseline=execFileSync('git',['show','40f6017:index.html'],{encoding:'utf8'});
const current=fs.readFileSync('index.html','utf8');
const fixture=JSON.parse(fs.readFileSync('intelligence/tests/regression.json'))[0].inputs;
fixture.forEach((m,i)=>{if(m)m.hourly.visibility=m.hourly.time.map((t,j)=>i===1||i===2?j===12?100:800:6200)});
const seed='window.requestAnimationFrame=fn=>setTimeout(fn,16);window.cancelAnimationFrame=clearTimeout;const sample='+JSON.stringify(fixture)+';window.fetch=async input=>{const model=new URL(input,location.href).searchParams.get("models");const i=["best_match","ecmwf_ifs025","gfs_seamless","icon_seamless","gem_global","jma_seamless","ukmo_global_deterministic_10km"].indexOf(model);return i<0?new Response(null,{status:404}):new Response(JSON.stringify(sample[i]))};';
const probe=`setTimeout(()=>{try{const q=s=>document.querySelector(s),metric=(p,l)=>[...document.querySelectorAll(p+' .metric')].find(e=>e.querySelector('small')?.textContent===l);const daily=metric('#metrics','کمترین دید'),hour=metric('#tlMetrics','دید'),cells=[...document.querySelectorAll('#sr3Heat button[title*=" · دید km"]')];const result={width:innerWidth,daily:daily?.querySelector('b')?.textContent,hour:hour?.querySelector('b')?.textContent,heat:cells.map(e=>e.textContent),marked:cells.filter(e=>e.classList.contains('risk-edge')).length};daily?.querySelector('.risk-jump')?.click();const strip=q('#srv-timeline');result.open=q('#srv-fold').open;result.selected=q('#srv-hour').value;cells[14]?.click();result.heatSelected=q('#srv-hour').value;hour?.querySelector('.risk-jump')?.click();result.hourSelected=q('#srv-hour').value;result.hours=strip.children.length;result.wrap=getComputedStyle(strip).flexWrap;result.overflow=document.documentElement.scrollWidth>innerWidth;result.panes=q('#srv-intelligence').querySelectorAll('details').length;parent.document.body.dataset.probe=JSON.stringify(result)}catch(e){parent.document.body.dataset.probe=e.message}},1200)`;
const measurements=[];
for(const width of [390,1000])for(const [version,html] of [['prod',baseline],['final',current]]){
 fs.writeFileSync(path.join(directory,'app.html'),html.replace('</head>','<script>'+seed+'<\/script></head>').replace('</body>','<script>'+probe+'<\/script></body>'));
 const file=path.join(directory,'frame.html');fs.writeFileSync(file,'<body><iframe style="width:'+width+'px;height:850px" src="app.html"></iframe></body>');
 const output=execFileSync('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--disable-gpu','--allow-file-access-from-files','--disable-background-networking','--user-data-dir='+path.join(directory,version+width),'--virtual-time-budget=4000','--dump-dom',pathToFileURL(file).href],{encoding:'utf8',timeout:18000,maxBuffer:6e6,stdio:['ignore','pipe','pipe']});
 measurements.push({version,width,...JSON.parse(output.match(/data-probe="([^"]+)"/)[1].replaceAll('&quot;','"'))});
}

for(const width of [390,1000]){const [original,final]=measurements.filter(r=>r.width===width);for(const field of ['daily','hour','heat'])if(JSON.stringify(original[field])!==JSON.stringify(final[field]))throw Error('Displayed value changed: '+field+JSON.stringify(measurements));if(final.overflow||final.hours!==24||final.panes!==6||!final.open||!final.selected.endsWith('12:00')||!final.heatSelected.endsWith('14:00')||final.wrap!=='nowrap'||final.marked!==24)throw Error('Warning integration failed '+JSON.stringify(final))}
console.log(JSON.stringify(measurements,null,2));
