/* SnowRadar legacy retirement. This script belongs only to /Snow-Radar/. */
'use strict';
const ORIGIN=self.location.origin;
const ROOT='/Snow-Radar/';
const LEGACY=ORIGIN+ROOT;
const PREFIX='snowradar-shell-v1:'+encodeURIComponent(ROOT)+':';
const HTML="<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex, nofollow\">\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">\n<title>SnowRadar</title>\n<style>\n:root{color-scheme:dark;font:16px/1.8 Tahoma,Arial,sans-serif;background:#0a1422;color:#edf6ff}\n*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:24px;\nbackground:radial-gradient(ellipse at 42% 0%,#1d394e,transparent 58%),#0a1422}\nmain{width:min(100%,480px);padding:clamp(24px,6vw,42px);border:1px solid #375364;border-radius:20px;background:#101e2d;\nbox-shadow:0 20px 70px #0005;text-align:center}\nh1{font:700 clamp(32px,8vw,48px)/1.1 Arial,sans-serif;letter-spacing:-.04em;margin:0 0 24px}\nh1::before{content:\"\";display:block;width:34px;height:4px;margin:0 auto 15px;border-radius:9px;background:#86dec9}\np{margin:0 0 8px}p:first-of-type{font-weight:bold;font-size:1.13rem}p:last-of-type{color:#c6d6e0}\nfooter{margin-top:24px;padding-top:16px;border-top:1px solid #334656;color:#b2c4d2;font:13px/1.5 Arial,sans-serif}\n</style>\n</head>\n<body><main><h1 lang=\"en\" dir=\"ltr\">SnowRadar</h1>\n<p>این نسخه دیگر فعال نیست.</p>\n<p>لطفاً جهت دریافت دسترسی جدید با سازنده تماس بگیرید.</p>\n<footer lang=\"en\" dir=\"ltr\">Created by Farbod Vatanzadeh</footer></main></body>\n</html>\n";
const VERSION=JSON.stringify({status:'retired'});
const inLegacy=url=>{const u=new URL(url,ORIGIN);return u.origin===ORIGIN && u.pathname.startsWith(ROOT);};
const rightRegistration=()=>self.location.href.split(/[?#]/,1)[0]===LEGACY+'sw.js'&&self.registration.scope===LEGACY;
function expired(body,status,type){
 return new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
async function pruneLegacy(){
 for(const key of await caches.keys()){
  if(!key.startsWith(PREFIX)||!/^\d{8}\.\d+$/.test(key.slice(PREFIX.length)))continue;
  const cache=await caches.open(key);
  const keys=await cache.keys();
  if(keys.every(r=>inLegacy(r.url))) await caches.delete(key);
  else await Promise.all(keys.filter(r=>inLegacy(r.url)).map(r=>cache.delete(r)));
 }
}
if(rightRegistration()){
 self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
 self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||!inLegacy(r.url))return;
  if(r.mode==='navigate')event.respondWith(expired(HTML,200,'text/html'));
  else if(new URL(r.url).pathname===ROOT+'version.json')event.respondWith(expired(VERSION,410,'application/json'));
  else event.respondWith(expired('SnowRadar: retired',410,'text/plain'));
 });
 self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await pruneLegacy();
  await self.clients.claim();
  const windows=(await self.clients.matchAll({type:'window'})).filter(c=>inLegacy(c.url));
  await self.registration.unregister();
  await Promise.race([
   Promise.allSettled(windows.map(c=>c.navigate(LEGACY+'?retired=1'))),
   new Promise(resolve=>setTimeout(resolve,2500))
  ]);
 })()));
}
