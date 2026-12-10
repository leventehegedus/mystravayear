import { useEffect, useRef } from 'react';
import type { BuiltPoster } from '../charts';
import { hu } from '../i18n/hu';
import { DESIGN_H, designW, Poster, ScaledFrame } from './Poster';

type Props = { items: BuiltPoster[]; index: number; onIndex: (i: number) => void; onClose: () => void };

/** Full-screen carousel in Instagram order: buttons, arrow keys, swipe, counter. */
export function Lightbox({ items, index, onIndex, onClose }: Props) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const p = items[index];
  const go = (d: number) => onIndex((index + d + items.length) % items.length);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab') {
        // keep focus inside the dialog
        const f = [
          ...document.querySelectorAll<HTMLElement>('.lightbox button, .lightbox summary, .lightbox a'),
        ];
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f[f.length - 1]?.focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0]?.focus();
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  if (!p) return null;
  return (
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${p.num}. ${p.title}`}
      onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x,
          dy = e.clientY - s.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="lb-bar">
        <span className="count" aria-live="polite">
          {hu.app.counter(index + 1, items.length)} · {p.num}. {p.title}
        </span>
        <button ref={closeBtn} className="btn small" onClick={onClose}>
          {hu.app.close} ✕
        </button>
      </div>
      <div className="lb-stage">
        <button className="lb-nav prev" onClick={() => go(-1)} aria-label={hu.app.prev}>
          ←
        </button>
        <ScaledFrame key={p.def.n} w={designW(p)} h={DESIGN_H} fit="contain">
          <Poster p={p} />
        </ScaledFrame>
        <button className="lb-nav next" onClick={() => go(1)} aria-label={hu.app.next}>
          →
        </button>
      </div>
    </div>
  );
}
