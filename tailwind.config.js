/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#2A0B1D', 2: '#4A1B37' },
        sub: '#785166',
        line: '#F1D9E1',
        mist: '#FBE8EE',
        paper: '#FFF3F6',
        pop: '#FFE04A',
        brand: { DEFAULT: '#CF1B60', soft: '#FFE1EB' },
        good: { DEFAULT: '#0B7A4B', soft: '#DDF3E6' },
        bad: { DEFAULT: '#B4232A', soft: '#FBE3E1' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(40,10,25,0.04), 0 12px 30px -20px rgba(40,10,25,0.22)',
        lift: '0 2px 4px rgba(40,10,25,0.06), 0 20px 40px -18px rgba(40,10,25,0.36)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        pop: { '0%': { opacity: '0', transform: 'scale(0.96)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        ring: { '0%, 100%': { boxShadow: '0 0 0 0 rgba(40,10,25,0.35)' }, '50%': { boxShadow: '0 0 0 12px rgba(40,10,25,0)' } },
      },
      animation: {
        rise: 'rise 0.4s cubic-bezier(0.2,0.7,0.2,1) both',
        pop: 'pop 0.3s cubic-bezier(0.2,0.7,0.2,1) both',
        pulseMic: 'ring 1.6s infinite',
      },
    },
  },
  plugins: [],
};
