# Getting Started with `@worldware/msg`

This guide walks you from installation to formatting your first messages,
including choosing between MessageFormat 2 (MF2), MessageFormat 1 (MF1), and
unformatted (`NONE`) strings. For the full API, see [`README.md`](./README.md).

## 1. Install

```bash
npm install @worldware/msg
```

The MF1 and MF2 formatters (`messageformat` and
`@messageformat/icu-messageformat-1`) are bundled as dependencies — you do not
need to install them separately.

## 2. Create a project

A project holds shared configuration: locales, a translation loader, and the
default message `format` that resources and messages inherit.

```typescript
import { MsgProject } from '@worldware/msg';

const loader = async (project, title, language) => {
  const path = `../l10n/translations/${project}/${language}/${title}.json`;
  const module = await import(path, { with: { type: 'json' } });
  return module.default;
};

const project = MsgProject.create({
  project: { name: 'my-app', version: 1 }, // format defaults to 'MF2'
  locales: {
    sourceLocale: 'en',
    pseudoLocale: 'en-XA',
    targetLocales: { en: ['en'], es: ['es'] }
  },
  loader
});
```

## 3. Create a resource and add messages

A resource is a keyed collection of messages. It inherits the project's
`format` unless you set your own on the resource or a message.

```typescript
import { MsgResource } from '@worldware/msg';

const resource = MsgResource.create({
  title: 'CommonMessages',
  attributes: { lang: 'en', dir: 'ltr' }, // inherits format: 'MF2'
  messages: [
    { key: 'greeting', value: 'Hello, {$name}!' }
  ]
}, project);

resource.add('itemCount', 'You have {$count} items');
```

## 4. Format messages

```typescript
resource.get('greeting')?.format({ name: 'Alice' }); // "Hello, Alice!"
resource.get('greeting')?.f({ name: 'Alice' });      // same, shorter
```

`f()` is an alias for `format()`, and `s()` is an alias for `toString()`,
which returns the raw message value.

## 5. Type your keys (optional)

Add `as const` to the messages and TypeScript checks every key. A typo
becomes a compile error, and `toTree()` gives a nested view of
dot-separated keys.

```typescript
const home = MsgResource.create({
  title: 'Home',
  attributes: { lang: 'en', dir: 'ltr' },
  messages: [
    { key: 'home.title', value: 'Welcome' },
    { key: 'home.cta.label', value: 'Hi, {$name}' }
  ] as const
}, project);

home.get('home.titel');                       // compile error
home.toTree().home.cta.label.format({ name: 'Ada' });
```

Without `as const`, keys are plain strings, which suits resources you keep
growing with `add()`. A key can't be both a message and a prefix of another
key: `home` and `home.title` can't coexist.

## 6. Choose a format

Set `format` to `'MF1'`, `'MF2'`, or `'NONE'` on a project, resource, or
message. It is a TypeScript union type (there is no enum), and lower levels
inherit from higher levels unless they override it.

Message `lang`, `dir`, and `dnt` also inherit from the resource when omitted
(including in compact translation JSON). An explicit per-message value wins.

```typescript
// MF1 syntax (ICU MessageFormat 1)
resource.add('files', '{count, plural, one {# file} other {# files}}', { format: 'MF1' });
resource.get('files')?.format({ count: 3 }); // "3 files"

// NONE — returned verbatim, no interpolation
resource.add('token', 'build:{sha}', { format: 'NONE' });
resource.get('token')?.format({ sha: 'abc' }); // "build:{sha}"
```

Because the default is `MF2`, existing MF2 code keeps working with no changes.

## 7. Load translations

```typescript
const spanish = await resource.getTranslation('es');
```

Translations preserve each message's `format`, so an MF1 or `NONE` message stays
MF1 or `NONE` after translation unless the translation overrides it. A
translated resource has exactly the source's keys: keys that exist only in a
translation file are ignored.

Call `getTranslation` with the project's `pseudoLocale` (for example `'en-XA'`) to
get a pseudo-localized resource for UI testing. Literal text is transformed while
MF1/MF2 placeholders and syntax are preserved according to each message's
`format`.

To look up and format messages by key, get a translate function instead:

```typescript
const t = await resource.getTranslator('es');

t('greeting', { name: 'Alice' }); // formatted translation
t('greeting');                    // raw message value
```

If the translation can't be loaded, `getTranslator()` logs a warning and uses
the source messages, while `getTranslation()` throws.

## Next steps

- Read [`README.md`](./README.md) for the complete API, serialization rules,
  language fallback chains, and pseudo-localization.
- Generate browsable API docs locally with `npm run docs` (output in `docs/`).
