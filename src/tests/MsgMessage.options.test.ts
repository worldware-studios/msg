import { beforeEach, describe, expect, test, vi } from 'vitest';
import { MessageFormat, type MessageFormatOptions } from 'messageformat';
import { mf1ToMessage } from '@messageformat/icu-messageformat-1';
import { MsgMessage } from '../classes/MsgMessage/MsgMessage.js';

// Keep the real implementations, but record calls so tests can count how many
// formatters a message builds.
vi.mock('messageformat', { spy: true });
vi.mock('@messageformat/icu-messageformat-1', { spy: true });

const data = { name: 'Ada' };
const isolated = 'Hi \u2068Ada\u2069';
const plain = 'Hi Ada';

const formats = [
  { format: 'MF2', value: 'Hi {$name}', builder: vi.mocked(MessageFormat) },
  { format: 'MF1', value: 'Hi {name}', builder: vi.mocked(mf1ToMessage) },
] as const;

/**
 * A custom function that records its calls. It throws because the type of
 * `options.functions` accepts no function that returns a value; the message
 * then formats with a fallback for that placeholder, and the library logs a
 * warning for each error.
 */
const customFunction = () => vi.fn((): never => { throw new Error('custom'); });

beforeEach(() => {
  vi.clearAllMocks();
});

describe.each(formats)('MsgMessage format options ($format)', ({ format, value, builder }) => {
  const create = () =>
    MsgMessage.create({ key: 'hi', value, attributes: { lang: 'en', format } });

  /** Both methods as functions returning a string, so they share the cases below. */
  const methods = [
    {
      method: 'format',
      run: (msg: MsgMessage, options?: MessageFormatOptions) => msg.format(data, options),
    },
    {
      method: 'formatToParts',
      run: (msg: MsgMessage, options?: MessageFormatOptions) =>
        msg.formatToParts(data, options)
          .map(part => ('value' in part ? String(part.value) : ''))
          .join(''),
    },
  ];

  describe.each(methods)('$method()', ({ run }) => {
    test('applies options after a call without options', () => {
      const msg = create();
      expect(run(msg)).toBe(isolated);
      expect(run(msg, { bidiIsolation: 'none' })).toBe(plain);
    });

    test('uses the defaults after a call with options', () => {
      const msg = create();
      expect(run(msg, { bidiIsolation: 'none' })).toBe(plain);
      expect(run(msg)).toBe(isolated);
    });

    test('applies different options on consecutive calls', () => {
      const msg = create();
      expect(run(msg, { bidiIsolation: 'none' })).toBe(plain);
      expect(run(msg, { bidiIsolation: 'default' })).toBe(isolated);
      expect(run(msg, { bidiIsolation: 'none' })).toBe(plain);
    });

    test('applies options that were changed in place', () => {
      const msg = create();
      const options: MessageFormatOptions = { bidiIsolation: 'none' };
      expect(run(msg, options)).toBe(plain);
      options.bidiIsolation = 'default';
      expect(run(msg, options)).toBe(isolated);
    });

    test('reuses one formatter for calls without options', () => {
      const msg = create();
      run(msg);
      run(msg, { bidiIsolation: 'none' });
      builder.mockClear();

      run(msg);
      run(msg, {});
      run(msg, { bidiIsolation: undefined });

      expect(builder).not.toHaveBeenCalled();
    });

    test('reuses the formatter when the same options are repeated', () => {
      const msg = create();
      const outputs = [1, 2, 3].map(() => run(msg, { bidiIsolation: 'none' }));

      expect(outputs).toEqual([plain, plain, plain]);
      expect(builder).toHaveBeenCalledOnce();
    });

    test('keeps only the formatter for the latest options', () => {
      const msg = create();
      const variants = Array.from({ length: 20 }, () => ({ functions: { custom: customFunction() } }));

      variants.forEach(options => run(msg, options));
      variants.forEach(options => run(msg, options));

      // Every variant was dropped before it came round again.
      expect(builder).toHaveBeenCalledTimes(variants.length * 2);
    });
  });

  test('options passed to one method do not affect the other', () => {
    const [format, formatToParts] = methods.map(({ run }) => run);
    const msg = create();
    expect(format?.(msg, { bidiIsolation: 'none' })).toBe(plain);
    expect(formatToParts?.(msg)).toBe(isolated);
    expect(formatToParts?.(msg, { bidiIsolation: 'none' })).toBe(plain);
    expect(format?.(msg)).toBe(isolated);
  });

  test('f() applies options on every call', () => {
    const msg = create();
    expect(msg.f(data)).toBe(isolated);
    expect(msg.f(data, { bidiIsolation: 'none' })).toBe(plain);
    expect(msg.f(data)).toBe(isolated);
  });
});

describe('MsgMessage format options (other cases)', () => {
  test('applies a different dir on each call', () => {
    const msg = MsgMessage.create({
      key: 'count', value: 'Total: {$count :number}', attributes: { lang: 'en', format: 'MF2' },
    });
    // A left-to-right number needs isolating only in a right-to-left message.
    expect(msg.format({ count: 5 })).toBe('Total: 5');
    expect(msg.format({ count: 5 }, { dir: 'rtl' })).toBe('Total: \u20665\u2069');
    expect(msg.format({ count: 5 }, { dir: 'ltr' })).toBe('Total: 5');
  });

  test('applies different custom functions, including ones replaced in place', () => {
    const msg = MsgMessage.create({
      key: 'hi', value: 'Hi {$name :tag}', attributes: { lang: 'en', format: 'MF2' },
    });
    const [first, second, third] = [customFunction(), customFunction(), customFunction()];
    const calls = () => [first, second, third].map(fn => fn.mock.calls.length);

    const options = { functions: { tag: first } };
    msg.format(data, options);
    expect(calls()).toEqual([1, 0, 0]);
    msg.format(data, { functions: { tag: second } });
    expect(calls()).toEqual([1, 1, 0]);
    msg.format(data, options);
    expect(calls()).toEqual([2, 1, 0]);
    options.functions.tag = third;
    msg.format(data, options);
    expect(calls()).toEqual([2, 1, 1]);
  });

  test('null options from untyped callers mean the defaults', () => {
    const msg = MsgMessage.create({
      key: 'hi', value: 'Hi {$name}', attributes: { lang: 'en', format: 'MF2' },
    });
    // @ts-expect-error -- the types reject null, but JavaScript callers can pass it
    expect(msg.format(data, null)).toBe(isolated);
  });

  test('NONE messages return the raw value whatever the options', () => {
    const msg = MsgMessage.create({
      key: 'raw', value: 'Hi {name}', attributes: { lang: 'en', format: 'NONE' },
    });
    const parts = [{ type: 'text', value: 'Hi {name}' }];
    expect(msg.format(data)).toBe('Hi {name}');
    expect(msg.format(data, { bidiIsolation: 'none' })).toBe('Hi {name}');
    expect(msg.formatToParts(data)).toEqual(parts);
    expect(msg.formatToParts(data, { bidiIsolation: 'none' })).toEqual(parts);
  });
});
