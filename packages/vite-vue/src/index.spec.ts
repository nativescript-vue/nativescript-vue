import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@nativescript/vite/framework', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nativescript/vite/framework')>()),
  // baseConfig resolves @nativescript/core from disk; only the flavor's own layer is under test
  baseConfig: vi.fn(() => ({})),
  applyDependencyConfigs: (config: unknown) => config,
}));

import { baseConfig, getFrameworkFlavor } from '@nativescript/vite/framework';
import { resolveVueTscBin, vueConfig } from './index.js';

describe('vueConfig', () => {
  it('passes its baseConfig option on to baseConfig, applying the dependency configs itself', () => {
    vueConfig(
      { mode: 'development' },
      {
        baseConfig: {
          offlineFallback: 'build',
          dependencyConfigs: { exclude: ['some-plugin'] },
        },
      },
    );
    expect(baseConfig).toHaveBeenCalledWith({
      mode: 'development',
      flavor: 'vue',
      offlineFallback: 'build',
      dependencyConfigs: 'last',
    });
  });

  it('serves this package, so its runtime modules share one state', () => {
    expect(
      getFrameworkFlavor('vue')?.servedPackages?.({
        projectRoot: '/nonexistent',
        platform: 'ios',
        dependencies: [],
      }),
    ).toEqual(['@nativescript-community/vite-vue']);
  });

  it('names device modules the package exports', () => {
    const { exports: exportsMap } = JSON.parse(
      fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    );
    const module = getFrameworkFlavor('vue')?.server?.entryBoundary?.module;
    expect(module).toBe('@nativescript-community/vite-vue/runtime');
    for (const subpath of ['./runtime']) {
      const source = exportsMap[subpath].default
        .replace('./dist/', './src/')
        .replace(/\.js$/, '.ts');
      expect(fs.existsSync(new URL(`../${source}`, import.meta.url))).toBe(
        true,
      );
    }
  });

  it('aliases vue to nativescript-vue through resolve.alias rather than a rollup alias plugin', () => {
    // Under rolldown, @rollup/plugin-alias resolves the bare replacement to
    // the package directory and every SFC's injected `from "vue"` fails.
    const config = vueConfig({ mode: 'production' });
    expect(config.resolve?.alias).toContainEqual({
      find: 'vue',
      replacement: 'nativescript-vue',
    });
    const pluginNames = (config.plugins ?? []).flat().map((p: any) => p?.name);
    expect(pluginNames).not.toContain('alias');
  });

  it('type-checks with vue-tsc unless told not to', () => {
    const names = (typeCheck?: boolean) =>
      (vueConfig({ mode: 'production' }, { typeCheck }).plugins ?? [])
        .flat()
        .map((p: any) => p?.name);
    expect(names()).toContain('ns-vue-tsc-check');
    expect(names(false)).not.toContain('ns-vue-tsc-check');
  });

  it("finds the app's vue-tsc, and reports none when it is not installed", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vite-vue-tsc-'));
    try {
      expect(resolveVueTscBin(root)).toBeUndefined();
      const dir = path.join(root, 'node_modules', 'vue-tsc');
      fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'bin', 'vue-tsc.js'), '');
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        JSON.stringify({
          name: 'vue-tsc',
          bin: { 'vue-tsc': './bin/vue-tsc.js' },
        }),
      );
      expect(resolveVueTscBin(root)).toBe(
        fs.realpathSync(path.join(dir, 'bin', 'vue-tsc.js')),
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
