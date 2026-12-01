/* One-time UI order migration; preserve every unrelated dashboard preference. */
(()=>{const key='snowradar-visibility-layout-v1';try{if(localStorage.getItem(key)==='done')return}catch{}
 if(typeof dashCfg==='undefined'||typeof dashDefault==='undefined'||typeof applyDash!=='function')return;
 if(Array.isArray(dashCfg.order)&&dashCfg.order.includes('visibility-risk')){
  const ids=[...new Set([...dashCfg.order.filter(id=>dashDefault.includes(id)),...dashDefault])];
  if(ids.at(-1)!=='visibility-risk'){dashCfg.order=[...ids.filter(id=>id!=='visibility-risk'),'visibility-risk'];put('sr-dashboard-v2',dashCfg);applyDash()}
 }
 try{localStorage.setItem(key,'done')}catch{}
})();
