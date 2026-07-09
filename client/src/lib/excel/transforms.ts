export const toTrimmedString = (raw: unknown): string =>
  raw == null ? '' : String(raw).trim()
