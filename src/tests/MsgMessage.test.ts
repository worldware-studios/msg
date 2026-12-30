import { describe, expect, test, vi } from 'vitest';
import { MsgMessage } from '../classes/MsgMessage/MsgMessage.js';
import { DEFAULT_ATTRIBUTES, MsgNote } from '../classes/MsgInterface/MsgInterface.js';


describe('MsgMessage tests', () => {

  test('Create with just key and value', () => {
    const msg1 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value'
    });

    expect(msg1.key).toBe('my-key');
    expect(msg1.value).toBe('My Value');
    expect(msg1.attributes).toStrictEqual(DEFAULT_ATTRIBUTES);
    expect(msg1.attributes.dir).toBe('auto');
    expect(msg1.notes).toStrictEqual([]);
  });

  test('Create with full attributes', () => {
    const msg2 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      attributes: {
        lang: 'ar',
        dir: 'rtl',
        dnt: false
      }
    });

    expect(msg2.key).toBe('my-key');
    expect(msg2.value).toBe('My Value');
    expect(msg2.attributes.lang).toBe('ar');
    expect(msg2.attributes.dir).toBe('rtl');
    expect(msg2.attributes.dnt).toBe(false);
    expect(msg2.notes).toStrictEqual([]);
  });

  test('Create with partial attributes', () => {
    const msg3 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      attributes: {
        lang: 'fr'
      }
    });

    expect(msg3.key).toBe('my-key');
    expect(msg3.value).toBe('My Value');
    expect(msg3.attributes.lang).toBe('fr');
    expect(msg3.attributes.dir).toBe('auto'); // from MsgMessage DEFAULT_ATTRIBUTES
    expect(msg3.attributes.dnt).toBe(false);
    expect(msg3.notes).toStrictEqual([]);

  });

  test('Create with notes', () => {
    const msg4 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      notes: [
        {type: 'DESCRIPTION', content: 'This is a test description'}
      ]
    });

    expect(msg4.key).toBe('my-key');
    expect(msg4.value).toBe('My Value');
    expect(msg4.attributes).toStrictEqual(DEFAULT_ATTRIBUTES);
    expect(msg4.notes).toStrictEqual([{type: 'DESCRIPTION', content: 'This is a test description'}]);
    expect(msg4.notes.length).toBe(1);

  });


  test('Test format', () => {
    const msg4 = MsgMessage.create({
      key: 'parameterized-key',
      value: '.input {$count :number}\n .match $count\n one {{I have one file.}} *{{I have {$count} files.}}',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      },
      notes: [
        {type: 'DESCRIPTION', content: 'This is a test description'}
      ]
    });

    expect(msg4.key).toBe('parameterized-key');
    expect(msg4.value).toBe('.input {$count :number}\n .match $count\n one {{I have one file.}} *{{I have {$count} files.}}');

    expect(msg4.format({count: 1})).toBe('I have one file.')
    expect(msg4.format({count: 5})).toBe('I have 5 files.')


  });

  test('Test formatToParts', () => {
    const msg4 = MsgMessage.create({
      key: 'parameterized-key',
      value: '.input {$count :number}\n .match $count\n one {{I have one file.}} *{{I have {$count} files.}}',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      },
      notes: [
        {type: 'DESCRIPTION', content: 'This is a test description'}
      ]
    });

    expect(msg4.key).toBe('parameterized-key');
    expect(msg4.value).toBe('.input {$count :number}\n .match $count\n one {{I have one file.}} *{{I have {$count} files.}}');
    expect(msg4.formatToParts({count: 1})).toStrictEqual(
      [
        {
          "type": "text",
          "value": "I have one file.",
        }
      ]
    );
    expect(msg4.formatToParts({count: 5})).toStrictEqual(
      [
        {
          "type": "text",
          "value": "I have ",
        },
        {
          "dir": "ltr",
          "locale": "en",
          "parts": [
            {
              "type": "integer",
              "value": "5",
            },
          ],
          "type": "number",
        },
        {
          "type": "text",
          "value": " files.",
        }
      ]
    );
  });

  test('Test attributes', () => {
    const msg5 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value'
    });

    expect(msg5.attributes).toStrictEqual(DEFAULT_ATTRIBUTES);
  });

  test('Create with empty-string dir normalizes to auto', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      attributes: {
        lang: 'en',
        dir: ''
      }
    });

    expect(msg.attributes.lang).toBe('en');
    expect(msg.attributes.dir).toBe('auto');
  });

  test('Create with explicit dir is preserved', () => {
    const ltr = MsgMessage.create({
      key: 'ltr-key',
      value: 'Left',
      attributes: { dir: 'ltr' }
    });
    const rtl = MsgMessage.create({
      key: 'rtl-key',
      value: 'Right',
      attributes: { dir: 'rtl' }
    });
    const auto = MsgMessage.create({
      key: 'auto-key',
      value: 'Auto',
      attributes: { dir: 'auto' }
    });

    expect(ltr.attributes.dir).toBe('ltr');
    expect(rtl.attributes.dir).toBe('rtl');
    expect(auto.attributes.dir).toBe('auto');
  });

  const output = JSON.stringify({
    "key": "my-key",
    "value": "My Value",
    "attributes": DEFAULT_ATTRIBUTES
  }, null, 2);

  test('Test generic functions', () => {
    const msg6 = MsgMessage.create({
      key: 'my-key',
      value: 'My Value'
    });

    expect(msg6.toString()).toBe('My Value')
    expect(msg6.toJSON()).toBe(output)

  });

  test('MsgMessage: "addNote" public method', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value'
    });
    
    expect(msg.notes.length).toBe(0);
    
    const chained = msg
      .addNote('DESCRIPTION', 'First note')
      .addNote('PARAMETERS', 'Second note');
    expect(chained).toBe(msg);
    expect(msg.notes.length).toBe(2);
    expect(msg.notes[0]?.type).toBe('DESCRIPTION');
    expect(msg.notes[0]?.content).toBe('First note');
    expect(msg.notes[1]?.type).toBe('PARAMETERS');
    expect(msg.notes[1]?.content).toBe('Second note');
  });

  test('MsgMessage: "getData" public method', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      attributes: {
        lang: 'en',
        dir: 'ltr',
        dnt: false
      },
      notes: [
        {type: 'DESCRIPTION', content: 'Test note'}
      ]
    });
    
    const data = msg.getData();
    
    expect(data.key).toBe('my-key');
    expect(data.value).toBe('My Value');
    expect(data.attributes.lang).toBe('en');
    expect(data.attributes.dir).toBe('ltr');
    expect(data.attributes.dnt).toBe(false);
    expect(data.notes).toStrictEqual([{type: 'DESCRIPTION', content: 'Test note'}]);
  });

  test('MsgMessage: "getData" with stripNotes: true', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      notes: [
        {type: 'DESCRIPTION', content: 'Test note'}
      ]
    });
    
    const data = msg.getData(true);
    
    expect(data.key).toBe('my-key');
    expect(data.value).toBe('My Value');
    expect(data.notes).toBeUndefined();
  });

  test('MsgMessage: "getData" with empty notes', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value'
    });
    
    const data = msg.getData();
    
    // When notes array is empty, notes should be undefined
    expect(data.notes).toBeUndefined();
  });

  test('MsgMessage: "toJSON" with stripNotes: true', () => {
    const msg = MsgMessage.create({
      key: 'my-key',
      value: 'My Value',
      notes: [
        {type: 'DESCRIPTION', content: 'Test note'}
      ]
    });
    
    const json = msg.toJSON(true);
    const parsed = JSON.parse(json);
    
    expect(parsed.key).toBe('my-key');
    expect(parsed.value).toBe('My Value');
    expect(parsed.notes).toBeUndefined();
  });

  test('MsgMessage: "format" with options parameter', () => {
    const msg = MsgMessage.create({
      key: 'test-key',
      value: 'Hello {$name}',
      attributes: {
        lang: 'en'
      }
    });
    
    // Test format with options - MessageFormat may add bidirectional isolation characters
    const result = msg.format({name: 'World'}, {});
    // The result should contain "Hello" and "World" (may have isolation characters)
    expect(result).toContain('Hello');
    expect(result).toContain('World');
    expect(typeof result).toBe('string');
  });

  test('MsgMessage: "formatToParts" with options parameter', () => {
    const msg = MsgMessage.create({
      key: 'test-key',
      value: 'Hello {$name}',
      attributes: {
        lang: 'en',
        dir: 'ltr'
      }
    });
    
    // Test formatToParts with options
    const parts = msg.formatToParts({name: 'World'}, {});
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.some(part => part.type === 'text' && part.value === 'Hello ')).toBe(true);
  });

  test('MsgMessage: empty value string', () => {
    const msg = MsgMessage.create({
      key: 'empty-key',
      value: ''
    });
    
    expect(msg.value).toBe('');
    expect(msg.toString()).toBe('');
    expect(msg.format({})).toBe('');
  });

  test('MsgMessage: "getData" returns correct structure', () => {
    const msg = MsgMessage.create({
      key: 'test-key',
      value: 'Test Value',
      attributes: {
        lang: 'fr',
        dir: 'ltr',
        dnt: true
      }
    });
    
    const data = msg.getData();
    
    expect(data).toHaveProperty('key');
    expect(data).toHaveProperty('value');
    expect(data).toHaveProperty('attributes');
    expect(data.attributes).toHaveProperty('lang');
    expect(data.attributes).toHaveProperty('dir');
    expect(data.attributes).toHaveProperty('dnt');
  });

  test('MsgMessage: create without notes then add notes (mirrors MsgResource.translate pattern)', () => {
    // This test mirrors the pattern used in MsgResource.translate():
    // Create message with attributes but no notes, then add notes via addNote()
    const msg = MsgMessage.create({
      key: 'translated-key',
      value: 'Translated Value',
      attributes: {
        lang: 'zh',
        dir: 'ltr'
      }
    });
    
    expect(msg.notes.length).toBe(0);
    
    // Simulate transferring notes from original message (as in MsgResource.translate)
    const originalNotes: MsgNote[] = [
      {type: 'DESCRIPTION', content: 'Original description'},
      {type: 'PARAMETERS', content: 'Original parameters'}
    ];
    
    originalNotes.forEach(note => {
      msg.addNote(note.type, note.content);
    });
    
    expect(msg.notes.length).toBe(2);
    expect(msg.notes[0]).toStrictEqual({type: 'DESCRIPTION', content: 'Original description'});
    expect(msg.notes[1]).toStrictEqual({type: 'PARAMETERS', content: 'Original parameters'});
    expect(msg.key).toBe('translated-key');
    expect(msg.value).toBe('Translated Value');
    expect(msg.attributes.lang).toBe('zh');
  });

  test('MsgMessage: create with merged attributes (mirrors MsgResource.add pattern)', () => {
    // This test mirrors the pattern used in MsgResource.add():
    // Attributes are merged (resource attributes + message-specific attributes)
    const defaultAttributes = {
      lang: 'en',
      dir: 'ltr',
      dnt: false
    };
    
    const messageAttributes = {
      dnt: true  // Override dnt, keep lang and dir from defaults
    };
    
    const merged = {...defaultAttributes, ...messageAttributes};
    
    const msg = MsgMessage.create({
      key: 'test-key',
      value: 'Test Value',
      attributes: merged,
      notes: [
        {type: 'DESCRIPTION', content: 'Test note'}
      ]
    });
    
    expect(msg.attributes.lang).toBe('en');
    expect(msg.attributes.dir).toBe('ltr');
    expect(msg.attributes.dnt).toBe(true);  // Overridden value
    expect(msg.notes.length).toBe(1);
  })
});

