/**
 * The colours of docs/design/DESIGN.md, for the places that cannot read CSS variables
 * (Chart.js, SVG attributes). Elsewhere, use var(--k-encre), var(--k-cobalt)…
 */
export const BRAND = {
  encre: '#0E1530',
  cobalt: '#2340A8',
  safran: '#E8A320',
  creme: '#FAF6EF',
  papier: '#E6DDCD',
  brun: '#9A5B12',
  texte2: '#4E5468',
  bordure: '#D3C6B0',
  success: '#2E7D5B',
  error: '#C0392B'
} as const;

/** Series of a chart, in this order. */
export const CHART_SERIES = [BRAND.cobalt, BRAND.safran, BRAND.encre, BRAND.brun, BRAND.texte2] as const;

/**
 * Tone of a status badge (see the [data-tone] rules in styles.scss):
 * waiting → safran, open → cobalt, under way → encre, done well → green,
 * stopped or refused → red, closed → paper.
 */
export type Tone = 'pending' | 'open' | 'active' | 'success' | 'danger' | 'neutral';

const STATUS_TONES: Record<string, Tone> = {
  PENDING: 'pending',
  OPEN: 'open',
  ACTIVE: 'active',
  IN_PROGRESS: 'active',
  ACCEPTED: 'success',
  COMPLETED: 'success',
  CLOSED: 'neutral',
  CANCELLED: 'danger',
  REJECTED: 'danger',
  DECLINED: 'neutral'
};

export function statusTone(status: string | null | undefined): Tone {
  return STATUS_TONES[status ?? ''] ?? 'neutral';
}

const ROLE_TONES: Record<string, Tone> = { FREELANCER: 'open', CLIENT: 'active', ADMIN: 'pending' };

export function roleTone(role: string | null | undefined): Tone {
  return ROLE_TONES[role ?? ''] ?? 'neutral';
}

/** Colour of a status in a chart, matching its badge. */
export const TONE_COLORS: Record<Tone, string> = {
  pending: BRAND.safran,
  open: BRAND.cobalt,
  active: BRAND.encre,
  success: BRAND.success,
  danger: BRAND.error,
  neutral: BRAND.bordure
};
