/**
 * Generates predictable human-readable business codes such as CON-2026-0004 or QT-2026-0012.
 */
export function formatBusinessCode(prefix: string, sequenceHint: number, withSuffix = false): string {
  const year = new Date().getFullYear();
  const padded = String(sequenceHint).padStart(4, '0');
  if (!withSuffix) {
    return `${prefix}-${year}-${padded}`;
  }
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}-${year}-${padded}-${suffix}`;
}
