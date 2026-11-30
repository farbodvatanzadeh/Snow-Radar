// Run in this deployment directory AFTER editing index.html: node prepare-release.mjs YYYYMMDD.N
import fs from 'node:fs';import crypto from 'node:crypto';
const build=process.argv[2];if(!/^\d{8}\.\d+$/.test(build||''))throw Error('Usage: node prepare-release.mjs YYYYMMDD.N');
const old=JSON.parse(fs.readFileSync('version.json','utf8'));if(build===old.build)throw Error('Use a NEW build ID for every deployment, including rollbacks.');
let html=fs.readFileSync('index.html','utf8');
if(!html.includes('id="snowradar-updater"')||!html.includes('type="application/x-snowradar"'))throw Error('Use the update-enabled HTML, not an older standalone export.');
html=html.replace(/(<meta name="snowradar-build" content=")[^"]+/,`$1${build}`).replace(/(<small id="snowradar-version" dir="ltr">)[^<]+/,`$1v${old.version} · ${build}`);
const hash=crypto.createHash('sha256').update(html).digest('hex');
let worker=fs.readFileSync('sw.js','utf8').replace(/const BUILD='[^']+',HTML_HASH='[^']+';/,`const BUILD='${build}',HTML_HASH='${hash}';`);
if(!worker.includes(`HTML_HASH='${hash}'`))throw Error('Worker version marker missing');
fs.writeFileSync('index.html',html);fs.writeFileSync('sw.js',worker);fs.writeFileSync('version.json',JSON.stringify({...old,build,htmlSha256:hash,publishedAt:new Date().toISOString()},null,2)+'\n');
let recovery=fs.readFileSync('update.html','utf8').replace(/index\.html\?sr_build=\d{8}\.\d+/g,'index.html?sr_build='+build);fs.writeFileSync('update.html',recovery);
console.log(`Prepared SnowRadar ${old.version} / ${build}. Deploy ALL files together. Do not edit HTML after this step.`);
