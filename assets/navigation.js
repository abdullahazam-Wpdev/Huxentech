(()=>{const drops=[...document.querySelectorAll('.mega-drop')],fine=matchMedia('(hover: hover) and (pointer: fine)');let timer;const setPanelTop=()=>{if(!drops.some(d=>d.open))return;const header=document.querySelector('.inner-header,header.nav');if(header){const top=header.getBoundingClientRect().bottom;document.documentElement.style.setProperty('--mega-top',`${top}px`)}};addEventListener('resize',setPanelTop,{passive:true});addEventListener('scroll',setPanelTop,{passive:true});setPanelTop();function close(except){drops.forEach(d=>{if(d!==except)d.open=false})}drops.forEach(drop=>{const trigger=drop.querySelector('summary');drop.addEventListener('toggle',()=>{if(drop.open){setPanelTop();close(drop)}});drop.addEventListener('pointerenter',()=>{if(!fine.matches)return;clearTimeout(timer);close(drop);drop.open=true});drop.addEventListener('pointerleave',()=>{if(!fine.matches)return;timer=setTimeout(()=>{if(!drop.contains(document.activeElement))drop.open=false},160)});trigger.addEventListener('focus',()=>{clearTimeout(timer)});drop.addEventListener('focusout',e=>{if(!drop.contains(e.relatedTarget)&&!drop.matches(':hover'))drop.open=false})});document.addEventListener('keydown',e=>{if(e.key==='Escape'){const active=drops.find(d=>d.open);if(active){active.open=false;active.querySelector('summary').focus()}}});document.addEventListener('click',e=>{if(!e.target.closest('.mega-drop'))close()})})();

// Open the matching Chinese page on its dedicated domain.
if (location.hostname !== 'cn.huxentech.com') {
  document.querySelectorAll('a[lang="zh-Hans"], a[hreflang="zh-Hans"]').forEach((link) => {
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && (url.pathname === '/zh' || url.pathname.startsWith('/zh/'))) {
      link.href = 'https://cn.huxentech.com' + (url.pathname.slice(3) || '/') + url.search + url.hash;
    }
  });
}
