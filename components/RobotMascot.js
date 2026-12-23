'use client';

import Sara, { SaraAvatar } from './Sara';
import { useHeroVisible } from '@/lib/saraBus';
import { LINES } from '@/lib/saraLines';

const MOOD = { happy: 'happy', comfort: 'sad', listening: 'listening' };
const MOVE = { happy: 'clap', comfort: 'shrug', listening: 'hear' };

/**
 * Sara outside her room. inline: inside a card, reacting to a result.
 * Otherwise: a small round button in the corner, shown while the big Sara is off screen.
 * mood: 'idle' | 'happy' | 'comfort' | 'listening'
 */
export default function RobotMascot({ mood = 'idle', inline = false, size = 104 }) {
  const heroVisible = useHeroVisible();
  if (inline) {
    if (size < 40) return <SaraAvatar size={size + 10} />;
    return <Sara size={Math.round(size * 1.15)} mood={MOOD[mood]} greet={MOVE[mood]} talk={false} />;
  }
  if (heroVisible) return null;
  return (
    <div className="fixed bottom-4 right-4 z-30 animate-pop">
      <div className="rounded-full bg-pop ring-4 ring-white shadow-lift overflow-visible">
        <Sara size={64} crop="head" label={LINES.name} className="[&>canvas]:rounded-full [&>img]:rounded-full" />
      </div>
    </div>
  );
}