describe.each(['MF1', 'MF2'] as const)('MsgMessage %s formatting options', format => {
  const make = () => MsgMessage.create({
    key: 'hi',
    value: format === 'MF1' ? 'Hi {name}' : 'Hi {$name}',
    attributes: { lang: 'en', format }
  });
  const data = { name: 'A' };
  const plain = { bidiIsolation: 'none' } as const;
  const isolated = 'Hi \u2068A\u2069';

  test('format uses the current options and restores the defaults', () => {
    const msg = make();
    expect(msg.format(data)).toBe(isolated);
    expect(msg.format(data, plain)).toBe('Hi A');
    expect(msg.format(data, { bidiIsolation: 'default' })).toBe(isolated);
    expect(msg.format(data, plain)).toBe('Hi A');
    expect(msg.format(data)).toBe(isolated);
  });

  test('formatToParts can start with options and switch back and forth', () => {
    const msg = make();
    const types = (options?: typeof plain) => msg.formatToParts(data, options).map(part => part.type);
    expect(types(plain)).toEqual(['text', 'string']);
    expect(types()).toEqual(['text', 'bidiIsolation', 'string', 'bidiIsolation']);
    expect(types(plain)).toEqual(['text', 'string']);
  });

  test('options do not leak between format and formatToParts in either direction', () => {
    const msg = make();
    expect(msg.format(data, plain)).toBe('Hi A');
    expect(msg.formatToParts(data)).toEqual(make().formatToParts(data));

    const other = make();
    expect(other.formatToParts(data, plain)).toEqual(make().formatToParts(data, plain));
    expect(other.format(data)).toBe(isolated);
  });

  test('reuses equivalent options and evicts old entries without evicting the default', () => {
    const msg = make();
    const defaultFormatter = msg['getFormatter']();
    const first = msg['getFormatter']({ dir: 'ltr', bidiIsolation: 'none' });
    expect(first).not.toBe(defaultFormatter);
    expect(msg['getFormatter']({ bidiIsolation: 'none', dir: 'ltr' })).toBe(first);

    for (const dir of ['auto', 'ltr', 'rtl'] as const) {
      for (const localeMatcher of ['lookup', 'best fit'] as const) {
        msg.formatToParts(data, { dir, localeMatcher });
      }
    }
    expect(msg['getFormatter']({ dir: 'ltr', bidiIsolation: 'none' })).not.toBe(first);
    expect(msg['getFormatter']()).toBe(defaultFormatter);
  });
});

