import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { MsgResource, MsgResourceData } from '../classes/MsgResource/MsgResource.js';
import { MsgMessage } from '../classes/MsgMessage/MsgMessage.js';
import { MsgProject, MsgProjectData } from '../classes/MsgProject/MsgProject.js';
import { DEFAULT_ATTRIBUTES, MsgAttributes, MsgNote } from '../classes/MsgInterface/MsgInterface.js';

const testProjectData: MsgProjectData = {
  project: {
    name: 'test',
    version: 1
  },
  locales: {
    sourceLocale: 'en',
    pseudoLocale: 'zxx',
    targetLocales: {
      en: ['en'],
      zh: ['zh'],
      'zh-Hant': ['zh', 'zh-Hant'],
      'zh-HK': ['zh', 'zh-Hant', 'zh-HK']
    }
  },
  loader: async (project: string, title: string, lang: string) => {
    const path = `../../res/l10n/translations/${project}/${lang}/${title}.json`;
    const data: MsgResourceData = await import(path);
    return data;
  }
};

describe('MsgResource tests', () => {

  test('MsgResource: "create" static method with minimal data', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    }, project);

    expect(resource.title).toBe('TestResource');
    expect(resource.attributes.lang).toBe('en');
    expect(resource.attributes.dir).toBe('ltr');
    expect(resource.attributes.dnt).toBe(false);
    expect(resource.notes).toStrictEqual([]);
    expect(resource.size).toBe(0);
  });

  test('MsgResource: "create" static method with messages', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        }
      ]
    }, project);

    expect(resource.title).toBe('TestResource');
    expect(resource.size).toBe(2);
    expect(resource.has('test-1')).toBe(true);
    expect(resource.has('test-2')).toBe(true);
    expect(resource.get('test-1')?.value).toBe('This is test 1');
    expect(resource.get('test-2')?.value).toBe('This is test 2');
    expect(resource.get('test-1')?.attributes.lang).toBe('en');
    expect(resource.get('test-1')?.attributes.dir).toBe('ltr');
    expect(resource.get('test-1')?.attributes.dnt).toBe(false);
  });

  test('MsgResource: "create" inherits unspecified message lang, dir, and dnt from the resource', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'rtl', dnt: true },
      messages: [
        { key: 'omitted', value: 'No attributes' },
        { key: 'dnt-only', value: 'DNT override', attributes: { dnt: false } },
        { key: 'lang-only', value: 'Lang override', attributes: { lang: 'fr' } }
      ]
    }, project);

    const omitted = resource.get('omitted');
    expect(omitted?.attributes.lang).toBe('en');
    expect(omitted?.attributes.dir).toBe('rtl');
    expect(omitted?.attributes.dnt).toBe(true);

    const dntOnly = resource.get('dnt-only');
    expect(dntOnly?.attributes.lang).toBe('en');
    expect(dntOnly?.attributes.dir).toBe('rtl');
    expect(dntOnly?.attributes.dnt).toBe(false);

    const langOnly = resource.get('lang-only');
    expect(langOnly?.attributes.lang).toBe('fr');
    expect(langOnly?.attributes.dir).toBe('rtl');
    expect(langOnly?.attributes.dnt).toBe(true);
  });

  test('MsgResource: "create" static method with notes', () => {
    const project = MsgProject.create(testProjectData);
    const notes: MsgNote[] = [
      { type: 'DESCRIPTION', content: 'Test resource description' },
      { type: 'AUTHORSHIP', content: 'Test author' }
    ];

    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      notes
    }, project);

    expect(resource.notes.length).toBe(2);
    expect(resource.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Test resource description' });
    expect(resource.notes[1]).toStrictEqual({ type: 'AUTHORSHIP', content: 'Test author' });
  });

  test('MsgResource: "create" static method with messages and notes', () => {
    const project = MsgProject.create(testProjectData);
    const notes: MsgNote[] = [
      { type: 'DESCRIPTION', content: 'Test resource' }
    ];

    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      notes,
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          notes: [
            { type: 'DESCRIPTION', content: 'Test message note' }
          ]
        }
      ]
    }, project);

    expect(resource.notes.length).toBe(1);
    expect(resource.size).toBe(1);
    expect(resource.get('test-1')?.notes.length).toBe(1);
  });

  test('MsgResource: "create" static method with empty messages array clears resource', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: []
    }, project);

    expect(resource.size).toBe(0);
  });

  test('MsgResource: "create" static method merges attributes with defaults', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'fr',
        dnt: true
      }
    }, project);

    expect(resource.attributes.lang).toBe('fr');
    expect(resource.attributes.dnt).toBe(true);
    expect(resource.attributes.dir).toBe('auto'); // default value
  });

  test('MsgResource: "create" normalizes empty-string dir to auto', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: ''
      }
    }, project);

    expect(resource.attributes.lang).toBe('en');
    expect(resource.attributes.dir).toBe('auto');
  });

  test('MsgResource: "create" preserves explicit dir', () => {
    const project = MsgProject.create(testProjectData);
    const ltr = MsgResource.create({
      title: 'LtrResource',
      attributes: { lang: 'en', dir: 'ltr' }
    }, project);
    const rtl = MsgResource.create({
      title: 'RtlResource',
      attributes: { lang: 'ar', dir: 'rtl' }
    }, project);

    expect(ltr.attributes.dir).toBe('ltr');
    expect(rtl.attributes.dir).toBe('rtl');
  });

  test('MsgResource: title getter and setter', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'OriginalTitle',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    expect(resource.title).toBe('OriginalTitle');
    
    resource.title = 'NewTitle';
    expect(resource.title).toBe('NewTitle');
  });

  test('MsgResource: getProject returns the project', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    expect(resource.getProject()).toBe(project);
  });

  test('MsgResource: attributes getter and setter', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    }, project);

    expect(resource.attributes.lang).toBe('en');
    expect(resource.attributes.dir).toBe('ltr');

    const newAttributes: MsgAttributes = {
      lang: 'fr',
      dir: 'rtl',
      dnt: true
    };
    resource.attributes = newAttributes;
    expect(resource.attributes.lang).toBe('fr');
    expect(resource.attributes.dir).toBe('rtl');
    expect(resource.attributes.dnt).toBe(true);

    resource.attributes = { lang: 'de', dir: '' };
    expect(resource.attributes.lang).toBe('de');
    expect(resource.attributes.dir).toBe('auto');
  });

  test('MsgResource: notes getter and setter', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    expect(resource.notes).toStrictEqual([]);

    const newNotes: MsgNote[] = [
      { type: 'DESCRIPTION', content: 'Note 1' },
      { type: 'COMMENT', content: 'Note 2' }
    ];
    resource.notes = newNotes;
    expect(resource.notes.length).toBe(2);
    expect(resource.notes).toStrictEqual(newNotes);
  });

  test('MsgResource: "addNote" public method', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    expect(resource.notes.length).toBe(0);

    const chained = resource
      .addNote('DESCRIPTION', 'First note')
      .addNote('PARAMETERS', 'Second note');
    expect(chained).toBe(resource);
    expect(resource.notes.length).toBe(2);
    expect(resource.notes[0]?.type).toBe('DESCRIPTION');
    expect(resource.notes[0]?.content).toBe('First note');
    expect(resource.notes[1]?.type).toBe('PARAMETERS');
    expect(resource.notes[1]?.content).toBe('Second note');
  });

  test('MsgResource: "add" method with key and value only', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    }, project);

    resource.add('test-key', 'Test Value');
    
    expect(resource.size).toBe(1);
    expect(resource.has('test-key')).toBe(true);
    const message = resource.get('test-key');
    expect(message?.value).toBe('Test Value');
    expect(message?.attributes.lang).toBe('en'); // inherited from resource
    expect(message?.attributes.dir).toBe('ltr'); // inherited from resource
  });

  test('MsgResource: "add" method with attributes override', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      }
    }, project);

    resource.add('test-key', 'Test Value', {
      lang: 'fr',
      dnt: true
    });
    
    const message = resource.get('test-key');
    expect(message?.attributes.lang).toBe('fr'); // overridden
    expect(message?.attributes.dir).toBe('ltr'); // inherited from resource
    expect(message?.attributes.dnt).toBe(true); // overridden
  });

  test('MsgResource: "add" method normalizes empty-string dir override to auto', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    }, project);

    resource.add('test-key', 'Test Value', { dir: '' });

    expect(resource.get('test-key')?.attributes.dir).toBe('auto');
    expect(resource.get('test-key')?.attributes.lang).toBe('en');
  });

  test('MsgResource: "add" method with notes', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    const notes: MsgNote[] = [
      { type: 'DESCRIPTION', content: 'Test note' }
    ];

    resource.add('test-key', 'Test Value', undefined, notes);
    
    const message = resource.get('test-key');
    expect(message?.notes.length).toBe(1);
    expect(message?.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Test note' });
  });

  test('MsgResource: "add" method returns resource for chaining', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    const result = resource.add('key1', 'value1').add('key2', 'value2');
    
    expect(result).toBe(resource);
    expect(resource.size).toBe(2);
  });

  test('MsgResource: "add" method overwrites existing key', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    resource.add('test-key', 'Original Value');
    expect(resource.get('test-key')?.value).toBe('Original Value');

    resource.add('test-key', 'Updated Value');
    expect(resource.size).toBe(1); // still only one entry
    expect(resource.get('test-key')?.value).toBe('Updated Value');
  });

  test('MsgResource: "translate" method with matching title', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      notes: [
        { type: 'DESCRIPTION', content: 'Original note' }
      ],
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          notes: [
            { type: 'DESCRIPTION', content: 'Message note' }
          ]
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        }
      ]
    }, project);

    const translated = original.translate({
      title: 'TestResource',
      attributes: {
        lang: 'zh',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: '这是测试 1'
        },
        {
          key: 'test-2',
          value: '这是测试 2'
        }
      ]
    });

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zh');
    expect(translated.size).toBe(2);
    expect(translated.get('test-1')?.value).toBe('这是测试 1');
    expect(translated.get('test-2')?.value).toBe('这是测试 2');
    
    // Notes should be transferred from original
    expect(translated.notes.length).toBe(1);
    expect(translated.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Original note' });
    
    // Message notes should be transferred
    expect(translated.get('test-1')?.notes.length).toBe(1);
    expect(translated.get('test-1')?.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Message note' });
  });

  test('MsgResource: "translate" method throws error on title mismatch', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    expect(() => {
      original.translate({
        title: 'DifferentResource',
        attributes: DEFAULT_ATTRIBUTES,
        messages: []
      });
    }).toThrow(TypeError);
    expect(() => {
      original.translate({
        title: 'DifferentResource',
        attributes: DEFAULT_ATTRIBUTES,
        messages: []
      });
    }).toThrow('Title of resource and translations do not match.');
  });

  test('MsgResource: "translate" method uses original messages as defaults', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      messages: [
        {
          key: 'test-1',
          value: 'Original value 1'
        },
        {
          key: 'test-2',
          value: 'Original value 2'
        },
        {
          key: 'test-3',
          value: 'Original value 3'
        }
      ]
    }, project);

    // Translate only provides test-1, test-2 should use original, test-3 should use original
    const translated = original.translate({
      title: 'TestResource',
      attributes: {
        lang: 'zh',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'Translated value 1'
        }
      ]
    });

    expect(translated.size).toBe(3);
    expect(translated.get('test-1')?.value).toBe('Translated value 1');
    expect(translated.get('test-2')?.value).toBe('Original value 2');
    expect(translated.get('test-3')?.value).toBe('Original value 3');
  });

  test('MsgResource: "translate" method with undefined messages uses all originals', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      messages: [
        { key: 'test-1', value: 'Original 1' },
        { key: 'test-2', value: 'Original 2' }
      ]
    }, project);

    const translated = original.translate({
      title: 'TestResource',
      attributes: { lang: 'zh', dir: 'ltr' }
    });

    expect(translated.size).toBe(2);
    expect(translated.get('test-1')?.value).toBe('Original 1');
    expect(translated.get('test-2')?.value).toBe('Original 2');
    expect(translated.attributes.lang).toBe('zh');
  });

  test('MsgResource: "translate" method with messages that have per-message attributes', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'test-1', value: 'Original' }
      ]
    }, project);

    const translated = original.translate({
      title: 'TestResource',
      attributes: { lang: 'zh', dir: 'ltr' },
      messages: [
        {
          key: 'test-1',
          value: 'Translated',
          attributes: { lang: 'zh', dir: 'rtl', dnt: true }
        }
      ]
    });

    const msg = translated.get('test-1');
    expect(msg?.value).toBe('Translated');
    expect(msg?.attributes.lang).toBe('zh');
    expect(msg?.attributes.dir).toBe('rtl');
    expect(msg?.attributes.dnt).toBe(true);
  });

  test('MsgResource: "translate" inherits unspecified message lang, dir, and dnt from the translated resource', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr', dnt: false },
      messages: [
        { key: 'omitted', value: 'Original omitted' },
        { key: 'dnt-only', value: 'Original dnt' },
        { key: 'lang-only', value: 'Original lang' }
      ]
    }, project);

    const translated = original.translate({
      title: 'TestResource',
      attributes: { lang: 'zh', dir: 'rtl', dnt: true },
      messages: [
        { key: 'omitted', value: '翻译 omitted' },
        { key: 'dnt-only', value: '翻译 dnt', attributes: { dnt: false } },
        { key: 'lang-only', value: '翻译 lang', attributes: { lang: 'fr' } }
      ]
    });

    const omitted = translated.get('omitted');
    expect(omitted?.attributes.lang).toBe('zh');
    expect(omitted?.attributes.dir).toBe('rtl');
    expect(omitted?.attributes.dnt).toBe(true);

    const dntOnly = translated.get('dnt-only');
    expect(dntOnly?.attributes.lang).toBe('zh');
    expect(dntOnly?.attributes.dir).toBe('rtl');
    expect(dntOnly?.attributes.dnt).toBe(false);

    const langOnly = translated.get('lang-only');
    expect(langOnly?.attributes.lang).toBe('fr');
    expect(langOnly?.attributes.dir).toBe('rtl');
    expect(langOnly?.attributes.dnt).toBe(true);
  });

  test('MsgResource: "translate" method transfers notes to new messages', () => {
    const project = MsgProject.create(testProjectData);
    const original = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      messages: [
        {
          key: 'test-1',
          value: 'Original',
          notes: [
            { type: 'DESCRIPTION', content: 'Original note' }
          ]
        }
      ]
    }, project);

    const translated = original.translate({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      messages: [
        {
          key: 'test-1',
          value: 'Translated'
        }
      ]
    });

    const translatedMessage = translated.get('test-1');
    expect(translatedMessage?.value).toBe('Translated');
    expect(translatedMessage?.notes.length).toBe(1);
    expect(translatedMessage?.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Original note' });
  });

  test('MsgResource: "getTranslation" method with single locale', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        }
      ]
    }, project);

    const translated = await resource.getTranslation('zh');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zh');
    expect(translated.size).toBe(2);
    expect(translated.get('test-1')?.value).toBe('这是测试 1');
    expect(translated.get('test-2')?.value).toBe('这是测试 2');
    expect(translated.get('test-1')?.attributes.lang).toBe('zh');
    expect(translated.get('test-1')?.attributes.dir).toBe('ltr');
    expect(translated.get('test-1')?.attributes.dnt).toBe(false);
  });

  test('MsgResource: "getTranslation" inherits unspecified message lang, dir, and dnt from the translated resource', async () => {
    const project = MsgProject.create({
      ...testProjectData,
      loader: async () => ({
        title: 'TestResource',
        attributes: { lang: 'zh', dir: 'rtl', dnt: true },
        messages: [
          { key: 'omitted', value: '翻译 omitted' },
          { key: 'dnt-only', value: '翻译 dnt', attributes: { dnt: false } },
          { key: 'lang-only', value: '翻译 lang', attributes: { lang: 'fr' } }
        ]
      })
    });
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr', dnt: false },
      messages: [
        { key: 'omitted', value: 'Original omitted' },
        { key: 'dnt-only', value: 'Original dnt' },
        { key: 'lang-only', value: 'Original lang' }
      ]
    }, project);

    const translated = await resource.getTranslation('zh');

    const omitted = translated.get('omitted');
    expect(omitted?.attributes.lang).toBe('zh');
    expect(omitted?.attributes.dir).toBe('rtl');
    expect(omitted?.attributes.dnt).toBe(true);

    const dntOnly = translated.get('dnt-only');
    expect(dntOnly?.attributes.lang).toBe('zh');
    expect(dntOnly?.attributes.dir).toBe('rtl');
    expect(dntOnly?.attributes.dnt).toBe(false);

    const langOnly = translated.get('lang-only');
    expect(langOnly?.attributes.lang).toBe('fr');
    expect(langOnly?.attributes.dir).toBe('rtl');
    expect(langOnly?.attributes.dnt).toBe(true);
  });

  test('MsgResource: "getTranslation" method without lang clones the resource', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'test-1', value: 'This is test 1' }
      ]
    }, project);

    const cloned = await resource.getTranslation();

    expect(cloned).not.toBe(resource);
    expect(cloned.title).toBe('TestResource');
    expect(cloned.attributes.lang).toBe('en');
    expect(cloned.get('test-1')?.value).toBe('This is test 1');
  });

  test('MsgResource: "getTranslation" method with language chain', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        },
        {
          key: 'test-3',
          value: 'This is test 3'
        }
      ]
    }, project);

    // zh-Hant chain: ['zh', 'zh-Hant']
    const translated = await resource.getTranslation('zh-Hant');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zh');
    expect(translated.size).toBe(3); // test-3 is translated only in zh-Hant
    expect(translated.get('test-1')?.value).toBe('這是測試 1');
    expect(translated.get('test-2')?.value).toBe('這是測試 2');
    expect(translated.get('test-3')?.value).toBe('這是測試 3');
  });

  test('MsgResource: "getTranslation" method with longer language chain', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        },
        {
          key: 'test-3',
          value: 'This is test 3'
        },
        {
          key: 'test-4',
          value: 'This is test 4'
        }
      ]
    }, project);

    // zh-HK chain: ['zh', 'zh-Hant', 'zh-HK']
    const translated = await resource.getTranslation('zh-HK');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zh');
    expect(translated.size).toBe(4); // test-4 is translated only in zh-HK
    expect(translated.get('test-1')?.value).toBe('這是測試 1');
    expect(translated.get('test-2')?.value).toBe('這是測試 2');
    expect(translated.get('test-3')?.value).toBe('這是測試 3');
    expect(translated.get('test-4')?.value).toBe('這是測試 4');
  });

  test('MsgResource: "getTranslation" method returns pseudolocalized resource when locale matches pseudoLocale', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      notes: [
        { type: 'DESCRIPTION', content: 'Test resource note' }
      ],
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          notes: [
            { type: 'DESCRIPTION', content: 'Test message note' }
          ]
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zxx');
    expect(translated.size).toBe(2);
    expect(translated.get('test-1')?.value).toBe('Ŧħīş īş ŧḗḗşŧ 1');
    expect(translated.get('test-2')?.value).toBe('Ŧħīş īş ŧḗḗşŧ 2');
    expect(translated.notes.length).toBe(1);
    expect(translated.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Test resource note' });
    expect(translated.get('test-1')?.notes.length).toBe(1);
    expect(translated.get('test-1')?.notes[0]).toStrictEqual({ type: 'DESCRIPTION', content: 'Test message note' });
  });

  test('MsgResource: "getTranslation" method with pseudoLocale returns empty resource when source is empty', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    }, project);

    const translated = await resource.getTranslation('zxx');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zxx');
    expect(translated.attributes.dir).toBe('ltr');
    expect(translated.size).toBe(0);
  });

  test('MsgResource: "getTranslation" method with pseudoLocale preserves dir and dnt from source', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'rtl',
        dnt: true
      },
      messages: [
        { key: 'test-1', value: 'Hello' }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');

    expect(translated.attributes.lang).toBe('zxx');
    expect(translated.attributes.dir).toBe('rtl');
    expect(translated.attributes.dnt).toBe(true);
  });

  test('MsgResource: "getTranslation" method with pseudoLocale handles MF2 messages with variables', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'greeting', value: 'Hello, {$name}!' }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');
    const value = translated.get('greeting')?.value;

    expect(value).toContain('{$name}');
    expect(value).not.toBe('Hello, {$name}!');
    expect(value?.startsWith('Ħ') || value?.includes('ŀ')).toBe(true); // pseudolocalized
  });

  test('MsgResource: "getTranslation" method with pseudoLocale handles MF1 plural messages', async () => {
    const project = MsgProject.create({
      ...testProjectData,
      project: { ...testProjectData.project, format: 'MF1' }
    });
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'files', value: '{count, plural, one {# file} other {# files}}' }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');
    const value = translated.get('files')?.value;

    expect(value).toBeDefined();
    expect(value).toContain('{count, plural,');
    expect(value).toContain('#');
    expect(value).not.toBe('{count, plural, one {# file} other {# files}}');
    expect(value!.includes('file')).toBe(false);
    // Still formats as MF1 after pseudo-localization
    expect(translated.get('files')?.format({ count: 1 })).toMatch(/1/);
    expect(translated.get('files')?.format({ count: 2 })).toMatch(/2/);
  });

  test('MsgResource: "getTranslation" method with pseudoLocale handles NONE messages', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'plain', value: 'Hello world', attributes: { format: 'NONE' } }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');
    const value = translated.get('plain')?.value;

    expect(value).toBeDefined();
    expect(value).not.toBe('Hello world');
    expect(value?.startsWith('Ħ') || value?.includes('ŀ')).toBe(true);
    expect(translated.get('plain')?.attributes.format).toBe('NONE');
  });

  test('MsgResource: "getTranslation" method with pseudoLocale handles mixed formats', async () => {
    const project = MsgProject.create({
      ...testProjectData,
      project: { ...testProjectData.project, format: 'MF1' }
    });
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [
        { key: 'files', value: '{count, plural, one {# file} other {# files}}' },
        { key: 'hi', value: 'Hello, {$name}!', attributes: { format: 'MF2' } },
        { key: 'plain', value: 'Just text', attributes: { format: 'NONE' } }
      ]
    }, project);

    const translated = await resource.getTranslation('zxx');

    const files = translated.get('files')?.value;
    expect(files).toContain('{count, plural,');
    expect(files).not.toBe('{count, plural, one {# file} other {# files}}');

    const hi = translated.get('hi')?.value;
    expect(hi).toContain('{$name}');
    expect(hi).not.toBe('Hello, {$name}!');

    const plain = translated.get('plain')?.value;
    expect(plain).not.toBe('Just text');
  });

  test('MsgResource: "getTranslation" method throws error for unsupported locale', async () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    await expect(resource.getTranslation('fr')).rejects.toThrow('Unsupported locale for resource.');
  });

  test('MsgResource: "getTranslation" method throws error for empty language chain', async () => {
    const projectDataWithEmptyChain: MsgProjectData = {
      project: {
        name: 'test',
        version: 1
      },
      locales: {
        sourceLocale: 'en',
        pseudoLocale: 'zxx',
        targetLocales: {
          en: [],
          zh: ['zh']
        }
      },
      loader: async (project: string, title: string, lang: string) => {
        const path = `../../../res/l10n/translations/${project}/${lang}/${title}.json`;
        const data: MsgResourceData = await import(path);
        return data;
      }
    };

    const project = MsgProject.create(projectDataWithEmptyChain);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES
    }, project);

    await expect(resource.getTranslation('en')).rejects.toThrow('Empty language chain for locale: en');
  });

  test('MsgResource: "getTranslation" method returns source when all chain entries are missing from targetLocales', async () => {
    const projectDataAllMissing: MsgProjectData = {
      project: { name: 'test', version: 1 },
      locales: {
        sourceLocale: 'en',
        pseudoLocale: 'zxx',
        targetLocales: {
          en: ['en'],
          'no-translations': ['missing1', 'missing2'] // neither exists in targetLocales
        }
      },
      loader: async () => {
        throw new Error('Loader should not be called');
      }
    };

    const project = MsgProject.create(projectDataAllMissing);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: { lang: 'en', dir: 'ltr' },
      messages: [{ key: 'test-1', value: 'Original' }]
    }, project);

    const translated = await resource.getTranslation('no-translations');

    expect(translated).toBe(resource);
    expect(translated.get('test-1')?.value).toBe('Original');
  });

  test('MsgResource: "getTranslation" method skips missing targetLocales entries in chain', async () => {
    const projectDataWithMissingEntry: MsgProjectData = {
      project: {
        name: 'test',
        version: 1
      },
      locales: {
        sourceLocale: 'en',
        pseudoLocale: 'zxx',
        targetLocales: {
          en: ['en'],
          zh: ['zh'],
          'zh-Hant': ['zh', 'zh-Hant'],
          'zh-HK': ['zh', 'missing-lang', 'zh-HK'] // 'missing-lang' doesn't exist in targetLocales
        }
      },
      loader: async (project: string, title: string, lang: string) => {
        const path = `../../res/l10n/translations/${project}/${lang}/${title}.json`;
        const data: MsgResourceData = await import(path);
        return data;
      }
    };

    const project = MsgProject.create(projectDataWithMissingEntry);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        },
        {
          key: 'test-2',
          value: 'This is test 2'
        },
        {
          key: 'test-3',
          value: 'This is test 3'
        },
        {
          key: 'test-4',
          value: 'This is test 4'
        }
      ]
    }, project);

    // zh-HK chain: ['zh', 'missing-lang', 'zh-HK']
    // When processing 'missing-lang', line 143 condition evaluates to false
    // because project._locales.targetLocales['missing-lang'] is undefined
    // This skips the translation step for 'missing-lang' but continues with 'zh-HK'
    const translated = await resource.getTranslation('zh-HK');

    expect(translated.title).toBe('TestResource');
    expect(translated.attributes.lang).toBe('zh');
    expect(translated.size).toBe(4); // test-4 is translated only in zh-HK
    expect(translated.get('test-1')?.value).toBe('這是測試 1');
    expect(translated.get('test-4')?.value).toBe('這是測試 4');
  });

  test('MsgResource: "getData" method returns correct structure', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      },
      notes: [
        { type: 'DESCRIPTION', content: 'Test note' }
      ],
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        }
      ]
    }, project);

    const data = resource.getData();

    expect(data.title).toBe('TestResource');
    expect(data.attributes.lang).toBe('en');
    expect(data.attributes.dir).toBe('ltr');
    expect(data.attributes.dnt).toBe(false);
    expect(data.notes).toStrictEqual([{ type: 'DESCRIPTION', content: 'Test note' }]);
    expect(data.messages).toBeDefined();
    expect(data.messages!.length).toBe(1);
    expect(data.messages![0]?.key).toBe('test-1');
    expect(data.messages![0]?.value).toBe('This is test 1');
    // When message attributes match resource attributes, they are omitted
    expect(data.messages![0]?.attributes).toBeUndefined();
  });

  test('MsgResource: "getData" method with stripNotes: true', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      notes: [
        { type: 'DESCRIPTION', content: 'Test note' }
      ],
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          notes: [
            { type: 'DESCRIPTION', content: 'Message note' }
          ]
        }
      ]
    }, project);

    const data = resource.getData(true);

    expect(data.notes).toBeUndefined();
    expect(data.messages).toBeDefined();
    expect(data.messages![0]?.notes).toBeUndefined();
  });

  test('MsgResource: "getData" method with stripNotes: true and message attributes differing from resource', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          attributes: {
            lang: 'fr',
            dnt: true
          },
          notes: [
            { type: 'DESCRIPTION', content: 'Message note' }
          ]
        }
      ]
    }, project);

    const data = resource.getData(true);

    expect(data.messages).toBeDefined();
    expect(data.messages!.length).toBe(1);
    expect(data.messages![0]?.attributes?.lang).toBe('fr');
    expect(data.messages![0]?.attributes?.dnt).toBe(true);
    expect(data.messages![0]?.notes).toBeUndefined();
  });

  test('MsgResource: "getData" method with empty notes', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        }
      ]
    }, project);

    const data = resource.getData();

    expect(data.notes).toBeUndefined();
  });

  test('MsgResource: "toJSON" method', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        }
      ]
    }, project);

    const json = resource.toJSON();
    const parsed = JSON.parse(json);

    expect(parsed.title).toBe('TestResource');
    expect(parsed.attributes.lang).toBe('en');
    expect(parsed.messages.length).toBe(1);
  });

  test('MsgResource: "toJSON" method with stripNotes: true', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: DEFAULT_ATTRIBUTES,
      notes: [
        { type: 'DESCRIPTION', content: 'Test note' }
      ],
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1'
        }
      ]
    }, project);

    const json = resource.toJSON(true);
    const parsed = JSON.parse(json);

    expect(parsed.notes).toBeUndefined();
  });

  test('MsgResource: attributes merge correctly in add method', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      }
    }, project);

    // Add message with partial attributes
    resource.add('test-key', 'Test Value', {
      lang: 'fr',
      dnt: true
    });

    const message = resource.get('test-key');
    expect(message?.attributes.lang).toBe('fr'); // overridden
    expect(message?.attributes.dir).toBe('ltr'); // inherited
    expect(message?.attributes.dnt).toBe(true); // overridden
  });

  test('MsgResource: "getData" includes attributes when message attributes differ from resource', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          attributes: {
            lang: 'fr',
            dnt: true
          }
        }
      ]
    }, project);

    const data = resource.getData();

    expect(data.messages).toBeDefined();
    expect(data.messages!.length).toBe(1);
    expect(data.messages![0]?.key).toBe('test-1');
    expect(data.messages![0]?.value).toBe('This is test 1');
    expect(data.messages![0]?.attributes).toBeDefined();
    expect(data.messages![0]?.attributes!.lang).toBe('fr');
    expect(data.messages![0]?.attributes!.dnt).toBe(true);
  });

  test('MsgResource: create with messages that have attributes', () => {
    const project = MsgProject.create(testProjectData);
    const resource = MsgResource.create({
      title: 'TestResource',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      },
      messages: [
        {
          key: 'test-1',
          value: 'This is test 1',
          attributes: {
            lang: 'fr',
            dnt: true
          }
        }
      ]
    }, project);

    const message = resource.get('test-1');
    expect(message?.attributes.lang).toBe('fr'); // message-specific attribute
    expect(message?.attributes.dir).toBe('ltr'); // inherited from resource
    expect(message?.attributes.dnt).toBe(true); // message-specific attribute
  });

});

