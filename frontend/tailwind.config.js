/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50:  '#EEF2F8',
          100: '#D5DFF0',
          200: '#A4BDE0',
          300: '#6E94CC',
          400: '#3D6BB5',
          500: '#1E3A5F',
          600: '#162D47',
          700: '#0F1F33',
          800: '#08121F',
          900: '#04080F',
        },
        teal: {
          400: '#22D3EE',
          500: '#0891B2',
          600: '#0E7490',
        },
        success: '#10B981',
        warning: '#F59E0B',
        danger:  '#EF4444',
        info:    '#3B82F6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.10), 0 2px 4px rgba(0,0,0,0.06)',
        sidebar: '2px 0 8px rgba(0,0,0,0.15)',
      },
    },
  },
  plugins: [],
}
