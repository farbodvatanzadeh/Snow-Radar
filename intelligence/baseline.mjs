import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function buildEnsemble'));
if(!source)throw Error('Protected production engine missing');
const prefix=source.slice(0,source.indexOf('function wxIcon'));
const scope={window:{},localStorage:{getItem:()=>null},URLSearchParams};vm.createContext(scope);
vm.runInContext(prefix+'\n'+source.match(/function rankDay\([^\n]+/)[0]+'\n'+source.match(/function agreement\([^\n]+/)[0]+'\nthis.baseline={buildEnsemble,summary,rankDay,agreement,models,vars,resorts,elevationPresets};',scope,{timeout:1000});
export const baseline=scope.baseline;
export function combine(results){return baseline.buildEnsemble(results.map(r=>r?{data:r}:{}))}
