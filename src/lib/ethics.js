// FR-14 ethics guard: flag paid guaranteed streams/placements and bought engagement. Pure.

export const ETHICS_POLICY_URL = 'https://artists.spotify.com/help/article/third-party-services-that-guarantee-streams';
export const ETHICS_OVERVIEW_URL = 'https://artists.spotify.com/artificial-streaming';

// Each pattern tolerates extra spaces/hyphens and simple plurals. Order = display order.
const PATTERNS = [
  ['guaranteed streams', /\bguaranteed[\s-]+streams?\b/i],
  ['guaranteed placement', /\bguaranteed[\s-]+(playlist[\s-]+)?placements?\b/i],
  ['guaranteed plays', /\bguaranteed[\s-]+plays?\b/i],
  ['guaranteed followers', /\bguaranteed[\s-]+followers?\b/i],
  ['buy streams', /\bbuy(ing)?[\s-]+streams?\b/i],
  ['buy plays', /\bbuy(ing)?[\s-]+plays?\b/i],
  ['buy followers', /\bbuy(ing)?[\s-]+followers?\b/i],
  ['buy playlist placement', /\bbuy(ing)?[\s-]+(playlist[\s-]+)?placements?\b/i],
  ['pay for placement', /\bpay(ing)?[\s-]+for[\s-]+(playlist[\s-]+)?placements?\b/i],
  ['pay for streams', /\bpay(ing)?[\s-]+for[\s-]+streams?\b/i],
  ['paid placement', /\bpaid[\s-]+(playlist[\s-]+)?placements?\b/i],
  ['stream farm', /\bstream(ing)?[\s-]+farms?\b/i],
  ['bot streams', /\bbot[\s-]+streams?\b/i],
];

/** Return the canonical phrases found in `text` (case-insensitive), without duplicates. */
export function findEthicsIssues(text) {
  const t = String(text ?? '');
  if (!t.trim()) return [];
  return PATTERNS.filter(([, re]) => re.test(t)).map(([phrase]) => phrase);
}
