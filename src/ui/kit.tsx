import { motion, useReducedMotion, type TargetAndTransition } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Logo } from './Logo';

export const COLORS = {
  coal: '#272727',
  cream: '#EFEFEA',
  yellow: '#DAB503',
  lavender: '#9691FF',
  red: '#FF4834',
  green: '#95C90D',
} as const;

export type Tone = 'coal' | 'cream';
export type Accent = 'yellow' | 'lavender' | 'red' | 'green';

const BG = import.meta.glob('./assets/bg/*.jpg', { eager: true, import: 'default' }) as Record<string, string>;
export const bg = (n: number) => BG[`./assets/bg/bg-${String(n).padStart(2, '0')}.jpg`];

export const spring = { type: 'spring', stiffness: 340, damping: 34 } as const;
export const n = (x: number) => x.toLocaleString('en-US');

export function fit(text: string, width: number, max: number, min: number, ratio = 0.88): number {
  return Math.round(Math.max(min, Math.min(max, width / Math.max(1, text.length * ratio))));
}

export function useCountUp(target: number, active: boolean, onTick?: () => void): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (!active || reduce) {
      setValue(reduce ? target : 0);
      return;
    }
    let raf = 0;
    let start: number | undefined;
    const duration = Math.min(1600, 600 + Math.log10(target + 1) * 300);
    const step = (t: number) => {
      start ??= t;
      const p = Math.min(1, (t - start) / duration);
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) {
        onTick?.();
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, active, reduce, onTick]);
  return value;
}

const MAX_STRETCH = 1.3;
export const vy = (y: number) => `calc(${y}px * var(--k, 1))`;

export function Canvas({ tone, image, groupName, fill, foot = true, children }: { tone: Tone; image?: string; groupName: string | null; fill?: string; foot?: boolean; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ s: 0.35, x: 0, y: 0, h: 1920 });
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e!.contentRect;
      const s = Math.min(width / 1080, height / 1920);
      const h = Math.min(1920 * MAX_STRETCH, Math.max(1920, height / s));
      setBox({ s, x: (width - 1080 * s) / 2, y: Math.max(0, (height - h * s) / 2), h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ink = tone === 'coal' ? COLORS.cream : COLORS.coal;
  const paper = fill ?? (tone === 'coal' ? COLORS.coal : COLORS.cream);
  return (
    <div ref={wrap} className="canvas-wrap" style={{ background: paper }}>
      <div className="canvas" style={{ height: box.h, transform: `translate(${box.x}px, ${box.y}px) scale(${box.s})`, color: ink, background: paper, '--ink': ink, '--paper': paper, '--k': box.h / 1920 } as CSSProperties}>
        {image && (
          <motion.img className="bg" src={image} alt="" initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }} />
        )}
        {children}
        {foot && <footer className="foot" style={{ color: ink, '--logo-ink': paper } as CSSProperties}>
          <Logo />
          <span>LOOKBACK · {(groupName ?? 'THE GROUP').toUpperCase()}</span>
        </footer>}
      </div>
    </div>
  );
}

type RevealKind = 'up' | 'wipe' | 'pop' | 'fade' | 'left';

const VARIANTS: Record<RevealKind, { initial: TargetAndTransition; animate: TargetAndTransition }> = {
  up: { initial: { opacity: 0, y: 70 }, animate: { opacity: 1, y: 0 } },
  left: { initial: { opacity: 0, x: -90 }, animate: { opacity: 1, x: 0 } },
  pop: { initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 } },
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 } },
  wipe: { initial: { clipPath: 'inset(0 100% 0 0)' }, animate: { clipPath: 'inset(0 0% 0 0)' } },
};

export function At({
  x,
  y,
  w,
  center,
  kind = 'up',
  delay = 0,
  className,
  style,
  children,
}: {
  x?: number;
  y: number;
  w?: number;
  center?: boolean;
  kind?: RevealKind;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const v = VARIANTS[kind];
  const pos: CSSProperties = center ? { left: 0, right: 0, top: vy(y), textAlign: 'center' } : { left: x, top: vy(y), width: w };
  return (
    <motion.div className={`at${className ? ` ${className}` : ''}`} style={{ ...pos, ...style }} initial={v.initial} animate={v.animate} transition={{ ...spring, delay }}>
      {children}
    </motion.div>
  );
}

export function Mark({ children, size, fill = 'var(--ink)', ink = 'var(--paper)', pad = 10, font = 'display' }: { children: ReactNode; size: number; fill?: string; ink?: string; pad?: number; font?: 'display' | 'body' }) {
  return (
    <span className={`mark ${font}`} style={{ fontSize: size, background: fill, color: ink, padding: `0 ${pad}px` }}>
      {children}
    </span>
  );
}

export function Big({ children, size, color, stroke }: { children: ReactNode; size: number; color: string; stroke: string }) {
  return (
    <span className="big" style={{ fontSize: size, color, WebkitTextStroke: `${Math.max(2, size / 90)}px ${stroke}` }}>
      {children}
    </span>
  );
}

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export function initials(name: string): string {
  const digits = /(\d{3})$/.exec(name)?.[1];
  if (name.startsWith('###') && digits) return digits;
  const parts = name.replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : (parts[0] ?? '?').slice(0, 2)).toUpperCase();
}

const AVATAR_FILLS: Accent[] = ['lavender', 'yellow', 'green', 'red'];

export function Avatar({ name, size, round, border, fill }: { name: string; size: number; round?: boolean; border?: string; fill?: Accent }) {
  const color = COLORS[fill ?? AVATAR_FILLS[hash(name) % AVATAR_FILLS.length]!];
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, borderRadius: round ? '50%' : 0, background: color, border: border ? `${Math.max(4, size / 52)}px solid ${border}` : undefined, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Caption({ y, headline, body, center, delay = 0.35 }: { y: number; headline: string; body?: string; center?: boolean; delay?: number }) {
  return (
    <At x={76} y={y} w={928} kind="up" delay={delay} style={{ textAlign: center ? 'center' : 'left' }}>
      <h1 className="cap-h">
        <span className="hl">{headline}</span>
      </h1>
      {body && (
        <p className="cap-b">
          <span className="hl">{body}</span>
        </p>
      )}
    </At>
  );
}
