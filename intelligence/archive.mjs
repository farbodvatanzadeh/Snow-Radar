// GitHub Release assets hold immutable monthly checkpoints; the dedicated data
// branch contains only the latest catalog/dashboard. Never writes application refs.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {gzipSync,gunzipSync} from 'node:zlib';import {open,close,integrity,hash} from './store.mjs';
const repo=process.env.GITHUB_REPOSITORY,branch='intelligence-data',tag='snowradar-intelligence-archive-v1',state='state';
if(!/^[\w.-]+\/[\w.-]+$/.test(repo||''))throw Error('GITHUB_REPOSITORY is required');
const gh=(args,input)=>execFileSync('gh',args,{input,encoding:'utf8',maxBuffer:4*1024*1024});
const api=(endpoint,body)=>JSON.parse(gh(['api',`repos/${repo}/${endpoint}`,...(body?['--method','POST','--input','-']:[])],body?JSON.stringify(body):undefined));
function catalog(){try{return JSON.parse(Buffer.from(api(`contents/catalog.json?ref=${branch}`).content,'base64').toString())}catch(e){if(!String(e.stderr).includes('404'))throw e;return {schema:1,owner:'SnowRadar Intelligence archive',months:{}}}}
function checkCatalog(c){if(c.schema!==1||c.owner!=='SnowRadar Intelligence archive'||!c.months)throw Error('Unrecognized data branch; refusing to replace it');for(const [month,list] of Object.entries(c.months)){if(!/^\d{4}-\d\d$/.test(month)||!Array.isArray(list))throw Error('Invalid archive catalog');for(const item of list)if(!/^\d{4}-\d\d-[\d-]+\.sqlite\.gz$/.test(item.name)||!/^\w{64}$/.test(item.sha256)||!Number.isInteger(item.bytes))throw Error('Invalid archive entry')}}
fs.mkdirSync(state,{recursive:true});const command=process.argv[2];const c=catalog();checkCatalog(c);
if(command==='restore'){
 for(const month of Object.keys(c.months).sort().slice(-24)){const a=c.months[month][0],destination=path.join(state,month+'.sqlite');if(fs.existsSync(destination))throw Error('Restore requires empty state directory');gh(['release','download',tag,'--repo',repo,'--pattern',a.name,'--dir',state]);const archive=path.join(state,a.name),bytes=fs.readFileSync(archive);if(bytes.length!==a.bytes||hash(bytes)!==a.sha256)throw Error('Archive SHA-256 mismatch');fs.writeFileSync(destination,gunzipSync(bytes,{maxOutputLength:512*1024*1024}));const db=open(destination);try{integrity(db)}finally{close(db)}fs.unlinkSync(archive)}
 fs.writeFileSync(path.join(state,'catalog-before.json'),JSON.stringify(c));console.log('Restored',Math.min(24,Object.keys(c.months).length),'monthly partitions');
}else if(command==='publish'){
 const month=new Date().toISOString().slice(0,7),file=path.join(state,month+'.sqlite');const db=open(file);try{integrity(db)}finally{close(db)}
 const token=String(process.env.GITHUB_RUN_ID||Date.now())+'-'+String(process.env.GITHUB_RUN_ATTEMPT||1);if(!/^[\d-]+$/.test(token))throw Error('Invalid run identifier');
 const bytes=gzipSync(fs.readFileSync(file)),name=month+'-'+token+'.sqlite.gz';if(bytes.length>250*1024*1024)throw Error('Monthly archive exceeds operational budget; migrate storage before continuing');fs.writeFileSync(path.join(state,name),bytes);
 try{gh(['release','view',tag,'--repo',repo])}catch(e){if(!String(e.stderr).includes('release not found'))throw e;gh(['release','create',tag,'--repo',repo,'--target',process.env.GITHUB_SHA||'feature/snowradar-intelligence','--title','SnowRadar Intelligence historical archive','--notes','Experimental data checkpoints. Open-Meteo CC BY 4.0; source provenance inside each snapshot. Not an application release.','--latest=false'])}
 gh(['release','upload',tag,path.join(state,name),'--repo',repo]); // Never --clobber an immutable checkpoint.
 const obsolete=(c.months[month]||[]).slice(1);c.months[month]=[{name,sha256:hash(bytes),bytes:bytes.length,createdAt:new Date().toISOString()},...(c.months[month]||[]).slice(0,1)];c.updatedAt=new Date().toISOString();
 let oldRef;try{oldRef=api(`git/ref/heads/${branch}`)}catch(e){if(!String(e.stderr).includes('404'))throw e}
 if(oldRef&&!fs.existsSync(path.join(state,'catalog-before.json')))throw Error('Must restore catalog before publishing');
 const before=fs.existsSync(path.join(state,'catalog-before.json'))?JSON.parse(fs.readFileSync(path.join(state,'catalog-before.json'))):null;if(before&&JSON.stringify(catalog())!==JSON.stringify(before))throw Error('Catalog changed during run; refusing concurrent publication');
 const shards=fs.readdirSync(state).filter(n=>/^dashboard-(tochal|dizin|darbandsar)-\d+\.json$/.test(n)).map(name=>({path:name,mode:'100644',type:'blob',content:fs.readFileSync(path.join(state,name),'utf8')}));if(shards.length!==9)throw Error('All nine dashboard shards are required');
 const tree=api('git/trees',{tree:[...shards,{path:'catalog.json',mode:'100644',type:'blob',content:JSON.stringify(c)},{path:'dashboard.json',mode:'100644',type:'blob',content:fs.readFileSync(path.join(state,'dashboard.json'),'utf8')},{path:'README.md',mode:'100644',type:'blob',content:'Ephemeral SnowRadar Intelligence metadata. Durable history is in checksummed release assets. This branch is never a Pages source.\n'}]});
 // Orphan snapshots deliberately avoid retaining large dashboard blobs in Git history.
 // Only this owned, explicitly named data branch may be replaced.
 const commit=api('git/commits',{message:'Intelligence checkpoint '+token,tree:tree.sha,parents:[]});
 if(oldRef)gh(['api',`repos/${repo}/git/refs/heads/${branch}`,'--method','PATCH','--input','-'],JSON.stringify({sha:commit.sha,force:true}));else api('git/refs',{ref:'refs/heads/'+branch,sha:commit.sha});
 for(const a of obsolete)try{gh(['release','delete-asset',tag,a.name,'--repo',repo,'--yes'])}catch{console.warn('Retained old backup:',a.name)}
 console.log('Published catalog after verified archive upload; retained two monthly checkpoints.');
}else throw Error('Usage: node intelligence/archive.mjs restore|publish');
