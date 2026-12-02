// Presentation codes are used only to select existing artwork. Never write them to hourly data.
const skyLabels=['آفتابی','عمدتاً آفتابی','نیمه‌ابری','عمدتاً ابری','ابری'];
const skyCodes=[0,1,2,3,3];
const snowCodes=new Set([71,73,75,77,85,86]);
const rainCodes=new Set([51,53,55,56,57,61,63,65,66,67,80,81,82]);
const stormCodes=new Set([95,96,99]);
const validCodes=new Set([0,1,2,3,45,48,...snowCodes,...rainCodes,...stormCodes]);
const skyFromCode=[0,25,50,100];
export function forecastMode(value,name='',available=0){
 if(value==='auto')return {title:'SnowRadar — میانگین چندمدلی',source:available+' منبع مستقل در دسترس',help:'دسترسی بر اساس وجود دمای ساعتی در آن روز است. تعداد مدل‌های سهیم برای هر ساعت و متغیر فرق می‌کند؛ در نبود دادهٔ مستقل، Best Match کمبود را پر می‌کند.'};
 if(value==='0')return {title:'Open-Meteo — Best Match',source:'Open-Meteo · Best Match',help:'پیش‌بینی انتخابی Open-Meteo مستقیماً نمایش داده می‌شود. آمار مدل‌های مستقل را در بخش مقایسه ببینید.'};
 return {title:name,source:name,help:'پیش‌بینی همین مدل برای روز انتخاب‌شده نمایش داده می‌شود.'};
}

export function dailyWeather(h,indices){
 const slots=new Map();
 for(const i of indices){
  const time=h?.time?.[i]?.slice(11);
  if(!/^(0[89]|1[0-6]):00$/.test(time)||slots.has(time))continue;
  const raw=h.weather_code?.[i],code=validCodes.has(raw)?raw:null;
  const cloud=h.cloud_cover?.[i],snow=h.snowfall?.[i];
  const cover=Number.isFinite(cloud)&&cloud>=0&&cloud<=100?cloud:skyFromCode[code]??null;
  const amount=Number.isFinite(snow)&&snow>=0?snow:null;
  if(code!==null||cover!==null||amount!==null)slots.set(time,{hour:Number(time.slice(0,2)),code,cover,amount});
 }
 const rows=[...slots.values()];
 const blocks=a=>new Set(a.map(r=>Math.floor((r.hour-8)/3))).size;
 const sky=rows.filter(r=>r.cover!==null||r.code!==null);
 const precipitation=rows.filter(r=>r.amount!==null||r.code!==null);
 const coverage=sky.length;
 const partial=coverage<9||precipitation.length<9;
 const result=(label,icon,flurries=false)=>({label,icon,flurries,coverage,partial});
 const unknown=()=>result('اطلاعات ناکافی',null);
 if(coverage<6||blocks(sky)<3)return unknown();
 const snow=rows.filter(r=>snowCodes.has(r.code)||r.amount>=0.1);
 const persistent=snow.length>=5&&(blocks(snow)===3||snow.length>=6)&&snow.some(r=>r.amount>=0.5||[73,75,86].includes(r.code));
 const majority=group=>sky.filter(r=>group.has(r.code)).length>coverage/2;
 if(majority(stormCodes))return result('رعدوبرق',95);
 if(persistent)return result('بارش برف',73);
 if(majority(rainCodes))return result('بارانی',61);
 if(majority(new Set([45,48])))return result('مه‌آلود',45);
 if(snow.length>=7&&blocks(snow)===3)return result('برف خفیف',71);
 // Low-information precipitation codes give no quantitative cloud cover estimate.
 const covers=sky.flatMap(r=>r.cover===null?[]:[r.cover]).sort((a,b)=>a-b);
 if(covers.length<Math.ceil(coverage/2)){
  if(snow.length>=5&&blocks(snow)>=2)return result('برف خفیف',71);
  return unknown();
 }
 const mid=Math.floor(covers.length/2);
 const typical=covers.length%2?covers[mid]:(covers[mid-1]+covers[mid])/2;
 if(snow.length)return typical>=65?result('ابری با بارش پراکنده برف',3,true):result('نیمه‌ابری با بارش پراکنده برف',2,true);
 const band=typical<=10?0:typical<=35?1:typical<=65?2:typical<=85?3:4;
 return result(skyLabels[band],skyCodes[band]);
}
