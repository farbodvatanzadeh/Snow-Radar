import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyWeather,forecastMode} from '../daily-weather.mjs';
function fixture(code=0,cover=0){
 const fill=value=>Array(24).fill(value);
 return {time:fill('').map((_,i)=>'2026-12-02T'+String(i).padStart(2,'0')+':00'),weather_code:fill(code),cloud_cover:fill(cover),snowfall:fill(0)};
}
const describe=h=>dailyWeather(h,h.time.map((_,i)=>i));
test('selector identities, labels, daily availability and individual names',()=>{
 assert.equal(forecastMode('auto','',3).title,'SnowRadar — میانگین چندمدلی');
 assert.equal(forecastMode('auto','',3).source,'3 منبع مستقل در دسترس');
 assert.equal(forecastMode('0','',6).title,'Open-Meteo — Best Match');
 assert.equal(forecastMode('0','',6).source,'Open-Meteo · Best Match');
 assert.equal(forecastMode('2','GFS',6).source,'GFS');
});
test('median skiing-hour cloud, all five sky classes and code-only fallback',()=>{
 for(const [cover,label] of [[5,'آفتابی'],[25,'عمدتاً آفتابی'],[50,'نیمه‌ابری'],[80,'عمدتاً ابری'],[95,'ابری']]){
  const h=fixture(0,cover);h.cloud_cover[12]=100;
  assert.equal(describe(h).label,label);
 }
 assert.equal(describe(fixture(2,null)).label,'نیمه‌ابری');
});
test('trace, brief heavy, sustained and distributed snowfall, outside hours and input integrity',()=>{
 const h=fixture(2,50);h.snowfall[7]=7;h.snowfall[17]=9;h.snowfall[12]=0.09;
 assert.equal(describe(h).label,'نیمه‌ابری');h.snowfall[12]=4;
 assert.equal(describe(h).label,'نیمه‌ابری با بارش پراکنده برف');
 h.cloud_cover.fill(95);assert.equal(describe(h).label,'ابری با بارش پراکنده برف');
 h.snowfall.fill(0);for(const i of [8,9,10,11,12])h.snowfall[i]=0.8;
 assert.equal(describe(h).flurries,true);
 h.snowfall[12]=0;h.snowfall[16]=0.8;
 const before=structuredClone(h);assert.equal(describe(h).label,'بارش برف');assert.deepEqual(h,before);
});
test('missing observations, duplicate times, missing thirds and partial coverage',()=>{
 const h=fixture(null,null);h.snowfall.fill(null);
 assert.equal(describe(h).label,'اطلاعات ناکافی');
 for(const i of [8,9,10,11,12,13])h.cloud_cover[i]=20;
 assert.equal(describe(h).label,'اطلاعات ناکافی');h.cloud_cover[16]=20;
 const day=describe(h);assert.equal(day.label,'عمدتاً آفتابی');assert.equal(day.partial,true);
 assert.equal(dailyWeather(h,[8,8,8,8,8,8,16]).icon,null);
});
test('dominant rain, fog, storm and code-only snow retain distinct artwork',()=>{
 for(const [code,label] of [[61,'بارانی'],[45,'مه‌آلود'],[95,'رعدوبرق'],[73,'بارش برف'],[71,'برف خفیف']]){
  const h=fixture(code,null);h.snowfall.fill(null);assert.equal(describe(h).label,label);
 }
});
