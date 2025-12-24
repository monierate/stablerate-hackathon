import { writable, get } from "svelte/store";

type FormatOptions = {
  locale?: string;
  useGrouping?: boolean;
  decimals?: number;
  currency?: string;
  style?: "decimal" | "currency";
};

export class NumberFormatter {
  private _formatted = writable("");
  private _raw = writable("");
  public inputElement: HTMLInputElement | null = null;

  private options: FormatOptions = {
    locale: "en-US",
    useGrouping: true,
    decimals: 0,
    style: "decimal",
  };

  constructor(initial?: string, opts?: FormatOptions) {
    if (initial) this.handler = initial;
    if (opts) this.setOptions(opts);
  }

  get handler() {
    return get(this._formatted);
  }

  set handler(newVal: string) {
    const raw = newVal.replace(/[^\d.-]/g, "");
    this._raw.set(raw);

    const formatted = this.formatNumber(raw);
    this._formatted.set(formatted);
  }

  get raw() {
    return get(this._raw);
  }

  get formatted() {
    return get(this._formatted);
  }

  private formatNumber(value: string): string {
    let el = this.inputElement;
    let shouldSetToEnd = false;

    if (el instanceof HTMLInputElement) {
      // If the cursor is at the end of the raw value, we want to force it to the end after formatting
      const pos = el.selectionStart ?? 0;
      shouldSetToEnd = pos === el.value.length;
    }

    if (!value) return "";
    const num = parseFloat(value);
    if (isNaN(num)) return "";

    const { locale, useGrouping, decimals, currency, style } = this.options;

    const formatOpts: Intl.NumberFormatOptions = {
      useGrouping,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      style: style || "decimal",
    };

    if (style === "currency" && currency) {
      formatOpts.currency = currency;
    }

    const formatted = new Intl.NumberFormat(locale, formatOpts).format(num);
    // --------------------------------------

    // Restore caret AFTER the DOM updates the input value
    if (el instanceof HTMLInputElement && shouldSetToEnd) {
      setTimeout(() => {
        if (el instanceof HTMLInputElement) {
          const end = el.value.length;
          el.setSelectionRange(end, end);
        }
      });
    }

    return formatted;
  }

  setOptions(newOpts: Partial<FormatOptions>) {
    this.options = { ...this.options, ...newOpts };

    // Reapply formatting
    const raw = get(this._raw);
    const formatted = this.formatNumber(raw);
    this._formatted.set(formatted);
  }

  reset() {
    this._raw.set("");
    this._formatted.set("");
  }

  format(value: string | number): string {
    const str =
      typeof value === "string"
        ? value.replace(/[^\d.-]/g, "")
        : value.toString();
    return this.formatNumber(str);
  }
}
