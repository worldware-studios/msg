import { MessageFormat, type MessageFormatOptions } from "messageformat";
import { mf1ToMessage } from "@messageformat/icu-messageformat-1";
import { MsgInterface, MSG_DEFAULT_FORMAT, type MsgAttributes, type MsgFormat, type MsgNote, type NoteTypes } from "../MsgInterface/MsgInterface.js";
import { applyAttributes } from "../../lib/apply-attributes.js";
import { sameFormatOptions } from "../../lib/same-format-options.js";

/**
 * Plain data used to create a {@link MsgMessage}.
 *
 * @typeParam K - The message key. Defaults to `string`; `as const` message
 *   data lets `MsgResource.create()` infer a resource's key union.
 */
export type MsgMessageData<K extends string = string> = {
  /** Unique key that identifies this message within a resource. */
  key: K
  /** The message string, possibly in MessageFormat syntax. */
  value: string
  /** Optional locale and formatting metadata. */
  attributes?: MsgAttributes;
  /** Optional notes for translators and tooling. */
  notes?: MsgNote[]
}

/**
 * A single localizable message with a key, value, attributes, and notes.
 *
 * Supports MessageFormat 1, MessageFormat 2, and unformatted (`NONE`) strings.
 */
export class MsgMessage implements MsgInterface {
  private _key: string;
  private _value: string;
  /** Formatter for calls without options. */
  private _mf?: MessageFormat;
  /** Formatter for the most recent options, with a copy of those options. */
  private _optionsMf?: { options: MessageFormatOptions; mf: MessageFormat };
  private _attributes: MsgAttributes;
  private _notes: MsgNote[] = [];

  /**
   * Creates a message from its parts. Prefer {@link MsgMessage.create}.
   */
  private constructor(key: string, value: string, attributes?: MsgAttributes, notes?: MsgNote[]) {
    this._key = key;
    this._value = value;

    // Always apply library defaults so omitted or empty `dir` becomes `'auto'`.
    this._attributes = applyAttributes(attributes);

    // add any notes
    if (notes) {
      notes.forEach(note => this.setNote(note));
    }

  }

  /**
   * Builds a message from {@link MsgMessageData}.
   */
  static create(data: MsgMessageData) {
    const { key, value, attributes, notes } = data;
    const message = new MsgMessage(key, value, attributes, notes);
    return message;
  }

  /** Unique key that identifies this message within a resource. */
  public get key() {
    return this._key;
  }

  /** The message string, possibly in MessageFormat syntax. */
  public get value() {
    return this._value;
  }

  /** Locale and formatting metadata for this message. */
  public get attributes() {
    return this._attributes;
  }

  /** Notes attached to this message for translators and tooling. */
  public get notes() {
    return this._notes;
  }

  /**
   * Appends a note to this message.
   *
   * @returns This message, for chaining.
   */
  public addNote(type: NoteTypes, content: string) {
    return this.setNote({ type, content });
  }

  /**
   * Appends a full note object to this message.
   *
   * @returns This message, for chaining.
   */
  private setNote(note: MsgNote) {
    this.notes.push(note);
    return this;
  }

  /**
   * The message's resolved format, defaulting to MF2 when not set or inherited.
   */
  private resolveFormat(): MsgFormat {
    return this.attributes.format ?? MSG_DEFAULT_FORMAT;
  }

  /**
   * Returns a MessageFormat formatter for this message's value and `options`.
   *
   * Keeps at most two formatters: one for calls without options, and one for
   * the most recent options, which is reused while their values stay the same.
   */
  private getFormatter(options?: MessageFormatOptions): MessageFormat {
    if (!options || sameFormatOptions(options, {})) {
      return this._mf ??= this.createFormatter();
    }
    if (!this._optionsMf || !sameFormatOptions(this._optionsMf.options, options)) {
      // Copy the options so that changing them in place is noticed next time.
      const copy = { ...options, functions: options.functions && { ...options.functions } };
      this._optionsMf = { options: copy, mf: this.createFormatter(copy) };
    }
    return this._optionsMf.mf;
  }

  /**
   * Builds a formatter for this message's value, according to its format.
   */
  private createFormatter(options?: MessageFormatOptions): MessageFormat {
    return this.resolveFormat() === 'MF1'
      ? mf1ToMessage(this.attributes.lang, this.value, options)
      : new MessageFormat(this.attributes.lang, this.value, options);
  }

  /**
   * Formats the message with the given placeholder data.
   *
   * For `NONE` format messages, returns the raw value unchanged.
   *
   * @param data - Values for the message's placeholders.
   * @param options - MessageFormat options for this call only; later calls
   *   aren't affected. Repeating the same options reuses a formatter, and
   *   changing them builds a new one.
   * @returns The formatted message.
   */
  public format(data: Record<string, any>, options?: MessageFormatOptions) {
    // NONE messages are not formatted; the raw string is returned as-is.
    if (this.resolveFormat() === 'NONE') {
      return this.value;
    }
    return this.getFormatter(options).format(data);
  }

  /**
   * Short alias for {@link MsgMessage.format}; takes the same arguments and
   * returns the same result.
   *
   * ```ts
   * tree.home.cta.label.f({ name: 'Ada' }); // same as .format({ name: 'Ada' })
   * ```
   *
   * @param data - Values for the message's placeholders.
   * @param options - MessageFormat options, as for {@link MsgMessage.format}.
   * @returns The formatted message.
   */
  public f(data: Record<string, any>, options?: MessageFormatOptions): string {
    return this.format(data, options);
  }

  /**
   * Formats the message into structured parts with the given placeholder data.
   *
   * For `NONE` format messages, returns a single text part with the raw value.
   *
   * @param data - Values for the message's placeholders.
   * @param options - MessageFormat options for this call only; later calls
   *   aren't affected. Repeating the same options reuses a formatter, and
   *   changing them builds a new one.
   * @returns The formatted message as a list of parts.
   */
  public formatToParts(data: Record<string, any>, options?: MessageFormatOptions) {
    // NONE messages have no placeholders to resolve; return the raw text part.
    if (this.resolveFormat() === 'NONE') {
      return [{ type: 'text' as const, value: this.value }];
    }
    return this.getFormatter(options).formatToParts(data);
  }

  /**
   * Returns a plain data object for this message.
   *
   * @param stripNotes - When true, notes are omitted from the result.
   */
  public getData(stripNotes: boolean = false) {
    return {
      key: this.key,
      value: this.value,
      attributes: this.attributes,
      notes: !stripNotes && this.notes.length > 0 ? this.notes : undefined
    }
  }

  /**
   * Returns the message value as a string.
   */
  public toString() {
    return this.value;
  }

  /**
   * Short alias for {@link MsgMessage.toString}; returns the raw message value.
   *
   * @returns The message value, unformatted.
   */
  public s(): string {
    return this.toString();
  }

  /**
   * Serializes this message to a formatted JSON string.
   *
   * @param stripNotes - When true, notes are omitted from the serialized data.
   */
  public toJSON(stripNotes: boolean = false) {
    return JSON.stringify(this.getData(stripNotes), null, 2);
  }

}
