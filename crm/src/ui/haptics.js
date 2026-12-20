// A short buzz on phones that support it (Android). Silent elsewhere.
export function haptic(pattern = 12) {
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}