describe('MsgResource: getTranslator', () => {

  const translations: Record<string, MsgResourceData> = {
    zh: {
      title: 'Translator',
      attributes: { lang: 'zh' },
      messages: [
        { key: 'greeting', value: '你好，{$name}！' },
        { key: 'mf1', value: '你好，{name}！' },
        { key: 'raw', value: '原样 {name}' }
      ]
    }
  };

  function setup() {
    const loader = vi.fn(async (_project: string, _title: string, lang: string) => {
      const data = translations[lang];
      if (!data) {
        throw new Error(`No translation file for ${lang}`);
      }
      return data;
    });
    const project = MsgProject.create({
      project: { name: 'test', version: 1 },
      locales: {
        sourceLocale: 'en',
        pseudoLocale: 'en-XA',
        targetLocales: { en: ['en'], zh: ['zh'], de: ['de'], empty: [] }
      },
      loader
    });
    const resource = MsgResource.create({
      title: 'Translator',
      attributes: { lang: 'en' },
      messages: [
        { key: 'greeting', value: 'Hello, {$name}!' },
        { key: 'mf1', value: 'Hello, {name}!', attributes: { format: 'MF1' } },
        { key: 'raw', value: 'Raw {name}', attributes: { format: 'NONE' } },
        { key: 'untranslated', value: 'Source only' }
      ]
    }, project);
    return { loader, resource };
  }

  // Silences the expected warnings and lets every test assert on them.
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('calls getTranslation() with the locale and does not warn on success', async () => {
    const { resource } = setup();
    const getTranslation = vi.spyOn(resource, 'getTranslation');

    await resource.getTranslator('zh');

    expect(getTranslation).toHaveBeenCalledTimes(1);
    expect(getTranslation).toHaveBeenCalledWith('zh');
    expect(warn).not.toHaveBeenCalled();
  });

  test.each(['greeting', 'mf1', 'raw'])('formats the translated "%s" message when data is given', async key => {
    const { resource } = setup();
    const translated = await resource.getTranslation('zh');
    const t = await resource.getTranslator('zh');

    const result = t(key, { name: 'Ada' });

    expect(result).toBe(translated.get(key)?.format({ name: 'Ada' }));
    expect(result).not.toBe(resource.get(key)?.format({ name: 'Ada' }));
  });

  test.each(['greeting', 'mf1', 'raw'])('passes options to format() for the "%s" message', async key => {
    const { resource } = setup();
    const options = { bidiIsolation: 'none' } as const;
    const translated = await resource.getTranslation('zh');
    const t = await resource.getTranslator('zh');
    const format = vi.spyOn(MsgMessage.prototype, 'format');

    const result = t(key, { name: 'Ada' }, options);

    expect(format).toHaveBeenCalledTimes(1);
    expect(format).toHaveBeenCalledWith({ name: 'Ada' }, options);
    expect(result).toBe(translated.get(key)?.format({ name: 'Ada' }, options));
  });

  test('options change the formatted output', async () => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t('greeting', { name: 'Ada' }, { bidiIsolation: 'none' })).toBe('你好，Ada！');
  });

  test.each(['greeting', 'mf1'])('applies the options of each call to the "%s" message', async key => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t(key, { name: 'Ada' })).toBe('你好，\u2068Ada\u2069！');
    expect(t(key, { name: 'Ada' }, { bidiIsolation: 'none' })).toBe('你好，Ada！');
    expect(t(key, { name: 'Ada' })).toBe('你好，\u2068Ada\u2069！');
  });

  test('ignores options when data is omitted', async () => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t('greeting', undefined, { bidiIsolation: 'none' })).toBe('你好，{$name}！');
  });

  test('returns the plain translated value when data is omitted', async () => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t('greeting')).toBe('你好，{$name}！');
    expect(t('mf1')).toBe('你好，{name}！');
  });

  test('treats an empty data object as data and formats the message', async () => {
    const { resource } = setup();
    const message = resource.add('escaped', 'Braces: \\{ok\\}').get('escaped');
    const t = await resource.getTranslator('zh');

    expect(t('escaped', {})).toBe('Braces: {ok}');
    expect(t('escaped')).toBe(message?.value);
  });

  test('uses the source message when the translation does not include the key', async () => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t('untranslated')).toBe('Source only');
  });

  test('returns the key when it is not in the resource, without warning', async () => {
    const { resource } = setup();
    const t = await resource.getTranslator('zh');

    expect(t('no.such.key')).toBe('no.such.key');
    expect(t('no.such.key', { name: 'Ada' })).toBe('no.such.key');
    expect(warn).not.toHaveBeenCalled();
  });

  test('loads the translation once, however often the translate function is called', async () => {
    const { loader, resource } = setup();
    const t = await resource.getTranslator('zh');

    t('greeting', { name: 'Ada' });
    t('greeting', { name: 'Grace' });
    t('raw');

    expect(loader).toHaveBeenCalledTimes(1);
  });

  test('pseudo-localizes for the pseudo-locale', async () => {
    const { loader, resource } = setup();
    const t = await resource.getTranslator('en-XA');

    const result = t('greeting', { name: 'Ada' });

    expect(result).toContain('Ada');
    expect(result).not.toBe(resource.get('greeting')?.format({ name: 'Ada' }));
    expect(loader).not.toHaveBeenCalled();
  });

  test.each([
    ['the locale is unsupported', 'fr', 'Unsupported locale'],
    ['the language chain is empty', 'empty', 'Empty language chain'],
    ['the loader fails', 'de', 'No translation file']
  ])('warns once and uses the source messages when %s', async (_reason, locale, errorText) => {
    const { resource } = setup();

    const t = await resource.getTranslator(locale);

    expect(t('greeting', { name: 'Ada' })).toBe(resource.get('greeting')?.format({ name: 'Ada' }));
    expect(t('untranslated')).toBe('Source only');
    expect(t('no.such.key')).toBe('no.such.key');

    expect(warn).toHaveBeenCalledTimes(1);
    const [message, error] = warn.mock.calls[0] ?? [];
    expect(message).toContain('Translator');
    expect(message).toContain(`"${locale}"`);
    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toContain(errorText);
  });

});
