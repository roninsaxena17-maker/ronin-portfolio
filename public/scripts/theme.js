// Run before the styles load so the first paint uses the chosen palette.
window.portfolioTheme = (() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: light)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const choices = ['system','dark','light'];
  function read() {
    try { return localStorage.getItem('rs-theme') } catch { return null }
  }
  let mode = read() || 'system';
  function apply() {
    const light = mode === 'light' || (mode === 'system' && system.matches);
    root.dataset.theme = light ? 'light' : 'dark';
    root.style.colorScheme = root.dataset.theme;
    document.querySelector('meta[name="theme-color"]').content = light ? '#f6f8fc' : '#080d18';
    const button = document.getElementById('themeSwitch');
    if (!button) return;
    const name = 'Theme · '+mode+' · switch to '+(light?'dark':'light')+' (⇧ click for system)';
    button.title = name;
    button.setAttribute('aria-label',name);
    button.dataset.mode = mode;
  }
  let transition;
  function set(next) {
    if (!choices.includes(next)) return;
    mode = next;
    try { localStorage.setItem('rs-theme',mode) } catch {}
    const button = document.getElementById('themeSwitch');
    transition?.skipTransition();
    if (reduced.matches || !button) return apply();
    if (!document.startViewTransition) {
      root.classList.add('theme-fade');
      apply();
      setTimeout(()=>root.classList.remove('theme-fade'),470);
      return;
    }
    const rect = button.getBoundingClientRect();
    root.style.setProperty('--switch-x',rect.left+rect.width/2+'px');
    root.style.setProperty('--switch-y',rect.top+rect.height/2+'px');
    root.classList.add('switching');
    const current = transition = document.startViewTransition(apply);
    current.finished.finally(()=>{
      if (current === transition) {root.classList.remove('switching');transition=null}
    });
  }
  apply();
  system.addEventListener('change',()=>{if (mode==='system') apply()});
  function sync(){mode=read() || mode;apply()}
  addEventListener('pageshow',sync);
  addEventListener('storage',sync);
  return {set,apply,choices,get mode(){return mode}};
})();
