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
  const { functions: aFunctions, ...aRest } = a;
  const { functions: bFunctions, ...bRest } = b;
  return sameEntries(aRest, bRest) && sameEntries(aFunctions, bFunctions);
}

/** Whether two objects have the same values, ignoring `undefined` ones. */
function sameEntries(
  a: Readonly<Record<string, unknown>> = {},
  b: Readonly<Record<string, unknown>> = {}
): boolean {
  return Object.keys({ ...a, ...b }).every(key => a[key] === b[key]);
}
