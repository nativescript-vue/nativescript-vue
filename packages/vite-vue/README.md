# @nativescript-community/vite-vue

Vue for [`@nativescript/vite`](https://github.com/NativeScript/NativeScript/tree/main/packages/vite): builds and hot-reloads [`nativescript-vue`](https://nativescript-vue.org) 3 apps.

## Install

```bash
npm i -D vite @nativescript/vite @nativescript-community/vite-vue vue-tsc
npx nativescript-vite init
```

`init` writes `vite.config.mts` and sets `bundler: 'vite'` in `nativescript.config.ts`. By hand:

```ts
// vite.config.mts
import { defineConfig } from 'vite';
import { vueConfig } from '@nativescript-community/vite-vue';

export default defineConfig(({ mode }) => vueConfig({ mode }));
```

It needs `@nativescript/vite` 8.5 or newer. `vue` resolves to `nativescript-vue`, so compiled components and the app share one Vue runtime.

## Options

`vueConfig({ mode }, options?)`:

- `typeCheck`: report type errors, templates included, in `vite build`. It runs the project's own `vue-tsc`. Defaults to `true`; also takes `'error'`, `'warn'` or `'off'`. The `NS_VITE_TYPECHECK` variable and the `--env.typecheck` flag override it.
- `baseConfig`: the options every `@nativescript/vite` flavor takes, such as `offlineFallback` and `dependencyConfigs`. See the `@nativescript/vite` README.

## HMR

With `ns run`, a single-file component updates in place through Vue's own HMR. An edit nothing accepts, such as the app entry, reboots the app inside the running process: the entry is evaluated again and the app starts over at its first screen.

`/runtime` is internal: the dev server loads it, and apps don't import it.

## Migrating from `@nativescript/vite`

`@nativescript/vite` no longer has a `./vue` export. Install this package and change the import in `vite.config`:

```diff
-import { vueConfig } from '@nativescript/vite/vue';
+import { vueConfig } from '@nativescript-community/vite-vue';
```
