/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        fraunces: ['Fraunces', 'serif'],
        sora: ['Sora', 'sans-serif'],
      },
      colors: {
        pdv: {
          fundo: 'rgb(var(--pdv-fundo) / <alpha-value>)',
          painel: 'rgb(var(--pdv-painel) / <alpha-value>)',
          borda: 'rgb(var(--pdv-borda) / <alpha-value>)',
          borda2: 'rgb(var(--pdv-borda2) / <alpha-value>)',
          acento: 'rgb(var(--pdv-acento) / <alpha-value>)',
          acento2: 'rgb(var(--pdv-acento2) / <alpha-value>)',
          suave: 'rgb(var(--pdv-suave) / <alpha-value>)',
          destaque: 'rgb(var(--pdv-destaque) / <alpha-value>)',
        },
        'purple-deep': '#4C1D95',
        'mint-green': '#6EE7B7',
        'warm-yellow': '#FCD34D',
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
}
