/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        'surface-muted': 'var(--color-surface-muted)',
        hairline: 'var(--color-hairline)',
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        'ink-subtle': 'var(--color-ink-subtle)',
        'civic-blue': 'var(--color-civic-blue)',
        'civic-teal': 'var(--color-civic-teal)',
        'civic-amber': 'var(--color-civic-amber)',
        'civic-red': 'var(--color-civic-red)',
      },
      fontFamily: {
        serif: ['"Noto Serif Georgian"', 'Georgia', 'Sylfaen', 'serif'],
        sans: ['"Noto Sans Georgian"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 25, 31, 0.04)',
        popover: '0 8px 24px rgba(20, 25, 31, 0.10), 0 1px 3px rgba(20, 25, 31, 0.06)',
      },
    },
  },
  plugins: [],
};
