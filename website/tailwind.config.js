/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#e0edff',
          200: '#c7dfff',
          300: '#9ec7ff',
          400: '#6ca3ff',
          500: '#3b78ff',
          600: '#1d54f7',
          700: '#153ee3',
          800: '#1733b8',
          900: '#182e91',
          950: '#0f1b58',
        },
        emeraldTrust: {
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        vfinfit: {
          blue: '#1D24AB',
          lightBlue: '#A1A6FF',
          lightYellow: '#FFFFB9',
          yellow: '#FFFF00',
        },
        darkBg: '#090d16',
        darkCard: '#111827',
        darkBorder: 'rgba(255, 255, 255, 0.08)',
      },
      fontFamily: {
        bai: ['"Bai Jamjuree"', 'sans-serif'],
        sans: ['"Bai Jamjuree"', 'Helvetica', '"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        helvetica: ['Helvetica', 'Arial', 'sans-serif'],
        heading: ['"Bai Jamjuree"', 'sans-serif'],
      },
      boxShadow: {
        'glow-blue': '0 0 25px -5px rgba(29, 84, 247, 0.4)',
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.4)',
        'card-hover': '0 20px 30px -10px rgba(0, 0, 0, 0.5)',
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(29, 84, 247, 0.25), rgba(9, 13, 22, 0))',
        'emerald-gradient': 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.05) 100%)',
        'glass-gradient': 'linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)',
      }
    },
  },
  plugins: [],
}
