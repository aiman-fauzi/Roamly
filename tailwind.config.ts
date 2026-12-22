import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Navy ink used on wayfinding signs: text, primary buttons, headers.
        primary: {
          50: '#eef3fa',
          100: '#d9e4f2',
          500: '#2f5f9e',
          600: '#1f4a82',
          700: '#173a69',
          900: '#0e2547',
        },
        neutral: {
          50: '#f3f6f8',
          100: '#e8edf1',
          200: '#d6dee5',
          300: '#bac6d0',
          400: '#8697a6',
          500: '#5f7181',
          600: '#4a5b6b',
          700: '#36475a',
          800: '#20324a',
          900: '#0e2547',
          950: '#0a1c37',
        },
        // Rail blue: links, times and secondary accents.
        atlas: {
          50: '#eaf4fb',
          100: '#cde5f5',
          500: '#1b8acb',
          600: '#0b6bb0',
          700: '#0a5389',
          800: '#083f69',
          900: '#062f4f',
        },
        // Sign yellow: "you are here" and the one main action on a screen.
        sunrise: {
          50: '#fff9e3',
          100: '#ffefb3',
          400: '#ffd23f',
          500: '#ffc629',
          600: '#8a5a00',
        },
        line: {
          rose: '#c8195a',
          green: '#1b7f46',
          blue: '#0b6bb0',
          orange: '#b85400',
          violet: '#6b45a8',
          teal: '#0a7a80',
        },
        success: { 500: '#1b7f46' },
        error: { 500: '#c62828' },
        warning: { 500: '#f59e0b' },
      },
      fontFamily: {
        sans: ['"Overpass Variable"', 'Overpass', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        body: ['1rem', { lineHeight: '1.5' }],
        heading: ['1.5rem', { lineHeight: '1.3', fontWeight: '600' }],
        display: ['2.25rem', { lineHeight: '1.2', fontWeight: '700' }],
      },
      spacing: {
        'card-pad': '1.25rem',
      },
      borderRadius: {
        card: '0.75rem',
        lg: '0.5rem',
        md: '0.375rem',
        sm: '0.25rem',
      },
      boxShadow: {
        card: 'none',
        'card-hover': '0 2px 10px rgba(14,37,71,0.10)',
        elevated: '0 16px 48px rgba(14,37,71,0.22)',
      },
      transitionDuration: {
        ui: '200ms',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
}

export default config
