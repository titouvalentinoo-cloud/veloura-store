import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        noir: '#111111',
        studio: '#F5F4F0',
        hairline: '#E5E5E5',
        crimson: '#B91C1C',
      },
    },
  },
  plugins: [],
};

export default config;
