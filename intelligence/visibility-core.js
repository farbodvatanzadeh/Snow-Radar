/* SnowRadar Intelligence 1.1. Pure, independent experimental risk diagnostics.
   No network, storage, timers, production writes, or calibrated probabilities. */
(()=>{'use strict';
 const INDEPENDENT=['ecmwf_ifs025','gfs_seamless','icon_seamless','gem_global','jma_seamless','ukmo_global_deterministic_10km'];
 const finite=Number.isFinite, nonnegative=x=>finite(x)&&x>=0?x:null;
 const fraction=x=>finite(x)&&x>=0&&x<=100?x:null;
 function timestamp(data,time){if(typeof time!=='string')return null;if(!finite(data?.utc_offset_seconds))return 'local:'+time;const ms=Date.parse(time+'Z')-data.utc_offset_seconds*1000;return finite(ms)?new Date(ms).toISOString():null}
 function atmosphere(data,index,elevation){const h=data?.hourly||{},at=k=>h[k]?.[index];
  const humidity=fraction(at('relative_humidity_2m')),lowCloud=fraction(at('cloud_cover_low'));
  const temperature=at('temperature_2m'),dew=at('dew_point_2m');
  // Optional dew point is accepted only with explicit Celsius units. Never derive it from RH.
  const depression=finite(temperature)&&finite(dew)&&temperature>=dew&&data?.hourly_units?.dew_point_2m==='°C'&&data?.hourly_units?.temperature_2m==='°C'?temperature-dew:null;
  let cloudBase=null;const raw=nonnegative(at('cloud_base')),reference=data?.cloud_base_reference;
  // An unlabeled cloud-base number cannot be compared to mountain AMSL elevation.
  if(raw!==null&&data?.hourly_units?.cloud_base==='m'){
   if(reference==='amsl')cloudBase=raw;
   else if(reference==='agl'&&finite(data.cloud_base_ground_elevation))cloudBase=raw+data.cloud_base_ground_elevation;
  }
  const visibility=nonnegative(at('visibility')),snowfall=nonnegative(at('snowfall')),wind=nonnegative(at('wind_speed_10m'));
  const moist=humidity!==null&&humidity>=95||depression!==null&&depression<=2;
  const obscuration=visibility!==null&&visibility<1000;
  const inCloud=finite(elevation)&&cloudBase!==null&&cloudBase<=elevation&&moist&&(obscuration||lowCloud!==null&&lowCloud>=80);
  const potentialFog=moist&&(obscuration||lowCloud!==null&&lowCloud>=80);
  return {humidity,dewPointDepression:depression,cloudBaseElevation:cloudBase,lowCloud,elevation:finite(elevation)?elevation:null,snowfall,wind,
   possibleInCloud:!!inCloud,possibleFog:!!potentialFog,snowMayReduceVisibility:snowfall!==null&&snowfall>0&&obscuration,
   lightWind:wind!==null&&wind<=10,
   unavailable:['humidity','dewPointDepression','cloudBaseElevation','lowCloud','snowfall','wind'].filter(k=>({humidity,dewPointDepression:depression,cloudBaseElevation:cloudBase,lowCloud,snowfall,wind})[k]===null)};
 }
 function statistics(values,combined){const a=values.map(nonnegative).filter(v=>v!==null).sort((a,b)=>a-b),n=a.length;
  const below=limit=>a.filter(v=>v<limit).length;
  return {available:n,minimum:n?a[0]:null,maximum:n?a[n-1]:null,median:n?(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2:null,
   mean:n?a.reduce((s,v)=>s+v,0)/n:null,combined:nonnegative(combined),below500:below(500),below1000:below(1000),below2000:below(2000),
   severe:below(500)>=2,level:!n?'unknown':below(500)>=2?'severe':below(1000)>0?'poor':below(2000)>0?'reduced':'no_signal',
   disagreement:n>=2?a[n-1]-a[0]:null,probability:null,experimental:true};
 }
 function evaluate({members=[],combined=null,elevation=null,day=null,now=Date.now()}={}){
  const unique=new Map();for(const m of members)if(m&&[...INDEPENDENT,'best_match'].includes(m.id)&&!unique.has(m.id))unique.set(m.id,m);
  const timeLabels=new Map(),indexMaps=new Map();
  function index(data){return new Map((data?.hourly?.time||[]).map((t,i)=>{const key=timestamp(data,t);if(key&&!timeLabels.has(key))timeLabels.set(key,key.startsWith('local:')?t:new Date(Date.parse(key)+12600000).toISOString().slice(0,16));return [key,i]}))}
  const combinedMap=index(combined);for(const [id,m] of unique)indexMaps.set(id,index(m.data));
  const rows=[];for(const [target,time] of [...timeLabels].sort((a,b)=>a[0].localeCompare(b[0]))){if(day&&!time.startsWith(day+'T'))continue;
   const models=INDEPENDENT.map(id=>{const m=unique.get(id),i=indexMaps.get(id)?.get(target),v=nonnegative(m?.data?.hourly?.visibility?.[i]);return {id,value:v,available:v!==null,retrieved:finite(m?.stamp)?new Date(m.stamp).toISOString():null,cached:!!m?.cached,stale:finite(m?.stamp)?now-m.stamp>=86400000:null,atmosphere:atmosphere(m?.data,i,elevation)}});
   const bm=unique.get('best_match'),bi=indexMaps.get('best_match')?.get(target),ci=combinedMap.get(target);
   rows.push({time,target:target.startsWith('local:')?null:target,timeBasis:target.startsWith('local:')?'unverified_local_label':'UTC',models,bestMatch:nonnegative(bm?.data?.hourly?.visibility?.[bi]),
    ...statistics(models.map(m=>m.value),combined?.hourly?.visibility?.[ci]),fogModels:models.filter(m=>m.atmosphere.possibleFog).map(m=>m.id),inCloudModels:models.filter(m=>m.atmosphere.possibleInCloud).map(m=>m.id)});
  }
  const ride=rows.filter(r=>+r.time.slice(11,13)>=8&&+r.time.slice(11,13)<=16),window=ride.length?ride:rows;
  const valid=window.filter(r=>r.combined!==null);const minimum=valid.length?Math.min(...valid.map(r=>r.combined)):null;
  return {version:'1.1',experimental:true,day,elevation,rows,dailyCombinedMinimum:day?minimum:null,dailyCombinedMinimumTimes:day?valid.filter(r=>r.combined===minimum).map(r=>r.time):[],dailyWindow:day?(ride.length?'08:00–16:00':'available hours'):null,severeHours:rows.filter(r=>r.severe).map(r=>r.time),probability:null};
 }
 globalThis.SnowRadarVisibility=Object.freeze({INDEPENDENT:Object.freeze(INDEPENDENT),statistics,atmosphere,evaluate,timestamp});
})();
