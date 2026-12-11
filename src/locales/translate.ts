import type { LocaleData } from "../core/types.js";

export function translate(locale: LocaleData, value: string): string {
  return locale.messages[value] ?? value;
}
