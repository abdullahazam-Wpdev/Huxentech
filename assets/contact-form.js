(()=>{
/* Lead forms (Round 3 §5): validate → POST /api/contact/ → success / error state.
   Falls back to an email draft only if the backend reports it is not configured yet. Shared by the static
   English runtime (build/runtime.js) and the Chinese form script (assets/contact-form.js). */
function initLeadForms(forms){
  const zh=document.documentElement.lang.startsWith('zh');
  const T={
    sending:zh?'正在提交…':'Sending…',
    ok:zh?'提交成功！感谢您的联系，HUXENTECH 团队会尽快与您沟通。':'Thank you — your enquiry has been received. The HUXENTECH team will be in touch soon.',
    err:zh?'提交暂时未成功，请稍后重试，或通过页面提供的邮箱直接联系我们。':'Your enquiry could not be sent right now. Please try again later, or email us directly at info@huxentech.com.',
    busy:zh?'提交过于频繁，请稍后再试，或直接发送邮件至 info@huxentech.com。':'Too many submissions — please try again in a few minutes, or email info@huxentech.com.',
    svc:zh?'请至少选择一项需要的服务。':'Please choose at least one service.',
    mail:zh?'已为您打开邮件应用，请在邮件中确认并点击发送。如未自动打开，请直接发送邮件至 info@huxentech.com。':'Your email app has opened with a draft. Press send to submit. If nothing opened, email info@huxentech.com.'
  };
  forms.forEach(form=>{
    const t0=Date.now();
    const status=form.querySelector('.form-status,.xform-status');
    const say=(msg,kind)=>{if(status){status.textContent=msg;status.dataset.state=kind||''}};
    const collect=()=>{const d={};form.querySelectorAll('input[name],select[name],textarea[name]').forEach(el=>{
      if(el.type==='checkbox'){if(el.name==='consent'){d.consent=el.checked;return}if(el.checked)(d[el.name]=d[el.name]||[]).push(el.value);return}
      if(el.multiple){d[el.name]=[...el.selectedOptions].map(o=>o.value||o.text);return}
      d[el.name]=el.value.trim()});return d};
    const mailto=d=>{const subject=encodeURIComponent(d.subject||form.dataset.subject||'Website enquiry');
      const body=Object.entries(d).filter(([k,v])=>!['subject','hp','consent'].includes(k)&&v&&v.length!==0).map(([k,v])=>`${k}: ${Array.isArray(v)?v.join(', '):v}`).join('\n');
      location.href=`mailto:info@huxentech.com?subject=${subject}&body=${encodeURIComponent(body)}`;say(T.mail,'info')};
    form.addEventListener('submit',e=>{
      e.preventDefault();
      if(!form.reportValidity())return;
      const d=collect();
      const needsSvc=form.querySelector('[name=services]')&&form.dataset.servicesRequired!==undefined;
      if(needsSvc&&!(d.services&&d.services.length)){say(T.svc,'error');return}
      const kind=form.dataset.form||(form.querySelector('[name=website][required]')?'audit':'contact');
      const btn=form.querySelector('[type=submit]');if(btn)btn.disabled=true;say(T.sending,'info');
      fetch('/api/contact/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...d,form:kind,lang:zh?'zh':'en',t:Date.now()-t0,page:location.pathname})})
        .then(r=>r.json().catch(()=>({})).then(j=>({r,j})))
        .then(({r,j})=>{
          if(r.ok&&j.ok){say(T.ok,'ok');form.reset()}
          else if(j.error==='not_configured')mailto(d);
          else if(r.status===429)say(T.busy,'error');
          else say(T.err,'error')})
        .catch(()=>say(T.err,'error'))
        .finally(()=>{if(btn)btn.disabled=false});
    });
  });
}

initLeadForms([...document.querySelectorAll('.contact-form')]);
})();
