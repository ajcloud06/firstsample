/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class', // dark mode is the default theme; 'class' lets us toggle later if needed
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // These map to CSS custom properties in src/styles/theme.css.
        // Changing a value there updates both Tailwind classes (bg-primary)
        // and raw CSS (var(--color-primary)) at the same time.
        background: 'var(--color-background)',
        card: 'var(--color-card)',
        primary: 'var(--color-primary)',
        'primary-hover': 'var(--color-primary-hover)',
        accent: 'var(--color-accent)',
        'accent-secondary': 'var(--color-accent-secondary)',
        'text-primary': 'var(--color-text-primary)',
        'text-muted': 'var(--color-text-muted)',
        border: 'var(--color-border)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        glow: 'var(--shadow-glow)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
      },
      transitionTimingFunction: {
        smooth: 'var(--ease-smooth)',
      },
    },
  },
  plugins: [],
};