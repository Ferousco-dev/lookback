import { motion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import ellipses from './assets/ellipses.svg';
import type { Chapter, ChapterDataMap } from '../engine/story/build';
import type { ChapterId } from '../engine/story/ids';
import { vy, At, Avatar, Big, bg, Canvas, Caption, COLORS, fit, Mark, n, spring, useCountUp, type Accent, type Tone } from './kit';

export interface SlideProps<K extends ChapterId> {
  data: ChapterDataMap[K];
  caption: Chapter['caption'];
  groupName: string | null;
  onTick: () => void;
}

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const hourLabel = (h: number) => (h === 0 ? '12AM' : h === 12 ? '12PM' : h < 12 ? `${h}AM` : `${h - 12}PM`);
const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const pct = (x: number) => `${Math.round(x * 100)}%`;

function Header({ y, text, tone, delay = 0.05 }: { y: number; text: string; tone: Tone; delay?: number }) {
  const fill = tone === 'coal' ? COLORS.cream : COLORS.coal;
  const ink = tone === 'coal' ? COLORS.coal : COLORS.cream;
  return (
    <At y={y} center kind="wipe" delay={delay}>
      <Mark size={52} fill={fill} ink={ink} pad={20}>
        {text}
      </Mark>
    </At>
  );
}

function Cover({ data, caption, groupName, onTick }: SlideProps<'cover'>) {
  const messages = useCountUp(data.messages, true, onTick);
  const year = String(data.year ?? new Date().getFullYear());
  const name = data.groupName ?? 'The Group Chat';
  return (
    <Canvas tone="coal" image={bg(11)} groupName={groupName}>
      {[0, 1, 2].map((row) => (
        <At key={row} x={230} y={row * 250} kind="wipe" delay={0.08 * row}>
          <div className="stripes" style={{ backgroundPosition: row % 2 ? '46px 0' : '0 0' }} />
        </At>
      ))}
      <At x={10} y={0} kind="left" delay={0.25}>
        <div className="vyear">
          <Big size={250} color={COLORS.lavender} stroke={COLORS.coal}>
            {year}
          </Big>
        </div>
      </At>
      <At x={76} y={830} kind="up" delay={0.35}>
        <span className="eyebrow">THE GROUP CHAT, REWOUND</span>
      </At>
      <At x={76} y={890} w={928} kind="up" delay={0.45}>
        <div className="display" style={{ fontSize: fit(name, 930, 190, 80), lineHeight: 1, whiteSpace: 'nowrap' }}>
          {name}
        </div>
      </At>
      <At x={76} y={1170} w={928} kind="up" delay={0.6}>
        <div className="stat-row">
          <div>
            <b style={{ color: COLORS.lavender }}>{n(messages)}</b>
            <span>Messages</span>
          </div>
          <div>
            <b>{n(data.members)}</b>
            <span>People</span>
          </div>
          <div>
            <b>{n(data.activeDays)}</b>
            <span>Days</span>
          </div>
        </div>
      </At>
      <Caption y={1420} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function HeadlineAct({ data, caption, groupName, onTick }: SlideProps<'headline-act'>) {
  const count = useCountUp(data.burst.count, true, onTick);
  const hours = Math.max(1, Math.round((data.burst.end - data.burst.start) / 3_600_000));
  return (
    <Canvas tone="coal" image={bg(14)} groupName={groupName}>
      <At y={500} center kind="up" delay={0.1}>
        <span className="display" style={{ fontSize: 62 }}>
          Our Loudest Day
        </span>
      </At>
      <At y={590} center kind="pop" delay={0.2}>
        <Big size={fit(n(data.burst.count), 1040, 300, 160)} color={COLORS.lavender} stroke={COLORS.cream}>
          {n(count)}
        </Big>
      </At>
      <At y={1000} center kind="up" delay={0.4}>
        <span className="body-l">
          messages on <b>{dayLabel(data.burst.date)}</b>, in about <b>{hours}</b> {hours === 1 ? 'hour' : 'hours'}
        </span>
      </At>
      {data.topic && (
        <At y={1100} center kind="wipe" delay={0.55}>
          <Mark size={fit(data.topic, 960, 52, 34)} fill={COLORS.cream} ink={COLORS.coal}>
            {data.topic}
          </Mark>
        </At>
      )}
      <Caption y={1330} headline={caption.headline} body={caption.body} center />
    </Canvas>
  );
}

function RankRows({ rows, tone, mark }: { rows: { name: string; line: string }[]; tone: Tone; mark: Accent | 'ink' }) {
  const ink = tone === 'coal' ? COLORS.cream : COLORS.coal;
  return (
    <>
      {rows.map((r, i) => {
        const y = 390 + i * 196;
        return (
          <div key={r.name}>
            <At x={84} y={y + 50} kind="fade" delay={0.15 + i * 0.09}>
              <span className="display" style={{ fontSize: 65, color: ink }}>
                {i + 1}
              </span>
            </At>
            <At x={175} y={y} kind="pop" delay={0.15 + i * 0.09}>
              <Avatar name={r.name} size={180} border={ink} />
            </At>
            <At x={390} y={y + 30} kind="wipe" delay={0.25 + i * 0.09}>
              <Mark size={fit(r.name, 600, 44, 32)} fill={mark === 'ink' ? ink : COLORS[mark]} ink={tone === 'coal' ? COLORS.coal : COLORS.cream}>
                {r.name}
              </Mark>
            </At>
            <At x={400} y={y + 108} kind="up" delay={0.3 + i * 0.09}>
              <span className="body-s" style={{ color: ink }}>
                {r.line}
              </span>
            </At>
          </div>
        );
      })}
    </>
  );
}

function TopYappers({ data, caption, groupName }: SlideProps<'top-yappers'>) {
  return (
    <Canvas tone="coal" image={bg(17)} groupName={groupName}>
      <Header y={260} text="Top Yappers" tone="coal" />
      <RankRows tone="coal" mark="ink" rows={data.podium.map((p) => ({ name: p.name, line: `${n(p.messages)} messages · ${pct(p.share)}` }))} />
      <Caption y={1400} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function NightCrew({ data, caption, groupName }: SlideProps<'night-crew'>) {
  const peak = Math.max(1, ...data.hours);
  const label = hourLabel(data.peakHour);
  return (
    <Canvas tone="cream" groupName={groupName}>
      <At y={250} center kind="up" delay={0.05}>
        <span className="display" style={{ fontSize: 62 }}>
          Our Peak Hour
        </span>
      </At>
      <At y={300} center kind="pop" delay={0.15}>
        <Big size={fit(label, 1000, 420, 220)} color={COLORS.yellow} stroke={COLORS.coal}>
          {label}
        </Big>
      </At>
      <At x={90} y={840} w={900} kind="fade" delay={0.3}>
        <div className="hours" role="img" aria-label={`Messages by hour, busiest at ${label}`}>
          {data.hours.map((h, i) => (
            <motion.i
              key={i}
              style={{ height: `${Math.max(2, (h / peak) * 100)}%`, background: i === data.peakHour ? COLORS.yellow : i < 5 ? COLORS.lavender : COLORS.coal } as CSSProperties}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ ...spring, delay: 0.35 + i * 0.02 }}
            />
          ))}
        </div>
        <div className="axis">
          <span>12AM</span>
          <span>6AM</span>
          <span>12PM</span>
          <span>6PM</span>
          <span>11PM</span>
        </div>
      </At>
      <At y={1300} center kind="up" delay={0.5}>
        <span className="body-l">
          <b>{pct(data.nightShare)}</b> of messages came after midnight
        </span>
      </At>
      <Caption y={1420} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function CourseRep({ data, caption, groupName, onTick }: SlideProps<'course-rep'>) {
  const starters = useCountUp(data.starters, data.source === 'starters', onTick);
  const title = data.source === 'ai' ? 'The Course Rep' : 'The Human Alarm Clock';
  return (
    <Canvas tone="coal" groupName={groupName}>
      <At x={181} y={-385} kind="fade" delay={0}>
        <motion.img src={ellipses} width={718} height={1294} alt="" initial={{ y: -120 }} animate={{ y: 0 }} transition={{ ...spring, delay: 0.05 }} />
      </At>
      <At x={181} y={263} kind="pop" delay={0.2}>
        <Avatar name={data.name} size={718} round fill="lavender" />
      </At>
      <At x={47} y={960} kind="wipe" delay={0.4}>
        <div className="namebox">
          <span className="display" style={{ fontSize: 46 }}>
            {title}
          </span>
          <span className="display" style={{ fontSize: fit(data.name, 880, 82, 46) }}>
            {data.name}
          </span>
        </div>
      </At>
      {data.source === 'starters' ? (
        <>
          <At y={1400} center kind="up" delay={0.55}>
            <span className="body-l">Broke the silence</span>
          </At>
          <At y={1460} center kind="up" delay={0.6}>
            <span className="num" style={{ fontSize: 140 }}>
              {n(starters)}
            </span>
          </At>
          <At y={1650} center kind="up" delay={0.7}>
            <span className="body-l">times this year</span>
          </At>
        </>
      ) : (
        <Caption y={1400} headline={caption.headline} body={caption.body} center delay={0.55} />
      )}
    </Canvas>
  );
}

function ExamSeason({ data, caption, groupName }: SlideProps<'exam-season'>) {
  const max = Math.max(1, ...data.months.map((m) => m.count));
  const peak = data.months.reduce((a, b) => (b.count > a.count ? b : a), data.months[0]!);
  return (
    <Canvas tone="cream" image={bg(12)} groupName={groupName}>
      <Header y={230} text="The Year in Messages" tone="cream" />
      <At x={90} y={400} w={900} kind="fade" delay={0.1}>
        <div className="months">
          {data.months.map((m, i) => (
            <div key={m.key}>
              <motion.i
                style={{ height: `${Math.max(1.5, (m.count / max) * 100)}%`, background: m.key === peak.key ? COLORS.red : COLORS.coal }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ ...spring, delay: 0.2 + i * 0.04 }}
              />
              <span>{MONTHS[Number(m.key.slice(5, 7)) - 1]}</span>
            </div>
          ))}
        </div>
      </At>
      {data.spikes.slice(0, 3).map((s, i) => (
        <At key={s.start} x={90} y={1120 + i * 90} kind="wipe" delay={0.5 + i * 0.08}>
          <Mark size={42} fill={i === 0 ? COLORS.red : COLORS.coal} ink={COLORS.cream}>
            {dayLabel(s.date)} · {n(s.count)}
          </Mark>
          {s.topic && <span className="body-s spike-topic">{s.topic}</span>}
        </At>
      ))}
      <Caption y={1420} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function Scroll({ top, bottom = 1700, children }: { top: number; bottom?: number; children: ReactNode }) {
  return (
    <div className="scroll" data-scroll style={{ top: vy(top), height: vy(bottom - top) }}>
      {children}
      <div className="scroll-pad" />
    </div>
  );
}

function WordsOfYear({ data, caption, groupName }: SlideProps<'words-of-year'>) {
  return (
    <Canvas tone="cream" groupName={groupName}>
      <At y={170} center kind="up" delay={0.05}>
        <span className="display" style={{ fontSize: 52 }}>
          Words of the Year
        </span>
      </At>
      <Scroll top={270}>
        {data.words.map((w, i) => (
          <motion.div key={w.text} className="word-row" initial={{ clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ ...spring, delay: 0.15 + i * 0.1 }}>
            <span className="display rank">{i + 1}</span>
            <div>
              <Mark size={fit(w.text, 800, i === 0 ? 220 : 180, 64)} fill={COLORS.coal} ink={COLORS.cream}>
                {w.text}
              </Mark>
              <span className="body-s count">said {n(w.count)} times</span>
            </div>
          </motion.div>
        ))}
        <div className="scroll-cap">
          <h1 className="cap-h">
            <span className="hl">{caption.headline}</span>
          </h1>
          {caption.body && (
            <p className="cap-b">
              <span className="hl">{caption.body}</span>
            </p>
          )}
        </div>
      </Scroll>
    </Canvas>
  );
}

function ThePlug({ data, caption, groupName }: SlideProps<'the-plug'>) {
  return (
    <Canvas tone="cream" image={bg(18)} groupName={groupName}>
      <Header y={260} text="The Plugs" tone="cream" />
      <RankRows tone="cream" mark="ink" rows={data.leaders.slice(0, 5).map((l) => ({ name: l.key, line: `${n(l.count)} links & files` }))} />
      <Caption y={1400} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function VoiceNotes({ data, caption, groupName, onTick }: SlideProps<'voice-notes'>) {
  const total = Object.values(data.media).reduce((a, b) => a + (b ?? 0), 0);
  const shown = useCountUp(total, !(data.typesKnown && data.voice[0]), onTick);
  const blocks = [
    data.voice[0] && { label: 'Minister of Voice Notes', who: data.voice[0], unit: 'voice notes' },
    data.stickers[0] && { label: 'Sticker Distribution Agent', who: data.stickers[0], unit: 'stickers' },
  ].filter(Boolean) as { label: string; who: { key: string; count: number }; unit: string }[];
  return (
    <Canvas tone="coal" image={bg(6)} groupName={groupName}>
      <Header y={230} text="Voice Notes & Stickers" tone="coal" />
      {data.typesKnown && blocks.length ? (
        blocks.map((b, i) => (
          <div key={b.label}>
            <At x={76} y={420 + i * 480} kind="up" delay={0.15 + i * 0.15}>
              <span className="body-l">{b.label}</span>
            </At>
            <At x={76} y={490 + i * 480} kind="wipe" delay={0.25 + i * 0.15}>
              <Mark size={fit(b.who.key, 700, 90, 50)} fill={COLORS.cream} ink={COLORS.coal}>
                {b.who.key}
              </Mark>
            </At>
            <At x={76} y={620 + i * 480} kind="pop" delay={0.35 + i * 0.15}>
              <Big size={170} color={COLORS.lavender} stroke={COLORS.cream}>
                {n(b.who.count)}
              </Big>
              <span className="body-l unit">{b.unit}</span>
            </At>
          </div>
        ))
      ) : (
        <>
          <At y={600} center kind="pop" delay={0.2}>
            <Big size={260} color={COLORS.lavender} stroke={COLORS.cream}>
              {n(shown)}
            </Big>
          </At>
          <At y={950} center kind="up" delay={0.4}>
            <span className="body-l">photos, videos, voice notes and stickers</span>
          </At>
        </>
      )}
      <Caption y={1440} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function AskAndAnswer({ data, caption, groupName }: SlideProps<'ask-and-answer'>) {
  const boxes = [
    { label: 'Asked the most', who: data.askers[0]!, unit: 'questions' },
    ...(data.answerers[0] ? [{ label: 'Answered the most', who: data.answerers[0], unit: 'answers' }] : []),
  ];
  return (
    <Canvas tone="coal" image={bg(15)} groupName={groupName}>
      <Header y={285} text="Questions & Answers" tone="coal" />
      {boxes.map((b, i) => (
        <At key={b.label} x={47} y={470 + i * 420} kind="wipe" delay={0.2 + i * 0.2}>
          <div className="namebox small">
            <span className="display" style={{ fontSize: 40 }}>
              {b.label}
            </span>
            <span className="display" style={{ fontSize: fit(b.who.key, 880, 82, 46) }}>
              {b.who.key}
            </span>
            <span className="num" style={{ fontSize: 56, color: COLORS.green }}>
              {n(b.who.count)} {b.unit}
            </span>
          </div>
        </At>
      ))}
      <Caption y={1380} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function Deleted({ data, caption, groupName, onTick }: SlideProps<'deleted'>) {
  const total = useCountUp(data.total, true, onTick);
  return (
    <Canvas tone="coal" image={bg(11)} groupName={groupName}>
      <At y={500} center kind="up" delay={0.05}>
        <span className="display" style={{ fontSize: 62 }}>
          Deleted Messages
        </span>
      </At>
      <At y={580} center kind="pop" delay={0.15}>
        <span className="struck">
          <Big size={300} color={COLORS.red} stroke={COLORS.cream}>
            {n(total)}
          </Big>
        </span>
      </At>
      <At y={1000} center kind="up" delay={0.4}>
        <span className="body-l">We will never know.</span>
      </At>
      <Caption y={1330} headline={caption.headline} body={caption.body} center />
    </Canvas>
  );
}

function Awards({ data, caption, groupName }: SlideProps<'awards'>) {
  return (
    <Canvas tone="cream" groupName={groupName}>
      <Scroll top={150}>
        <motion.div className="hall-head" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
          <Mark size={58} fill={COLORS.coal} ink={COLORS.cream} pad={20}>
            Hall of Fame
          </Mark>
          <span className="body-s">
            {data.awards.length} awards. Everybody wins. No refunds. Scroll down.
          </span>
        </motion.div>
        {data.awards.map((a, i) => (
          <motion.div key={`${a.title}-${i}`} className="award-row" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.15 + Math.min(i, 6) * 0.07 }}>
            <span className="display rank-s">{i + 1}</span>
            <Avatar name={a.member} size={130} border={COLORS.coal} />
            <div>
              <span className="display award-title">{a.title}</span>
              <span className="award-who">
                <Mark size={34} fill={COLORS.coal} ink={COLORS.cream} font="body">
                  {a.member}
                </Mark>
              </span>
              <span className="body-s award-why">{a.reason}</span>
            </div>
          </motion.div>
        ))}
        <div className="scroll-cap">
          <h1 className="cap-h">
            <span className="hl">{caption.headline}</span>
          </h1>
          {caption.body && (
            <p className="cap-b">
              <span className="hl">{caption.body}</span>
            </p>
          )}
        </div>
      </Scroll>
    </Canvas>
  );
}

function BestDuo({ data, caption, groupName, onTick }: SlideProps<'best-duo'>) {
  const count = useCountUp(data.count, true, onTick);
  return (
    <Canvas tone="coal" image={bg(10)} groupName={groupName}>
      <Header y={250} text="Best Duo" tone="coal" />
      <At x={130} y={390} kind="left" delay={0.15}>
        <Avatar name={data.a} size={440} round border={COLORS.coal} fill="lavender" />
      </At>
      <At x={510} y={390} kind="pop" delay={0.3}>
        <Avatar name={data.b} size={440} round border={COLORS.coal} fill="yellow" />
      </At>
      <At y={860} center kind="wipe" delay={0.45}>
        <Mark size={fit(`${data.a} & ${data.b}`, 980, 64, 36)} fill={COLORS.cream} ink={COLORS.coal}>
          {data.a} & {data.b}
        </Mark>
      </At>
      <At y={990} center kind="up" delay={0.55}>
        <Big size={150} color={COLORS.green} stroke={COLORS.cream}>
          {n(count)}
        </Big>
        <span className="body-l" style={{ display: 'block' }}>
          replies to each other
        </span>
      </At>
      <Caption y={1300} headline={caption.headline} body={caption.body} center delay={0.7} />
    </Canvas>
  );
}

const TILE_FILLS = [COLORS.lavender, COLORS.yellow, COLORS.green, COLORS.red];

function BoardSlide({ data, groupName, onTick }: SlideProps<'board'>) {
  const tone: Tone = data.color === 'coal' ? 'coal' : 'cream';
  const fill = COLORS[data.color];
  const ink = tone === 'coal' ? COLORS.cream : COLORS.coal;
  const paper = fill;
  const [first, ...rest] = data.rows;
  const count = useCountUp(first!.count, true, onTick);
  return (
    <Canvas tone={tone} fill={fill} groupName={groupName}>
      <At x={76} y={150} w={930} kind="wipe" delay={0.05}>
        <Mark size={fit(data.title, 900, 64, 40)} fill={ink} ink={paper} pad={18}>
          {data.title}
        </Mark>
      </At>
      <At x={76} y={290} kind="pop" delay={0.15}>
        <div className="hero-av">
          <Avatar name={first!.name} size={300} border={ink} fill={data.color === 'lavender' ? 'yellow' : 'lavender'} />
          <span className="stamp display" style={{ background: ink, color: paper }}>
            No.1
          </span>
        </div>
      </At>
      <At x={420} y={300} w={590} kind="left" delay={0.25}>
        <Mark size={fit(first!.name, 560, 56, 34)} fill={ink} ink={paper}>
          {first!.name}
        </Mark>
      </At>
      <At x={420} y={420} kind="up" delay={0.35}>
        <Big size={fit(n(first!.count), 580, 150, 90)} color={ink} stroke={ink}>
          {n(count)}
        </Big>
        <span className="body-s" style={{ display: 'block', fontWeight: 800, opacity: 1 }}>
          {data.unit}
        </span>
      </At>
      {rest.map((r, i) => (
        <At key={r.name} x={76} y={710 + i * 140} w={928} kind="left" delay={0.45 + i * 0.08}>
          <div className="board-row" style={{ borderColor: ink }}>
            <span className="display">{i + 2}</span>
            <Avatar name={r.name} size={96} border={ink} fill={data.color === 'lavender' ? 'yellow' : 'lavender'} />
            <span className="board-name">{r.name}</span>
            <span className="board-count">{n(r.count)}</span>
          </div>
        </At>
      ))}
      <At x={76} y={1320} w={928} kind="up" delay={0.8}>
        <h1 className="cap-h">
          <span className="hl">{data.headline}</span>
        </h1>
        <p className="cap-b">
          <span className="hl">{data.body}</span>
        </p>
      </At>
    </Canvas>
  );
}

const DAY_LETTERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Weekdays({ data, caption, groupName }: SlideProps<'weekdays'>) {
  const max = Math.max(1, ...data.days);
  return (
    <Canvas tone="cream" groupName={groupName}>
      <Header y={250} text="Weekday Moods" tone="cream" />
      <At x={76} y={400} w={928} kind="fade" delay={0.1}>
        <div className="weekbars">
          {data.days.map((d, i) => (
            <div key={i}>
              <span className="board-count">{n(d)}</span>
              <motion.i
                style={{ height: `${Math.max(2, (d / max) * 100)}%`, background: i === data.peak ? COLORS.red : i >= 5 ? COLORS.lavender : COLORS.coal }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ ...spring, delay: 0.2 + i * 0.06 }}
              />
              <span className="display">{DAY_LETTERS[i]}</span>
            </div>
          ))}
        </div>
      </At>
      <Caption y={1330} headline={caption.headline} body={caption.body} />
    </Canvas>
  );
}

function ByTheNumbers({ data, caption, groupName }: SlideProps<'by-the-numbers'>) {
  return (
    <Canvas tone="coal" groupName={groupName}>
      <Header y={150} text="By the Numbers" tone="coal" />
      <div className="receipts">
        {data.stats.map((r, i) => (
          <motion.div key={r.label} className="receipt" style={{ background: TILE_FILLS[i % 4] }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring, delay: 0.15 + i * 0.07 }}>
            <span className="num" style={{ fontSize: fit(r.value, 400, 96, 52) }}>
              {r.value}
            </span>
            <span className="receipt-label">{r.label}</span>
          </motion.div>
        ))}
      </div>
      <Caption y={1440} headline={caption.headline} body={caption.body} delay={0.7} />
    </Canvas>
  );
}

function FinalFlyer({ data, caption, groupName }: SlideProps<'final-flyer'>) {
  const year = String(data.year ?? new Date().getFullYear());
  const right = data.topWords.length ? { label: 'Words of the Year', items: data.topWords } : { label: 'Night Crew', items: data.nightCrew };
  return (
    <Canvas tone="cream" groupName={groupName} foot={false}>
      <At x={0} y={0} kind="left" delay={0.1}>
        <div className="vyear small">
          <Big size={200} color={COLORS.yellow} stroke={COLORS.coal}>
            {year}
          </Big>
        </div>
      </At>
      <At x={214} y={62} kind="pop" delay={0.2}>
        <div className="poster">
          <div className="poster-faces">
            {data.topYappers.slice(0, 3).map((t) => (
              <Avatar key={t} name={t} size={200} border={COLORS.coal} />
            ))}
          </div>
          <span className="eyebrow">LOOKBACK {year}</span>
          <span className="display" style={{ fontSize: fit(data.groupName ?? 'The Group', 680, 150, 60), lineHeight: 1 }}>
            {data.groupName ?? 'The Group'}
          </span>
          {data.groupTitle && (
            <Mark size={fit(data.groupTitle, 680, 56, 34)} fill={COLORS.yellow} ink={COLORS.coal}>
              {data.groupTitle}
            </Mark>
          )}
        </div>
      </At>
      <At x={76} y={1004} w={460} kind="up" delay={0.35}>
        <span className="label">Top Yappers</span>
        <ol className="tops">
          {data.topYappers.slice(0, 5).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </At>
      <At x={568} y={1004} w={460} kind="up" delay={0.45}>
        <span className="label">{right.label}</span>
        <ol className="tops">
          {right.items.slice(0, 5).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </At>
      <At x={76} y={1444} kind="up" delay={0.55}>
        <span className="label">Messages</span>
        <span className="num" style={{ fontSize: 100, display: 'block' }}>
          {n(data.messages)}
        </span>
      </At>
      <At x={568} y={1444} kind="up" delay={0.6}>
        <span className="label">Peak Hour</span>
        <span className="num" style={{ fontSize: 85, display: 'block' }}>
          {data.peakHour === null ? '—' : hourLabel(data.peakHour)}
        </span>
      </At>
      <span className="sr-only">
        {caption.headline}. {caption.body}
      </span>
    </Canvas>
  );
}

type Renderers = { [K in ChapterId]: (props: SlideProps<K>) => ReactNode };

export const SLIDES: Renderers = {
  cover: Cover,
  'headline-act': HeadlineAct,
  'top-yappers': TopYappers,
  'best-duo': BestDuo,
  'night-crew': NightCrew,
  'course-rep': CourseRep,
  'exam-season': ExamSeason,
  'by-the-numbers': ByTheNumbers,
  'words-of-year': WordsOfYear,
  'the-plug': ThePlug,
  'voice-notes': VoiceNotes,
  'ask-and-answer': AskAndAnswer,
  deleted: Deleted,
  awards: Awards,
  'final-flyer': FinalFlyer,
  board: BoardSlide,
  weekdays: Weekdays,
};

export const SCROLLABLE: ReadonlySet<ChapterId> = new Set(['words-of-year', 'awards']);

export function SlideBody({ chapter, groupName, onTick }: { chapter: Chapter; groupName: string | null; onTick: () => void }) {
  const Render = SLIDES[chapter.id] as (p: SlideProps<typeof chapter.id>) => ReactNode;
  return <Render data={chapter.data as never} caption={chapter.caption} groupName={groupName} onTick={onTick} />;
}
