import { defineConfig } from 'vite';
import { vueConfig } from '@nativescript-community/vite-vue';

export default defineConfig(({ mode }) => vueConfig({ mode }));
