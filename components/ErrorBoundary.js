'use client';

import { Component } from 'react';
import { RefreshCw, Sparkles } from '@/components/ui/icons';

// Without this, any uncaught error unmounts the whole React tree and leaves
// a blank white screen with no explanation.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('App crashed:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center px-4">
          <div className="w-full max-w-sm card p-6 text-center space-y-4">
            <h1 className="h-display text-[18px] text-ink">Что-то пошло не так</h1>
            <p className="text-[15px] text-sub">Обновите страницу — ваш прогресс сохранён.</p>
            {this.state.error?.message && (
              <p className="text-[13px] text-sub font-mono break-all bg-white rounded-xl px-3 py-2">{this.state.error.message}</p>
            )}
            <button onClick={() => window.location.reload()} className="btn btn-primary inline-flex">
              <RefreshCw className="w-4 h-4" /> Обновить
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
