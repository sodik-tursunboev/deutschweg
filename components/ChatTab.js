'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, MessageCircle, Sparkles } from '@/components/ui/icons';
import RobotMascot from './RobotMascot';
import { supabase } from '@/lib/supabaseClient';
import { logSession } from '@/lib/logSession';
import { getStoredLevel } from '@/lib/level';

const WELCOME = {
  role: 'assistant',
  text: 'Привет, Анна! Я Сара, твой преподаватель немецкого. Задавай любые вопросы — про слова, грамматику или просто поболтаем. С чего начнём?',
};

export default function ChatTab() {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const loggedOnce = useRef(false);

  useEffect(() => { loadHistory(); }, []);
  useEffect(() => { bottomRef.current?.parentElement?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [messages, loading]);

  const loadHistory = async () => {
    if (!supabase) return;
    const { data } = await supabase.from('chat_messages').select('*').order('created_at', { ascending: true }).limit(100);
    if (data && data.length > 0) setMessages(data.map((d) => ({ role: d.role, text: d.text })));
  };

  const save = async (msg) => {
    if (!supabase) return;
    await supabase.from('chat_messages').insert({ role: msg.role, text: msg.text });
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const userMsg = { role: 'user', text };
    const history = messages.filter((m) => m !== WELCOME).map((m) => ({ role: m.role, text: m.text }));
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setLoading(true);
    save(userMsg);
    if (!loggedOnce.current) { loggedOnce.current = true; logSession({ type: 'chat', level: getStoredLevel() }); }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history, level: getStoredLevel() }),
      });
      const data = await res.json();
      if (!res.ok) {
        // Log the real technical reason for developer debugging, but never
        // show raw API errors as if Sara said them — that's confusing and
        // unprofessional for the actual learner using this app.
        if (data.details) console.error('chat failed:', data.details);
        const err = new Error(res.status === 401 ? 'session-expired' : 'warm-fallback');
        throw err;
      }
      const aiMsg = { role: 'assistant', text: data.reply };
      setMessages((p) => [...p, aiMsg]);
      save(aiMsg);
    } catch (err) {
      const text = err.message === 'session-expired'
        ? 'Сессия истекла. Пожалуйста, войдите снова — на главной странице появится кнопка входа.'
        : 'Ой, у меня не получается ответить прямо сейчас. Попробуйте, пожалуйста, ещё раз через минутку!';
      setMessages((p) => [...p, { role: 'assistant', text }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[70vh] card overflow-hidden">

      <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-4 bg-white">
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col animate-rise ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            {m.role === 'assistant' && (
              <div className="flex items-center gap-1.5 mb-1 ml-1">
                <RobotMascot inline size={22} />
                <span className="text-[13px] text-sub font-semibold">Сара</span>
              </div>
            )}
            <div className={`max-w-[85%] rounded-[20px] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line ${m.role === 'user' ? ' bg-ink text-white rounded-br-md' : 'bg-mist text-ink rounded-bl-md'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-start animate-rise">
            <div className="rounded-[20px] rounded-bl-md bg-mist px-4 py-3 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-ink animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-ink animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-ink animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line p-3 bg-white flex items-center gap-2 shrink-0">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Напишите сообщение Саре…" className="input" />
        <button onClick={send} disabled={loading} className="btn btn-primary btn-icon">
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
