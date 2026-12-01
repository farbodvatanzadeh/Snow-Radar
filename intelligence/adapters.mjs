// Canonical, reviewed-file adapters. Unavailable feeds never become invented data.
import {validateObservation} from './observations.mjs';
export const sources={
 irimo:{status:'manual_import_only',kind:'direct',url:'https://www.irimo.ir/',reason:'Website reachable; no documented licensed machine-readable mountain station feed verified.'},
 resort:{status:'manual_import_only',kind:'direct',reason:'No authenticated, timestamped measurement API established for these resorts.'},
 ghcnh:{status:'manual_import_only',kind:'direct',url:'https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly',reason:'Station identity, quality flags and elevation must be reviewed before import; old ISD feeds are retired.'},
 modis:{status:'reviewed_pixel_import_only',kind:'satellite',url:'https://modis.gsfc.nasa.gov/data/dataprod/mod10.php',reason:'Earthdata access and pixel QA required. Snow-cover percent is not snowfall or snow depth.'},
 webcam:{status:'unavailable_for_quantitative_verification',kind:'model',reason:'Images are not calibrated snowfall measurements. No image inference or scraping performed.'}
};
export function adaptReviewedRows(name,rows){const spec=sources[name];if(!spec||name==='webcam')throw Error('No quantitative adapter for source');return rows.map(row=>{if(name==='modis'&&(row.variable!=='snow_cover'||row.interval!=='pixel'||row.cloudFree!==true||row.qaReviewed!==true))throw Error('Satellite import requires reviewed cloud-free snow-cover pixels');return validateObservation({...row,kind:spec.kind,quality:'unverified',notes:'Reviewed-file adapter: '+name+'; station approval is still required'})})}
export function ensembleSpread(data,variable){const h=data?.hourly;if(!Array.isArray(h?.time))throw Error('Missing ensemble times');const keys=Object.keys(h).filter(k=>k===variable||k.startsWith(variable+'_member'));return h.time.map((target,i)=>{const a=keys.map(k=>h[k]?.[i]).filter(Number.isFinite).sort((a,b)=>a-b);return {target,n:a.length,range:a.length>=2?[a[0],a.at(-1)]:null,rawSnowEventFrequency:variable==='snowfall'&&a.length>=2?a.filter(v=>v>=.1).length/a.length:null,calibrated:false}})}
