import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MsgProject, MsgResource, type MsgResourceData } from '../index.js';

/** Translation files by language, as a loader would read them. */
const files: Record<string, MsgResourceData> = {
  zh: {
    title: 'Home',
    attributes: { lang: 'zh', dir: 'ltr' },
    messages: [
      { key: 'home.files', value: '{count, plural, other {# 个文件}}' },
      { key: 'home.greeting', value: '你好，{$name}！' },
      { key: 'home.token', value: '构建:{sha}' }
    ]
  },
  'zh-HK': {
    title: 'Home',
    attributes: { lang: 'zh-HK', dir: 'ltr' },
    messages: [{ key: 'home.greeting', value: '哈囉，{$name}！' }]
  },
  broken: {
    title: 'Home',
    attributes: { lang: 'broken', dir: 'ltr' },
    messages: [{ key: 'home.greeting', value: 'Hello, {$name' }]
  }
};

const none = { bidiIsolation: 'none' } as const;

/** An MF1 project whose resource overrides two messages to MF2 and NONE. */
function setup() {
  const loader = vi.fn(async (_project: string, _title: string, lang: string) => {
    const data = files[lang];
    if (!data) {
      throw new Error(`No translation file for ${lang}`);
    }
    return data;
  });
  const project = MsgProject.create({
    project: { name: 'app', version: 1, format: 'MF1' },
    locales: {
      sourceLocale: 'en',
      pseudoLocale: 'en-XA',
      targetLocales: {
        en: ['en'],
        zh: ['zh'],
        'zh-HK': ['zh', 'zh-HK'],
        'zh-TW': ['zh', 'zh-TW'], // has no zh-TW file
        broken: ['broken']
      }
    },
    loader
  });
  const resource = MsgResource.create({
    title: 'Home',
    attributes: { lang: 'en', dir: 'ltr' },
    messages: [
      { key: 'home.files', value: '{count, plural, one {# file} other {# files}}' },
      { key: 'home.greeting', value: 'Hello, {$name}!', attributes: { format: 'MF2' } },
      { key: 'home.token', value: 'build:{sha}', attributes: { format: 'NONE' } },
      { key: 'home.sourceOnly', value: 'Not translated' }
    ] as const
  }, project);
  return { loader, resource };
}

describe('getTranslator integration', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('formats MF1, MF2 and NONE messages of one project', async () => {
    const t = await setup().resource.getTranslator('zh');

    expect(t('home.files', { count: 3 }, none)).toBe('3 个文件');
    expect(t('home.greeting', { name: 'Ada' }, none)).toBe('你好，Ada！');
    expect(t('home.token', { sha: 'abc' }, none)).toBe('构建:{sha}');
    expect(t('home.sourceOnly')).toBe('Not translated');
    expect(warn).not.toHaveBeenCalled();
  });

  test('layers a regional translation over its base language', async () => {
    const { loader, resource } = setup();
    const t = await resource.getTranslator('zh-HK');

    expect(loader.mock.calls.map(([, , lang]) => lang)).toEqual(['zh', 'zh-HK']);
    expect(t('home.greeting', { name: 'Ada' }, none)).toBe('哈囉，Ada！'); // zh-HK
    expect(t('home.files', { count: 3 }, none)).toBe('3 个文件');          // zh
    expect(t('home.sourceOnly')).toBe('Not translated');                   // source
  });

  test('uses only the source messages when one file of a chain fails to load', async () => {
    const { loader, resource } = setup();
    const t = await resource.getTranslator('zh-TW');

    expect(loader.mock.calls.map(([, , lang]) => lang)).toEqual(['zh', 'zh-TW']);
    expect(t('home.greeting', { name: 'Ada' }, none)).toBe('Hello, Ada!');
    expect(t('home.files', { count: 3 }, none)).toBe('3 files');
    expect(warn).toHaveBeenCalledOnce();
  });

  test('translate functions for different locales work side by side', async () => {
    const { resource } = setup();
    const [zh, hk, pseudo] = await Promise.all(
      ['zh', 'zh-HK', 'en-XA'].map(locale => resource.getTranslator(locale))
    );

    expect(zh?.('home.greeting', { name: 'Ada' }, none)).toBe('你好，Ada！');
    expect(hk?.('home.greeting', { name: 'Ada' }, none)).toBe('哈囉，Ada！');
    expect(pseudo?.('home.greeting', { name: 'Ada' }, none)).toContain('Ada');
    expect(pseudo?.('home.greeting', { name: 'Ada' }, none)).not.toContain('Hello');
    expect(resource.get('home.greeting')?.format({ name: 'Ada' }, none)).toBe('Hello, Ada!');
  });

  test('a translation with invalid syntax throws when formatted, as format() does', async () => {
    const { resource } = setup();
    const message = (await resource.getTranslation('broken')).get('home.greeting');
    const t = await resource.getTranslator('broken');

    expect(() => message?.format({ name: 'Ada' })).toThrow();
    expect(() => t('home.greeting', { name: 'Ada' })).toThrow();
    expect(t('home.greeting')).toBe('Hello, {$name'); // not formatted, so not parsed
    expect(t('home.files', { count: 1 }, none)).toBe('1 file');
  });

  test('typed keys are checked, and an unknown key returns itself at runtime', async () => {
    const t = await setup().resource.getTranslator('zh');

    // @ts-expect-error -- not a key of the resource
    expect(t('home.greting', { name: 'Ada' })).toBe('home.greting');
  });
});
