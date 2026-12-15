(() => {
  const init = () => {
    const button = document.getElementById('langButton');
    const menu = document.getElementById('langMenu');
    if (!button || !menu || button.dataset.languageMenuReady === '1') return;
    button.dataset.languageMenuReady = '1';
    document.body.appendChild(menu);
    Object.assign(menu.style, {
      position: 'fixed', display: 'none', zIndex: '2147483000',
      width: 'min(220px, calc(100vw - 24px))', maxHeight: 'min(70vh, 420px)',
      overflowY: 'auto', margin: '0', padding: '6px 0',
      borderRadius: '14px', background: 'rgba(8,22,48,.98)',
      border: '1px solid rgba(34,211,238,.65)',
      boxShadow: '0 16px 48px rgba(0,0,0,.55)', backdropFilter: 'blur(18px)'
    });
    menu.classList.remove('hidden');
    menu.innerHTML = [
      ['EN','English'],['ES','Español'],['FR','Français'],['DE','Deutsch'],
      ['IT','Italiano'],['PT','Português'],['PL','Polski'],['NL','Nederlands'],
      ['RU','Русский'],['ZH','中文'],['JA','日本語'],['AR','العربية']
    ].map(([code,name]) => '<button type="button" role="option" data-code="'+code+'" style="display:flex;width:100%;justify-content:space-between;align-items:center;padding:11px 15px;color:#f8fafc;background:transparent;border:0;text-align:left;font:600 14px Inter, sans-serif;cursor:pointer"><span>'+name+'</span><span style="color:#67e8f9;font-size:11px">'+code+'</span></button>').join('');
    let opened = false;
    const place = () => {
      const r = button.getBoundingClientRect();
      const width = Math.min(220, window.innerWidth - 24);
      menu.style.width = width + 'px';
      menu.style.left = Math.max(12, Math.min(window.innerWidth - width - 12, r.right - width)) + 'px';
      menu.style.top = Math.min(window.innerHeight - 12, r.bottom + 8) + 'px';
      if (parseFloat(menu.style.top) + menu.offsetHeight > window.innerHeight - 8) {
        menu.style.top = Math.max(8, r.top - menu.offsetHeight - 8) + 'px';
      }
    };
    const close = () => {
      opened = false; menu.style.display = 'none';
      button.setAttribute('aria-expanded','false');
      const chevron = document.getElementById('langChevron');
      if (chevron) chevron.style.transform = '';
    };
    button.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      opened = !opened;
      if (opened) {
        menu.classList.remove('hidden');
        menu.style.display = 'block';
        place();
        button.setAttribute('aria-expanded','true');
        const chevron = document.getElementById('langChevron');
        if (chevron) chevron.style.transform = 'rotate(180deg)';
      } else close();
    });
    menu.addEventListener('click', e => {
      e.stopPropagation();
      const option = e.target.closest('[data-code]');
      if (!option) return;
      const code = option.dataset.code;
      if (typeof window.setLanguage === 'function') window.setLanguage(code);
      else {
        document.getElementById('currentLangCode').textContent = code;
        try { localStorage.setItem('toogle-language', code); } catch (_) {}
      }
      close();
    });
    document.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', () => { if (opened) place(); });
    window.addEventListener('scroll', () => { if (opened) place(); }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();