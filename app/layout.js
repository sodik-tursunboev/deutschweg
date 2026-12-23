import { Unbounded, Manrope } from 'next/font/google';
import './globals.css';
import IconStyle from '@/components/IconStyle';
import ErrorBoundary from '@/components/ErrorBoundary';
import VoiceInit from '@/components/VoiceInit';
 
const display = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['600', '700'], variable: '--font-display' });
const body = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['500', '600', '700', '800'], variable: '--font-body' });
 
export const metadata = {
  title: 'Deutschweg',
  description: 'Персональная платформа для изучения немецкого языка с нуля до B2',
};

export const viewport = { themeColor: '#FFF3F6' };
 
export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${display.variable} ${body.variable}`}>
      <body className="font-body min-h-screen">
        <VoiceInit />
        <ErrorBoundary><IconStyle>{children}</IconStyle></ErrorBoundary>
      </body>
    </html>
  );
}
 
