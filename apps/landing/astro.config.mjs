import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://mosque.fayancy.com',
  vite: { plugins: [tailwindcss()] },
});
