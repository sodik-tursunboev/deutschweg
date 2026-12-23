'use client';

import { ArrowRight } from './ui/icons';
import Art from './Art';
import Room from './Room';

const XP_PER_LEVEL = 100;

// 1 слово, 2 слова, 5 слов. Plain strings (English) are used as they are.
function unit(n, forms) {
  if (!Array.isArray(forms)) return forms;
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return forms[0];
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? forms[1] : forms[2];
}

/** The card that opens the home screen: who she is, how far she got, and Sara in her room. */
export default function PlayerCard({ name, line, streak, words, sessions, loading, onStart, t }) {
  const xp = sessions * 20 + words * 5;
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const into = xp % XP_PER_LEVEL;
  const show = (v) => (loading ? '–' : v);
  const tiles = [['flame', streak, t.streak], ['books', words, t.words], ['trophy', sessions, t.sessions]];
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-ink text-white md:flex md:min-h-[430px]">
      <div className="relative h-[312px] md:h-auto md:order-2 md:w-[44%] md:rounded-l-[28px] overflow-hidden">
        <Room size={188} />
      </div>
      <div className="p-5 sm:p-7 md:flex-1 flex flex-col">
        <h1 className="h-display text-[clamp(30px,8.6vw,50px)] leading-none break-words">{name}</h1>
        <p className="text-[15px] text-white/75 mt-2.5 max-w-[38ch] leading-snug">{loading ? ' ' : line}</p>

        <div className="grid grid-cols-3 gap-2 mt-5">
          {tiles.map(([art, v, label]) => (
            <div key={art} className="rounded-[18px] bg-white/[0.08] px-2 py-3 text-center">
              <Art name={art} size={34} className="mx-auto" />
              <p className="h-display text-[22px] leading-none tabular-nums mt-2">{show(v)}</p>
              <p className="text-[12px] font-semibold text-white/70 mt-1.5 leading-tight">{unit(v, label)}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 md:mt-auto md:pt-5">
          <div className="flex justify-between text-[13px] font-semibold text-white/75">
            <span>{t.level} {show(level)}</span>
            <span className="tabular-nums">{show(into)} / {XP_PER_LEVEL} XP</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/[0.14] overflow-hidden mt-1.5">
            <div className="h-full rounded-full bg-pop transition-[width] duration-700" style={{ width: `${loading ? 0 : Math.max(4, into)}%` }} />
          </div>
          <button onClick={onStart} className="btn btn-pop mt-4 w-full sm:w-auto">{sessions ? t.again : t.first} <ArrowRight size={18} weight="bold" /></button>
        </div>
      </div>
    </section>
  );
}

/** The list of lessons on the home screen. */
export function Missions({ tabs, home, onOpen, title }) {
  return (
    <section className="space-y-3 pt-1">
      <h2 className="h-display text-[22px]">{title}</h2>
      <div className="grid sm:grid-cols-2 gap-2.5">
        {tabs.filter((x) => x.id !== home).map((m) => (
          <button key={m.id} onClick={() => onOpen(m.id)} className="group card sm:last:odd:col-span-2 !rounded-[20px] p-3.5 sm:p-4 flex items-center gap-3.5 text-left hover:border-ink transition-colors">
            <span className="w-12 h-12 rounded-[15px] bg-ink text-pop flex items-center justify-center shrink-0 group-hover:rotate-[-6deg] transition-transform"><m.icon size={24} weight="fill" /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-[16px] font-extrabold">{m.title}</span>
              <span className="block text-[14px] text-sub leading-snug">{m.sub}</span>
            </span>
            <ArrowRight size={18} weight="bold" className="text-sub shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>
        ))}
      </div>
    </section>
  );
}

/** All awards: the earned ones in colour, the rest waiting. */
export function Awards({ badges, have, title }) {
  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="h-display text-[18px]">{title}</h2>
        <span className="chip bg-ink text-pop tabular-nums">{badges.filter((b) => b.test(have)).length} / {badges.length}</span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {badges.map((b) => {
          const got = b.test(have);
          return (
            <div key={b.id} className={`rounded-[18px] px-2 py-3 text-center ${got ? 'bg-ink text-white' : 'bg-mist text-sub'}`}>
              <Art name={b.art} size={40} className={`mx-auto ${got ? '' : 'grayscale opacity-45'}`} />
              <p className="text-[12px] font-bold leading-tight mt-2">{b.label}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
