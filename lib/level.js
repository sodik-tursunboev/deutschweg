'use client';

export const LEVELS = [
  { id: 'A1', label: 'A1', ru: 'Начальный', emoji: '🌱' },
  { id: 'A2', label: 'A2', ru: 'Базовый', emoji: '🌿' },
  { id: 'B1', label: 'B1', ru: 'Средний', emoji: '🌳' },
  { id: 'B2', label: 'B2', ru: 'Выше среднего', emoji: '🏆' },
];

const STORAGE_KEY = 'deutschwegLevel';

export function getStoredLevel() {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'A1';
  } catch {
    return 'A1';
  }
}

export function setStoredLevel(level) {
  try {
    localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // storage unavailable — level just won't persist across visits
  }
}

export function levelLabel(id) {
  return LEVELS.find((l) => l.id === id)?.ru || 'Начальный';
}
