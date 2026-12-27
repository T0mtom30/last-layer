// Hold to start, touch to stop, like a competition timer. Shared by both apps.
// A start control has data-hold; its changing label is in .holdtext.
function holdTimer({ isRunning, start, stop }) {
  const NEED = 500;
  let arm = null, muted = false;
  const show = (el, state, text) => { el.dataset.hold = state; const t = el.querySelector('.holdtext'); if (t) t.textContent = text; };
  const begin = (el, id) => {
    const label = el.querySelector('.holdtext')?.textContent;
    show(el, 'wait', 'Keep holding');
    arm = { el, id, label, ok: false };
    arm.timer = setTimeout(() => { if (arm) { arm.ok = true; show(arm.el, 'ready', 'Let go to start'); } }, NEED);
  };
  const end = go => {
    if (!arm) return;
    const { el, ok, timer, label } = arm;
    clearTimeout(timer); arm = null;
    if (go && ok && el.isConnected) return start();
    show(el, '', go ? 'Hold a little longer' : label);
  };
  // the touch that stops the clock must not also press whatever appears under it
  const halt = e => { e.preventDefault(); muted = true; stop(); };
  const unmute = () => { if (muted) setTimeout(() => muted = false, 350); };
  const on = (t, f) => document.addEventListener(t, f, { capture: true, passive: false });
  on('pointerdown', e => {
    if (e.button || arm) return;
    const b = e.target.closest('[data-act]');
    if (isRunning()) { if (!b || 'stop' in b.dataset) halt(e); return; }
    if (b && 'hold' in b.dataset) begin(b, e.pointerId);
  });
  on('pointerup', e => { unmute(); if (arm?.id === e.pointerId) end(true); });
  on('pointercancel', e => { unmute(); if (arm?.id === e.pointerId) end(false); });
  on('contextmenu', e => { if (arm || e.target.closest('[data-hold],[data-stop]')) e.preventDefault(); });
  on('keydown', e => {
    if (e.key !== ' ' || /INPUT/.test(e.target.tagName)) return;
    if (arm || muted) return e.preventDefault();
    if (isRunning()) return halt(e);
    const b = e.target.closest('button,a,summary'), el = document.querySelector('[data-hold]');
    if (!el || e.repeat || document.querySelector('.sheet') || (b && b !== el)) return;
    e.preventDefault(); begin(el, 'key');
  });
  on('keyup', e => { if (e.key !== ' ') return; if (arm || muted) e.preventDefault(); unmute(); if (arm?.id === 'key') end(true); });
  // a plain tap does nothing; Enter and assistive technology, which send no pointer, still start it
  on('click', e => { if (muted || (e.detail && e.target.closest('[data-hold],[data-stop]'))) { e.preventDefault(); e.stopPropagation(); } });
  addEventListener('blur', () => end(false));
  document.addEventListener('visibilitychange', () => document.hidden && end(false));
}
