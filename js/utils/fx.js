// Efek gerak: tingkat animasi (aturan "motion"), transisi masuk halaman, hitung-naik angka, dan percikan perayaan.
// Semua menghormati aturan Tingkat animasi (Penuh/Ringan/Mati) dan preferensi sistem "kurangi gerakan".
import { getRule } from './rules.js';

export const motionLevel = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : getRule('motion'));
export const applyMotion = () => { document.documentElement.dataset.motion = motionLevel(); };

const fmtNum = (n, dec) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: dec, minimumFractionDigits: dec }).format(n);

// Elemen dengan data-count="83" data-suffix="%" [data-dec="1"] dihitung naik dari 0. Teks akhir sudah ada di HTML (aman tanpa JS).
export function runCountUps(root) {
  if (motionLevel() !== 'full') return;
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = Number(el.dataset.count), dec = Number(el.dataset.dec || 0), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (!Number.isFinite(to) || to === 0) return;
    const t0 = performance.now(), dur = 650;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - (1 - p) ** 3;
      el.textContent = pre + fmtNum(to * e, dec) + suf;
      if (p < 1) requestAnimationFrame(tick); else el.textContent = pre + fmtNum(to, dec) + suf;
    };
    requestAnimationFrame(tick);
  });
}

let enterTimer;
// Memutar ulang animasi masuk pada isi halaman (dipanggil saat halaman tampil dan saat data pertama kali muncul).
export function playEnter() {
  const v = document.getElementById('view');
  if (!v) return;
  if (motionLevel() === 'off') { v.classList.remove('enter'); return; }   // bersihkan sisa kelas dari halaman sebelumnya
  v.classList.remove('enter');
  void v.offsetWidth;
  v.classList.add('enter');
  clearTimeout(enterTimer);
  enterTimer = setTimeout(() => v.classList.remove('enter'), 1100);
  runCountUps(v);
}

// FLIP: ambil posisi elemen sebelum digambar ulang, lalu animasikan perpindahannya ke posisi baru (mis. kebiasaan yang dicentang turun ke bawah).
export const snapshotRects = (root, sel, attr) => new Map([...root.querySelectorAll(sel)].map(el => [el.getAttribute(attr), el.getBoundingClientRect()]));
export function flipFrom(root, sel, attr, before) {
  if (!before?.size || motionLevel() !== 'full') return;
  root.querySelectorAll(sel).forEach(el => {
    const b = before.get(el.getAttribute(attr));
    if (!b) return;
    const dy = b.top - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 2 || !el.animate) return;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
  });
}

export function replay(el) {
  if (!el || motionLevel() === 'off') return;
  el.classList.remove('replay'); void el.offsetWidth; el.classList.add('replay');
  setTimeout(() => el.classList.remove('replay'), 900);
}

// Percikan kecil dari tengah sebuah elemen (mis. kotak centang). Aturan "celebrate" + animasi Penuh.
// anchor: elemen ATAU posisi {left,top,width,height} yang diambil sebelum elemen digambar ulang (elemen bisa terhapus saat data berubah).
export const rectOf = el => (el && el.getBoundingClientRect ? el.getBoundingClientRect() : null);
export function burst(anchor) {
  if (!anchor || !getRule('celebrate') || motionLevel() !== 'full') return;
  const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor;
  if (!r.width) return;
  const box = document.createElement('div');
  box.className = 'fx-burst';
  box.style.left = `${r.left + r.width / 2}px`; box.style.top = `${r.top + r.height / 2}px`;
  const colors = ['--c-primary', '--c-success', '--c-warning', '--c-primary-ink'];
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.4, d = 26 + Math.random() * 30, p = document.createElement('i');
    p.className = 'fx-p';
    p.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--rot:${Math.round(Math.random() * 360)}deg;background:rgb(var(${colors[i % 4]}));animation-delay:${Math.round(Math.random() * 60)}ms`;
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 1000);
}
