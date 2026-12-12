// Flags as inline SVG (flag emoji don't render on Windows), for the map buttons and the language list.

/**
 * `request` is the grey question-mark flag of the "Request a map" button; `en` is English:
 * British and American flag split diagonally (top left to bottom right).
 */
export type Flag = 'en' | 'gb' | 'nl' | 'de' | 'fi' | 'nz' | 'pl' | 'us' | 'rs' | 'eu' | 'request';

let flagId = 0;

/**
 * Serbian state flag: red-blue-white with the lesser coat of arms (crowned red shield with
 * a white double-headed eagle), shifted towards the hoist. Simplified to read at ~21×14 px.
 */
const SERBIA_FLAG = (() => {
  const x = 43; // emblem centre: 1/7 of the flag length towards the hoist
  const gold = '#e7b53c';
  return [
    '<svg class="flag" viewBox="0 0 120 80" aria-hidden="true">',
    '<rect width="120" height="80" fill="#fff"/>',
    '<rect width="120" height="53.33" fill="#0c4076"/>',
    '<rect width="120" height="26.67" fill="#c6363c"/>',
    // Crown.
    `<path d="M${x - 12} 20 L${x - 13.5} 11 L${x - 6} 15.5 L${x} 8 L${x + 6} 15.5 L${x + 13.5} 11 L${x + 12} 20 Z" fill="${gold}"/>`,
    `<circle cx="${x}" cy="6.5" r="2" fill="${gold}"/>`,
    // Shield.
    `<path d="M${x - 14} 22 H${x + 14} V46 Q${x + 14} 60 ${x} 67 Q${x - 14} 60 ${x - 14} 46 Z" fill="#c6363c" stroke="${gold}" stroke-width="2"/>`,
    // Double-headed eagle: two heads, spread wings, body and tail.
    `<circle cx="${x - 4}" cy="28.5" r="2.6" fill="#fff"/><circle cx="${x + 4}" cy="28.5" r="2.6" fill="#fff"/>`,
    `<path d="M${x - 11.5} 31 Q${x - 12.5} 41 ${x - 6} 46 L${x - 3} 42 L${x - 3} 53 L${x} 58 L${x + 3} 53 L${x + 3} 42 L${x + 6} 46 Q${x + 12.5} 41 ${x + 11.5} 31 L${x + 5} 35 L${x + 2.5} 30.5 L${x} 33 L${x - 2.5} 30.5 L${x - 5} 35 Z" fill="#fff"/>`,
    '</svg>',
  ].join('');
})();
/** EU flag: a ring of twelve gold stars on blue. */
const EU_FLAG = (() => {
  const star = (cx: number, cy: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.55 : 1.3;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<polygon points="${star(15 + 6.5 * Math.sin(a), 10 - 6.5 * Math.cos(a))}"/>`;
  }).join('');
  return `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#039"/><g fill="#fc0">${stars}</g></svg>`;
})();
export function flagSvg(flag: Flag): string {
  if (flag === 'rs') return SERBIA_FLAG;
  if (flag === 'eu') return EU_FLAG;
  if (flag === 'request') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect x=".25" y=".25" width="8.5" height="5.5" fill="#eceae2" stroke="#8a8676" stroke-width=".5" stroke-dasharray="1 .6"/><text x="4.5" y="4.6" text-anchor="middle" font-size="4.6" font-weight="700" font-family="sans-serif" fill="#4a4738">?</text></svg>';
  }
  if (flag === 'de') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect width="9" height="6" fill="#ffce00"/><rect width="9" height="4" fill="#dd0000"/><rect width="9" height="2" fill="#000"/></svg>';
  }
  if (flag === 'pl') {
    return '<svg class="flag" viewBox="0 0 8 5" preserveAspectRatio="none" aria-hidden="true"><rect width="8" height="5" fill="#dc143c"/><rect width="8" height="2.5" fill="#fff"/></svg>';
  }
  if (flag === 'fi') {
    // Blue Nordic cross on white, 18:11 stretched to the same 3:2 box as the others.
    return '<svg class="flag" viewBox="0 0 18 11" preserveAspectRatio="none" aria-hidden="true"><rect width="18" height="11" fill="#fff"/><rect x="5" width="3" height="11" fill="#002f6c"/><rect y="4" width="18" height="3" fill="#002f6c"/></svg>';
  }
  if (flag === 'nl') {
    return '<svg class="flag" viewBox="0 0 9 6" aria-hidden="true"><rect width="9" height="6" fill="#21468b"/><rect width="9" height="4" fill="#fff"/><rect width="9" height="2" fill="#ae1c28"/></svg>';
  }
  if (flag === 'us') {
    return `<svg class="flag" viewBox="0 0 19 13" preserveAspectRatio="none" aria-hidden="true">${usFlag()}</svg>`;
  }
  if (flag === 'en') {
    // The US flag below the diagonal (keeps most of its canton), the Union Jack above it.
    const id = `en-clip-${flagId++}`;
    return [
      '<svg class="flag" viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">',
      `<clipPath id="${id}-us"><path d="M0,0L30,20H0Z"/></clipPath><clipPath id="${id}-gb"><path d="M0,0H30V20Z"/></clipPath>`,
      `<g clip-path="url(#${id}-us)"><svg width="30" height="20" viewBox="0 0 19 13" preserveAspectRatio="none">${usFlag()}</svg></g>`,
      `<g clip-path="url(#${id}-gb)"><svg width="30" height="20" viewBox="0 0 60 30" preserveAspectRatio="none">${unionJack()}</svg></g>`,
      '</svg>',
    ].join('');
  }
  if (flag === 'nz') {
    // Blue ensign: the Union Jack in the canton and the Southern Cross (four red stars, white edge).
    const stars = [[45, 24, 1.7], [45, 6.3, 1.5], [40.3, 13.3, 1.4], [50.4, 11.8, 1.3]]
      .map(([x, y, r]) => `<polygon points="${star(x, y, r)}" fill="#c8102e" stroke="#fff" stroke-width=".6"/>`)
      .join('');
    return `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><svg width="30" height="15" viewBox="0 0 60 30" preserveAspectRatio="none">${unionJack()}</svg>${stars}</svg>`;
  }
  // Stretched to the same 3:2 box as the Serbian flag so the two line up.
  return `<svg class="flag" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">${unionJack()}</svg>`;
}

/** Five-pointed star around (cx, cy) with outer radius r, as polygon points. */
const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.4 : r;
    return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

/** The US flag in a 19×13 box: thirteen stripes, the blue canton and the 50 stars as a 5×4 grid of dots (readable at ~21×14 px). */
function usFlag() {
  const stripes = Array.from({ length: 7 }, (_, i) => `<rect y="${i * 2}" width="19" height="1" fill="#b22234"/>`).join('');
  const stars = Array.from({ length: 20 }, (_, i) => `<circle cx="${(0.9 + (i % 5) * 1.45).toFixed(2)}" cy="${(0.9 + Math.floor(i / 5) * 1.75).toFixed(2)}" r=".38" fill="#fff"/>`).join('');
  return `<rect width="19" height="13" fill="#fff"/>${stripes}<rect width="7.6" height="7" fill="#3c3b6e"/>${stars}`;
}

/** The Union Jack in a 60×30 box (the British flag, and the canton of New Zealand's). */
function unionJack() {
  const id = `gb-clip-${flagId++}`;
  return `<clipPath id="${id}"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#${id})" stroke="#c8102e" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/>`;
}
