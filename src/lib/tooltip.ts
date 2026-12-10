/** One global tooltip for every `[data-tip]` mark, as in the prototype. */
import type { TipApi } from '../charts/common';

let tip: HTMLDivElement | null = null;

function el(): HTMLDivElement {
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'tip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
  }
  return tip;
}

function place(e: { clientX: number; clientY: number }) {
  const t = el(),
    w = t.offsetWidth,
    h = t.offsetHeight;
  let x = e.clientX + 14,
    y = e.clientY + 14;
  if (x + w > innerWidth - 8) x = e.clientX - w - 14;
  if (y + h > innerHeight - 8) y = e.clientY - h - 14;
  t.style.left = Math.max(6, x) + 'px';
  t.style.top = Math.max(6, y) + 'px';
}

export const tipApi: TipApi = {
  show(text, e) {
    const t = el();
    t.textContent = text;
    t.style.opacity = '1';
    place(e);
  },
  hide() {
    if (tip) tip.style.opacity = '0';
  },
};

/** Installs document listeners; returns a cleanup. */
export function installTooltips(): () => void {
  const on = (e: PointerEvent) => {
    const target = e.target as Element | null;
    const t = target?.closest?.('[data-tip],[data-dyn]');
    if (!t) return tipApi.hide();
    if (t.hasAttribute('data-dyn')) return;
    tipApi.show(t.getAttribute('data-tip') ?? '', e);
  };
  const hide = () => tipApi.hide();
  document.addEventListener('pointermove', on);
  document.addEventListener('pointerdown', on);
  window.addEventListener('scroll', hide, { passive: true });
  return () => {
    document.removeEventListener('pointermove', on);
    document.removeEventListener('pointerdown', on);
    window.removeEventListener('scroll', hide);
  };
}
