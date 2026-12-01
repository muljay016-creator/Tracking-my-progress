// Popover sederhana: klik di luar atau Esc menutup. Mengembalikan { open, close }.
export function attachPopover(btn, panel) {
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const open = () => { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  btn.addEventListener('click', () => (panel.hidden ? open() : close()));
  document.addEventListener('click', e => {
    if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); }
  });
  return { open, close };
}
