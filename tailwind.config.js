import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './content.js',
  ],
  theme: {
    extend: {
      colors: {
        'racing': 'var(--eh-accent)',
        'on-racing': 'var(--eh-on-accent)',
        'racing-bright': 'var(--eh-accent-bright)',
        'racing-deep': 'var(--eh-accent-deep)',
        'external': 'var(--eh-external)',
        'external-bright': 'var(--eh-external-bright)',
        'light-surface': 'var(--eh-light-bg)',
        'light-surface-container': 'var(--eh-light-card)',
        'light-surface-container-high': 'var(--eh-light-card-high)',
        'light-on-surface': 'var(--eh-light-text)',
        'light-on-surface-variant': 'var(--eh-light-text-muted)',
        'light-outline-variant': 'var(--eh-hairline-light)',
        'dark-surface': 'var(--eh-dark-bg)',
        'dark-surface-container': 'var(--eh-dark-card)',
        'dark-surface-container-high': 'var(--eh-dark-card-high)',
        'dark-on-surface': 'var(--eh-dark-text)',
        'dark-on-surface-variant': 'var(--eh-dark-text-muted)',
        'dark-outline-variant': 'var(--eh-hairline-dark)',
      },
      borderRadius: {
        'sm': 'var(--eh-radius-btn, 10px)',
        'DEFAULT': 'var(--eh-radius-inner, 14px)',
        'md': 'var(--eh-radius-outer, 16px)',
        'lg': 'calc(var(--eh-radius-outer, 16px) + 4px)',
        'full': 'var(--eh-radius-pill, 9999px)',
      },
      fontFamily: {
        'title': ['var(--eh-font-sans, "Rubik", "Heebo", sans-serif)'],
        'body': ['var(--eh-font-sans, "Rubik", "Heebo", sans-serif)'],
        'label': ['var(--eh-font-sans, "Rubik", "Heebo", sans-serif)'],
        'tech': ['var(--eh-font-tech, "Play", sans-serif)'],
        'mono': ['var(--eh-font-mono, "JetBrains Mono", ui-monospace, monospace)'],
      },
      fontSize: {
        'page-title': ['26px', { lineHeight: '32px', letterSpacing: '-0.02em', fontWeight: '800' }],
        'headline-md': ['18px', { lineHeight: '24px', letterSpacing: '-0.01em', fontWeight: '700' }],
        'title-sm': ['15px', { lineHeight: '21px', fontWeight: '700' }],
        'body-md': ['14px', { lineHeight: '22px', fontWeight: '500' }],
        'label-md': ['13px', { lineHeight: '18px', fontWeight: '600' }],
        'tech-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.4px', fontWeight: '400' }],
      },
      transitionDuration: {
        'fast': 'var(--eh-dur-fast, 140ms)',
        'state-change': 'var(--eh-dur-hover, 220ms)',
        'pill-glide': 'var(--eh-dur-transition, 320ms)',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'pill-glide': 'var(--eh-ease-premium, cubic-bezier(0.16, 1, 0.3, 1))',
        'premium': 'var(--eh-ease-premium, cubic-bezier(0.16, 1, 0.3, 1))',
      },
    },
  },
  plugins: [forms, containerQueries],
};
