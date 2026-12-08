(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.results-carousel').forEach(carousel=>{
    const track=carousel.querySelector('.results-grid');
    carousel.querySelectorAll('[data-results-prev],[data-results-next]').forEach(button=>button.addEventListener('click',()=>{
      const card=track.querySelector('.result-card');
      track.scrollBy({left:(card.getBoundingClientRect().width+14)*(button.hasAttribute('data-results-next')?1:-1),behavior:reduced.matches?'auto':'smooth'});
    }));
  });
  if(reduced.matches||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const el=entry.target,original=el.textContent,match=original.match(/^(~?)([\d,.]+)(k?)$/i);
    observer.unobserve(el);if(!match)return;
    const number=Number(match[2].replace(/,/g,'')),decimals=(match[2].split('.')[1]||'').length,start=performance.now();
    const tick=now=>{const progress=Math.min((now-start)/850,1),value=number*(1-Math.pow(1-progress,3));el.textContent=progress===1?original:match[1]+value.toLocaleString('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})+match[3];if(progress<1)requestAnimationFrame(tick)};
    requestAnimationFrame(tick);
  }),{threshold:.6});
  document.querySelectorAll('.result-metric strong').forEach(el=>observer.observe(el));
})();
