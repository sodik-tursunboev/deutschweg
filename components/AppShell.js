'use client';

import Link from 'next/link';
import { ArrowLeft, Settings, LogOut } from './ui/icons';
import { SaraAvatar } from './Sara';
import RobotMascot from './RobotMascot';
import Room from './Room';

/** Dark banner that opens every lesson, with Sara in her room on the right. */
export function MissionHero({ n, title, sub, label }) {
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-ink text-white min-h-[196px] sm:min-h-[232px] flex">
      <div className="relative z-10 w-[56%] sm:w-[58%] py-5 pl-5 pr-2 sm:p-7 flex flex-col justify-center">
        <p className="text-[13px] font-bold text-pop tabular-nums">{label} {n}</p>
        <h1 className="h-display text-[clamp(17px,4.9vw,38px)] leading-[1.05] mt-1.5 text-balance">{title}</h1>
        {sub && <p className="text-[14px] sm:text-[15px] leading-snug text-white/75 mt-2.5 max-w-[36ch]">{sub}</p>}
      </div>
      <div className="absolute inset-y-0 right-0 w-[44%] sm:w-[42%] rounded-l-[28px] overflow-hidden">
        <Room size={116} greet="curtsy" className="sm:hidden" />
        <Room size={146} greet="curtsy" className="hidden sm:block" />
      </div>
    </section>
  );
}

/** Header, lesson banner and page frame shared by every tab. */
export default function AppShell({ brand, tabs, active, home, onOpen, onLogout, onAbout, level, t, children }) {
  const i = tabs.findIndex((x) => x.id === active);
  const mission = active === home ? null : tabs[i];
  return (
    <main className="max-w-4xl mx-auto min-h-screen px-4 sm:px-6 pb-24">
      <header className="flex items-center gap-2.5 py-3.5 sticky top-0 z-20 bg-paper/95 -mx-4 sm:-mx-6 px-4 sm:px-6">
        {mission ? (
          <button onClick={() => onOpen(home)} className="btn btn-outline btn-icon" aria-label={t.back}><ArrowLeft size={19} weight="bold" /></button>
        ) : (
          <SaraAvatar size={44} mood="happy" />
        )}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <p className="h-display text-[14px] sm:text-[17px] leading-[1.15] max-w-[7em] sm:max-w-none">{brand}</p>
        </div>
        {level}
        {!mission && (
          <>
            <Link href="/settings" className="btn btn-outline btn-icon" aria-label={t.settings}><Settings size={19} weight="bold" /></Link>
            <button onClick={onLogout} className="btn btn-outline btn-icon" aria-label={t.logout}><LogOut size={19} weight="bold" /></button>
          </>
        )}
      </header>

      <div key={active} className="animate-rise pt-1 space-y-4 sm:space-y-5">
        {mission && <MissionHero n={i} title={mission.title} sub={mission.sub} label={t.lesson} />}
        {children}
      </div>

      {!mission && <button onClick={onAbout} className="block mx-auto mt-8 min-h-[44px] text-[14px] font-semibold text-sub underline underline-offset-4 decoration-line hover:text-ink">{t.about}</button>}
      {active !== 'chat' && <RobotMascot />}
    </main>
  );
}
