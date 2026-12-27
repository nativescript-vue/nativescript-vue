import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'vite-vue',
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    // Its reboot module imports @nativescript/core, which the specs mock.
    server: { deps: { inline: [/@nativescript\/vite\/hmr\/frameworks/] } },
  },
});
