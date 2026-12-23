'use client';
import { useEffect } from 'react';
import { warmUpGermanVoice } from '@/lib/speech';

export default function VoiceInit() {
  useEffect(() => { warmUpGermanVoice(); }, []);
  return null;
}
