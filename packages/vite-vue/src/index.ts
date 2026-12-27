import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { mergeConfig, type UserConfig } from 'vite';
import {
  applyDependencyConfigs,
  baseConfig,
  getProjectRootPath,
  getTscTypeCheckPlugins,
  registerFrameworkFlavor,
  type BaseConfigOptions,
  type TypeCheckControlOptions,
} from '@nativescript/vite/framework';

const PACKAGE_NAME = '@nativescript-community/vite-vue';

registerFrameworkFlavor({
  flavor: 'vue',
  server: {
    flavor: 'vue',
    importMapSpecifiers: () => ['nativescript-vue', 'vue'],
    entryBoundary: {
      module: `${PACKAGE_NAME}/runtime`,
      dispose: 'prepareHmrReboot',
      settled: 'whenHmrRebootSettled',
    },
  },
  servedPackages: () => [PACKAGE_NAME],
});

/** The app's own `vue-tsc`, which must match the TypeScript it checks with. */
export function resolveVueTscBin(
  projectRoot: string = getProjectRootPath(),
): string | undefined {
  try {
    const manifest = createRequire(
      path.join(projectRoot, 'package.json'),
    ).resolve('vue-tsc/package.json');
    const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
    const script = path.resolve(
      path.dirname(manifest),
      typeof bin === 'string' ? bin : bin['vue-tsc'],
    );
    return existsSync(script) ? script : undefined;
  } catch {
    return undefined;
  }
}

export interface VueConfigOptions extends TypeCheckControlOptions {
  /** Options every `@nativescript/vite` flavor config takes, such as `offlineFallback`. */
  baseConfig?: BaseConfigOptions;
}

/** Vite config for `nativescript-vue` 3 apps. */
export const vueConfig = (
  { mode }: { mode: string },
  options: VueConfigOptions = {},
): UserConfig => {
  const config = mergeConfig(
    baseConfig({
      ...options.baseConfig,
      mode,
      flavor: 'vue',
      dependencyConfigs: 'last',
    }),
    {
      resolve: {
        dedupe: ['nativescript-vue', 'vue'],
        // Compiled SFCs import from 'vue'; the real package would add runtime-dom and
        // a second runtime-core, whose HMR records never see nativescript-vue's components.
        // @rollup/plugin-alias resolves a bare package to its directory under rolldown
        alias: [{ find: 'vue', replacement: 'nativescript-vue' }],
      },
      plugins: [
        ...getTscTypeCheckPlugins(
          { name: 'vue-tsc', resolveBin: () => resolveVueTscBin() },
          options.typeCheck,
        ),
        vue({
          script: {
            defineModel: true,
            propsDestructure: true,
          },
          template: {
            transformAssetUrls: false,
            compilerOptions: {
              // Only treat real web custom elements (hyphenated) as custom.
              // DO NOT match PascalCase NativeScript tags.
              isCustomElement: (tag) => tag.includes('-'),
            },
          },
        }),
        vueJsx(),
      ],
    },
  );
  return applyDependencyConfigs(config, {
    mode,
    flavor: 'vue',
    dependencyConfigs: options.baseConfig?.dependencyConfigs,
  });
};
