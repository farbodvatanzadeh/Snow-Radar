import fs from 'node:fs';
const root=new URL('../',import.meta.url),file=new URL('index.html',root);let html=fs.readFileSync(file,'utf8');
for(const name of ['style','section','script'])html=html.replace(new RegExp('<!-- sri-'+name+'-start -->[\\s\\S]*?<!-- sri-'+name+'-end -->','g'),'');
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8'),wrap=(name,body)=>'<!-- sri-'+name+'-start -->'+body+'<!-- sri-'+name+'-end -->';
html=html.replace('</head>',wrap('style','<style>'+read('dashboard.css')+'</style>')+'</head>').replace('<section id="dashSettings"',wrap('section',read('dashboard.html'))+'<section id="dashSettings"').replace('<script id="snowradar-updater">',wrap('script','<script type="application/x-snowradar" id="snowradar-intelligence-ui">'+read('dashboard.js')+'</script>')+'<script id="snowradar-updater">');
if(!html.includes('id="snowradar-intelligence-ui"'))throw Error('Updater insertion anchor missing');
html=html.replace("connect-src https://api.open-meteo.com 'self';","connect-src https://api.open-meteo.com https://raw.githubusercontent.com 'self';");fs.writeFileSync(file,html);console.log('Integrated isolated Intelligence section and UI; run prepare-release next.');
