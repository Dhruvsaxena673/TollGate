const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]"],
  [/(?<!\w)\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}(?!\w)/g, "[CARD]"],
  [/(?<!\w)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\w)/g, "[AADHAAR]"],
  [/(?<!\w)(?:\+91[ -]?)?[6-9]\d{9}(?!\w)/g, "[PHONE]"],
  [/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[PAN]"],
];

export const maskText = (text: string) =>
  RULES.reduce((acc, [pattern, label]) => acc.replace(pattern, label), text);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;

// walks through objects/arrays; ObjectIds and Dates pass through untouched
export const maskDeep = (value: unknown): unknown => {
  if (typeof value === "string") return maskText(value);
  if (Array.isArray(value)) return value.map(maskDeep);
  if (isPlainObject(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskDeep(v)]));
  }
  return value;
};