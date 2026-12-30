import { beforeEach, describe, expect, test, vi } from 'vitest';

describe('lang-utils', () => {
  let langUtils: typeof import('../lib/lang-utils.js');

  // The language is module state, so load a fresh copy for each test.
  beforeEach(async () => {
    vi.resetModules();
    langUtils = await import('../lib/lang-utils.js');
  });

  test('getLang() returns undefined before setLang() is called', () => {
    expect(langUtils.getLang()).toBeUndefined();
  });

  test('getLang() returns the tag passed to setLang()', () => {
    langUtils.setLang('fr-CA');

    expect(langUtils.getLang()).toBe('fr-CA');
  });

  test('setLang() replaces the previous tag', () => {
    langUtils.setLang('fr');
    langUtils.setLang('ja');

    expect(langUtils.getLang()).toBe('ja');
  });

  test('shares the language with importers of the package entry point', async () => {
    const entry = await import('../index.js');

    entry.setLang('de');
    expect(langUtils.getLang()).toBe('de');

    langUtils.setLang('es');
    expect(entry.getLang()).toBe('es');
  });
});
