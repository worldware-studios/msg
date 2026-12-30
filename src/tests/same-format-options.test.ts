import { describe, expect, test } from 'vitest';
import type { MessageFormatOptions } from 'messageformat';
import { sameFormatOptions } from '../lib/same-format-options.js';

// Two distinct custom functions. They're only compared, never called.
const first = (): never => { throw new Error('first'); };
const second = (): never => { throw new Error('second'); };

describe('sameFormatOptions', () => {
  const same: [string, MessageFormatOptions, MessageFormatOptions][] = [
    ['empty options', {}, {}],
    ['equal values in different objects', { bidiIsolation: 'none', dir: 'rtl' }, { dir: 'rtl', bidiIsolation: 'none' }],
    ['undefined and missing properties', { dir: undefined, functions: undefined }, {}],
    ['equal functions in different objects', { functions: { first } }, { functions: { first } }],
  ];

  test.each(same)('matches %s', (_, a, b) => {
    expect(sameFormatOptions(a, b)).toBe(true);
    expect(sameFormatOptions(b, a)).toBe(true);
  });

  const different: [string, MessageFormatOptions, MessageFormatOptions][] = [
    ['different bidiIsolation', { bidiIsolation: 'none' }, { bidiIsolation: 'default' }],
    ['different dir', { dir: 'ltr' }, { dir: 'rtl' }],
    ['different localeMatcher', { localeMatcher: 'lookup' }, { localeMatcher: 'best fit' }],
    ['an extra option', { bidiIsolation: 'none' }, { bidiIsolation: 'none', dir: 'rtl' }],
    ['an extra function', { functions: { first } }, { functions: { first, second } }],
    ['different functions with the same name', { functions: { custom: first } }, { functions: { custom: second } }],
    ['the same function with different names', { functions: { a: first } }, { functions: { b: first } }],
  ];

  test.each(different)('tells apart %s', (_, a, b) => {
    expect(sameFormatOptions(a, b)).toBe(false);
    expect(sameFormatOptions(b, a)).toBe(false);
  });
});
