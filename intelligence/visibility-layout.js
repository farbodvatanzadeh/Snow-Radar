/* Preserve relative order of unaffected panels and existing hidden flags. */
(()=>{
 if(typeof document!=='undefined'){
  const heading=document.querySelector('#extraHistory > h3');
  heading?.addEventListener('click',event=>{
   if(!event.target.closest('button'))heading.querySelector('.sr-fold-button')?.click();
  });
 }
 const key='snowradar-skier-layout-final';
 try{if(localStorage.getItem(key)==='done')return}catch{}
 if(typeof dashCfg==='undefined'||!Array.isArray(dashCfg.order))return;
 const tail=['visibility-risk','snowradar-intelligence','extraHistory','sr-dash-11','sr-dash-12'].filter(id=>dashDefault.includes(id));
 const existing=[...new Set([...dashCfg.order,...dashDefault])].filter(id=>dashDefault.includes(id));
 dashCfg.order=[...existing.filter(id=>!tail.includes(id)),...tail];
 put('sr-dashboard-v2',dashCfg);
 applyDash();
 try{localStorage.setItem(key,'done')}catch{}
})();
