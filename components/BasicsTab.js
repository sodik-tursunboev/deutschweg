'use client';

import { useState } from 'react';
import { GraduationCap, Volume2, ChevronRight } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import { speakGerman } from '@/lib/speech';
import { ALPHABET, SPECIAL_LETTERS, SOUND_RULES, FIRST_PHRASES, ARTICLE_RULE } from '@/lib/basics';

const SECTIONS = [
  { id: 'alphabet', label: 'Алфавит', emoji: '' },
  { id: 'special', label: 'Умлауты', emoji: '' },
  { id: 'sounds', label: 'Звуки', emoji: '' },
  { id: 'phrases', label: 'Первые фразы', emoji: '' },
  { id: 'articles', label: 'Артикли', emoji: '' },
];

export default function BasicsTab() {
  const [section, setSection] = useState('alphabet');

  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-3">
        <p className="text-[13px] text-sub">
          Начните отсюда, если вы никогда не учили немецкий. Здесь всё, что нужно, чтобы начать читать и говорить.
        </p>

        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-bold border transition-colors ${
 section === s.id ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line hover:bg-mist'
 }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'alphabet' && (
        <div className="card p-5 space-y-3">
          <p className="text-[15px] font-bold text-ink">Немецкий алфавит — 26 букв</p>
          <p className="text-[13px] text-sub">Нажмите на любую букву, чтобы услышать её.</p>
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {ALPHABET.map((l) => (
              <button
                key={l.letter}
                onClick={() => speakGerman(l.letter.split(' ')[0])}
                className="rounded-2xl bg-white border border-line p-3 text-left hover:border-ink transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="h-display text-[18px] text-ink">{l.letter}</span>
                  <Volume2 className="w-3.5 h-3.5 text-sub" />
                </div>
                <p className="text-[13px] text-sub font-semibold">[{l.name}]</p>
                <p className="text-[13px] text-sub">{l.note}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'special' && (
        <div className="card p-5 space-y-3">
          <p className="text-[15px] font-bold text-ink">Особые буквы — их нет в русском</p>
          <p className="text-[13px] text-sub">Это самое непривычное для начинающих. Слушайте и повторяйте.</p>
          <div className="space-y-2">
            {SPECIAL_LETTERS.map((l) => (
              <div key={l.letter} className="rounded-2xl bg-mist p-4 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="h-display text-2xl text-ink">{l.letter}</span>
                  <span className="text-[13px] text-sub font-semibold">[{l.name}]</span>
                  <button onClick={() => speakGerman(l.example.split('—')[0].trim())} className="ml-auto w-8 h-8 rounded-full bg-white border border-line flex items-center justify-center hover:border-ink">
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[13px] text-ink">{l.note}</p>
                <p className="text-[13px] text-ink font-semibold">{l.example}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'sounds' && (
        <div className="card p-5 space-y-3">
          <p className="text-[15px] font-bold text-ink">Сочетания букв</p>
          <p className="text-[13px] text-sub">Выучите эти правила — и вы сможете прочитать почти любое немецкое слово.</p>
          <div className="space-y-2">
            {SOUND_RULES.map((r) => (
              <div key={r.combo} className="rounded-2xl bg-mist px-4 py-3 flex items-center gap-3">
                <span className="h-display text-[18px] text-ink w-16 shrink-0">{r.combo}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-ink">читается как {r.sound}</p>
                  <p className="text-[13px] text-sub">{r.example} — [{r.exampleRu}]</p>
                </div>
                <button onClick={() => speakGerman(r.example.split('—')[0].trim())} className="w-8 h-8 rounded-full bg-white border border-line flex items-center justify-center shrink-0 hover:border-ink">
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'phrases' && (
        <div className="card p-5 space-y-3">
          <p className="text-[15px] font-bold text-ink">Первые фразы</p>
          <p className="text-[13px] text-sub">С этими фразами вы уже можете поздороваться и представиться.</p>
          <div className="space-y-2">
            {FIRST_PHRASES.map((p) => (
              <div key={p.de} className="rounded-2xl bg-white border border-line px-4 py-3 flex items-center gap-3">
                <button onClick={() => speakGerman(p.de)} className="w-9 h-9 rounded-full border border-line flex items-center justify-center shrink-0 hover:border-ink">
                  <Volume2 className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="h-display text-ink">{p.de}</p>
                  <p className="text-[13px] text-sub">{p.ru} · [{p.phonetic}]</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'articles' && (
        <div className="card p-5 space-y-3">
          <div className="flex justify-center"><RobotMascot inline size={70} /></div>
          <p className="text-[15px] font-bold text-ink text-center">{ARTICLE_RULE.title}</p>
          <p className="text-[13px] text-ink leading-relaxed">{ARTICLE_RULE.body}</p>
          <div className="space-y-2">
            {ARTICLE_RULE.items.map((i, idx) => (
              <div key={idx} className="rounded-2xl bg-good-soft px-4 py-3 flex items-center gap-3">
                <span className="h-display text-xl text-ink w-14 shrink-0">{i.article}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{i.gender}</p>
                  <p className="text-[13px] text-sub">{i.example}</p>
                </div>
                <button onClick={() => speakGerman(i.example.split('—')[0].trim())} className="w-8 h-8 rounded-full bg-white border border-line flex items-center justify-center shrink-0 hover:border-ink">
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="rounded-2xl bg-mist px-4 py-3 flex items-start gap-2">
            <ChevronRight className="w-4 h-4 text-bad shrink-0 mt-0.5" />
            <p className="text-[13px] text-ink">
              Совет: учите слово так — не «Tisch», а «<span className="font-bold">der</span> Tisch». Тогда род запомнится сам собой.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
