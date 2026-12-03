import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { PauseIcon } from '@solar-icons/react/linear/pause';
import { PlayIcon } from '@solar-icons/react/linear/play';
import { RestartIcon } from '@solar-icons/react/linear/restart';
import { ShareIcon } from '@solar-icons/react/linear/share';
import { VolumeCrossIcon } from '@solar-icons/react/linear/volume-cross';
import { VolumeLoudIcon } from '@solar-icons/react/linear/volume-loud';
import { createMusic } from '../app/music';
import { createSoundPlayer } from '../app/sound';
import type { Deck } from './deck';
import { shareSlide } from './share';
import { SCROLLABLE, SlideBody } from './slides';

const SLIDE_MS = 7000;
const HOLD_MS = 220;
const SWIPE_PX = 40;
const SCROLL_PX = 8;

export function Player({ deck }: { deck: Deck }) {
  const sound = useMemo(() => createSoundPlayer({ samples: {} }), []);
  const music = useMemo(() => createMusic(), []);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(() => sound.isEnabled());
  const [toast, setToast] = useState<string | null>(null);
  const story = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; held: boolean; inScroll: boolean; timer: number } | null>(null);
  const last = deck.chapters.length - 1;
  const chapter = deck.chapters[index]!;
  const lingers = SCROLLABLE.has(chapter.id) || index === last;

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(last, to));
      if (next === index) return;
      setDirection(next > index ? 1 : -1);
      setIndex(next);
    },
    [index, last],
  );

  useEffect(() => {
    if (paused || lingers) return;
    const t = window.setTimeout(() => go(index + 1), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [index, paused, lingers, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [index, go]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const inScroll = !!target.closest('[data-scroll]');
    const timer = window.setTimeout(() => {
      if (!press.current) return;
      press.current.held = true;
      if (!inScroll) setPaused(true);
    }, HOLD_MS);
    press.current = { x: e.clientX, y: e.clientY, held: false, inScroll, timer };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    window.clearTimeout(p.timer);
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (p.held) return p.inScroll ? undefined : setPaused(false);
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) return go(index + (dx < 0 ? 1 : -1));
    if (p.inScroll && Math.abs(dy) > SCROLL_PX) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? index - 1 : index + 1);
  };

  const onPointerCancel = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };

  const toggleSound = () => {
    sound.setEnabled(!soundOn);
    setSoundOn(!soundOn);
    if (soundOn) music.stop();
    else music.start();
  };

  useEffect(() => {
    if (!soundOn) return;
    const kick = () => music.start();
    addEventListener('pointerdown', kick, { once: true });
    addEventListener('keydown', kick, { once: true });
    return () => {
      removeEventListener('pointerdown', kick);
      removeEventListener('keydown', kick);
    };
  }, [soundOn, music]);

  useEffect(() => () => music.stop(), [music]);

  const share = async () => {
    setPaused(true);
    setToast('Making your image…');
    const r = await shareSlide(story.current, deck.groupName ?? 'Lookback', index + 1);
    setToast(r === 'saved' ? 'Saved. Post it and tag the group.' : r === 'failed' ? 'Could not make the image. Screenshot it instead.' : null);
    window.setTimeout(() => setToast(null), 2600);
  };

  const onTick = useCallback(() => {}, []);
  const progressStyle = { '--dur': `${SLIDE_MS}ms`, '--state': paused ? 'paused' : 'running' } as CSSProperties;

  return (
    <MotionConfig reducedMotion="user">
      <main className="stage">
        <div
          ref={story}
          className="story"
          role="group"
          aria-roledescription="story"
          aria-label={`${deck.groupName ?? 'Group'} Lookback, slide ${index + 1} of ${last + 1}`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.section
              key={index}
              className="slide"
              initial={{ opacity: 0, x: direction * 48 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -48 }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              aria-live="polite"
            >
              <SlideBody chapter={chapter} groupName={deck.groupName} onTick={onTick} />
            </motion.section>
          </AnimatePresence>

          <div className="progress" style={progressStyle} aria-hidden="true">
            {deck.chapters.map((_, i) => (
              <span key={i} className={i < index ? 'done' : i === index ? (lingers ? 'now held' : 'now') : undefined}>
                <i key={i === index ? `now-${index}` : i} />
              </span>
            ))}
          </div>

          <span className="controls">
            <button className="icon-btn" type="button" onClick={share} aria-label="Share this slide">
              <ShareIcon size={20} />
            </button>
            <button className="icon-btn" type="button" onClick={toggleSound} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>
              {soundOn ? <VolumeLoudIcon size={20} /> : <VolumeCrossIcon size={20} />}
            </button>
            {!lingers && (
              <button className="icon-btn" type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'}>
                {paused ? <PlayIcon size={20} /> : <PauseIcon size={20} />}
              </button>
            )}
          </span>

          {index === last && (
            <div className="end-actions">
              <button className="again primary" type="button" onClick={share}>
                <ShareIcon size={18} /> Share
              </button>
              <button className="again" type="button" onClick={() => go(0)}>
                <RestartIcon size={18} /> Watch again
              </button>
            </div>
          )}
          {toast && (
            <p className="toast" role="status">
              {toast}
            </p>
          )}
          {index === 0 && <p className="hint">Tap to continue</p>}
        </div>
      </main>
    </MotionConfig>
  );
}
