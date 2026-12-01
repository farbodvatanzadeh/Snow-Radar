import {evaluate} from './visibility.mjs';import {readSnapshot} from './store.mjs';import {sites} from './config.mjs';
// Diagnostic overlay on the most recent archived baseline. No historical mutation.
export function analyzeVisibility(databases,{now=new Date().toISOString()}={}){const rows=new Map();for(const db of databases)for(const r of db.prepare('SELECT id,site,model,retrieved FROM snapshots').iterate())rows.set(r.id,{...r,db});const read=r=>readSnapshot(r.db.prepare('SELECT * FROM snapshots WHERE id=?').get(r.id));const reports=[];
 for(const site of sites){const r=[...rows.values()].filter(r=>r.site===site.id&&r.model==='snowradar_baseline').sort((a,b)=>b.retrieved.localeCompare(a.retrieved))[0];if(!r)continue;const p=read(r),members=(p.members||[]).map(id=>rows.get(id)).filter(Boolean).map(m=>({id:m.model,data:read(m).data,stamp:Date.parse(m.retrieved)}));const diagnosis=evaluate({members,combined:p.data,elevation:site.elev,now:Date.parse(now)});reports.push({site:site.id,baselineSnapshot:r.id,retrieved:r.retrieved,...diagnosis});}
 return reports;
}
