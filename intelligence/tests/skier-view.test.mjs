import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('advanced disclosures default closed and tables fit their scroll containers',()=>{
 assert.match(read('dashboard.html'),/<details id="sri-advanced">/);
 assert.match(read('visibility-ui.js'),/if\(!intel.open\|\|!current\|\|!detailDirty\)return/);
 assert.match(read('dashboard.js'),/if\(advanced&&!advanced.open\)return/);
 assert.match(read('visibility.css'),/max-inline-size:100%;max-height:none;overflow-x:auto/);
});
test('migration fills omitted panels and preserves other order and visibility preferences',()=>{
 const cfg={order:['b','extraHistory','a','visibility-risk'],hidden:['b']};
 const context={dashCfg:cfg,dashDefault:['a','b','snowradar-intelligence','visibility-risk','extraHistory','sr-dash-11','sr-dash-12'],put(){},applyDash(){}};
 vm.runInNewContext(read('visibility-layout.js'),context);
 assert.deepEqual([...cfg.order],['b','a','visibility-risk','snowradar-intelligence','extraHistory','sr-dash-11','sr-dash-12']);
 assert.deepEqual(cfg.hidden,['b']);
});
