import type { MessageFormatOptions } from 'messageformat';

/**
 * Whether two sets of MessageFormat options would build equivalent formatters.
 *
 * Options are compared by value, and `functions` entry by entry, so options
 * written inline (a new object on every call) still match. A property set to
 * `undefined` counts as missing. This helper is module-internal (not
 * re-exported from the public API).
 */
export function sameFormatOptions(
  a: MessageFormatOptions,
  b: MessageFormatOptions
): boolean {
  throw new Error('Not implemented');
}