test('MsgMessage distinguishes custom functions even when the same options object is updated', () => {
  const msg = MsgMessage.create({ key: 'label', value: '{:label}', attributes: { lang: 'en' } });
  const label = (value: string) => vi.fn().mockReturnValue({ type: 'string', toString: () => value });
  const options = { bidiIsolation: 'none' as const, functions: { label: label('first') } };
  expect(msg.format({}, options)).toBe('first');
  options.functions.label = label('second');
  expect(msg.format({}, options)).toBe('second');
});

test('MsgMessage NONE ignores options for both strings and parts', () => {
  const value = 'Hi {$name}';
  const msg = MsgMessage.create({ key: 'hi', value, attributes: { format: 'NONE' } });
  const options = { bidiIsolation: 'none' } as const;
  expect(msg.format({ name: 'A' }, options)).toBe(value);
  expect(msg.formatToParts({ name: 'A' }, options)).toEqual([{ type: 'text', value }]);
});

describe('MsgMessage aliases', () => {

  const mf2 = () => MsgMessage.create({
    key: 'greeting',
    value: 'Hello, {$name}!',
    attributes: { lang: 'en', format: 'MF2' }
  });

  const mf1 = () => MsgMessage.create({
    key: 'files',
    value: '{count, plural, one {# file} other {# files}}',
    attributes: { lang: 'en', format: 'MF1' }
  });

  const none = () => MsgMessage.create({
    key: 'token',
    value: 'build:{sha}',
    attributes: { lang: 'en', format: 'NONE' }
  });

  test('f() matches format() for MF2 messages', () => {
    const msg = mf2();
    expect(msg.f({ name: 'Ada' })).toBe(msg.format({ name: 'Ada' }));
    expect(msg.f({ name: 'Ada' })).toContain('Ada');
  });

  test('f() matches format() for MF1 messages', () => {
    const msg = mf1();
    expect(msg.f({ count: 1 })).toBe(msg.format({ count: 1 }));
    expect(msg.f({ count: 3 })).toBe('3 files');
  });

  test('f() matches format() for NONE messages', () => {
    const msg = none();
    expect(msg.f({ sha: 'abc' })).toBe(msg.format({ sha: 'abc' }));
    expect(msg.f({ sha: 'abc' })).toBe('build:{sha}');
  });

  test('f() matches format() when options are passed', () => {
    const msg = mf2();
    const options = { bidiIsolation: 'none' } as const;
    expect(msg.f({ name: 'Ada' }, options)).toBe('Hello, Ada!');
    expect(msg.f({ name: 'Ada' })).toBe('Hello, \u2068Ada\u2069!');
    expect(msg.f({ name: 'Ada' }, options)).toBe(msg.format({ name: 'Ada' }, options));
  });

  test('f() delegates to format() with the same arguments', () => {
    const msg = mf2();
    const spy = vi.spyOn(msg, 'format');
    const data = { name: 'Ada' };
    const options = { bidiIsolation: 'none' } as const;

    const result = msg.f(data, options);

    expect(spy).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledWith(data, options);
    expect(result).toBe(spy.mock.results[0]?.value);
  });

  test('s() matches toString()', () => {
    for (const msg of [mf2(), mf1(), none()]) {
      expect(msg.s()).toBe(msg.toString());
      expect(msg.s()).toBe(msg.value);
    }
  });

  test('s() delegates to toString()', () => {
    const msg = mf2();
    const spy = vi.spyOn(msg, 'toString');

    const result = msg.s();

    expect(spy).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledWith();
    expect(result).toBe(spy.mock.results[0]?.value);
  });
});
