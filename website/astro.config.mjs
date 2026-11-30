import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://haeuserhofer-demo.vercel.app',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
