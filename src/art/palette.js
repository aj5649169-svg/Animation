'use strict';
// DEBUNKER / ANT WARS palette (brief section ART DIRECTION).
const PAL = {
  petrol: '#0D2930',
  petrolDeep: '#071A1F',
  petrolMid: '#164049',
  petrolLight: '#2A5E66',
  clay: '#BD5933',
  clayDark: '#7E3824',
  clayDeep: '#4E2418',
  clayLight: '#D98155',
  parchment: '#F5DFAC',
  parchmentDim: '#E3C68A',
  parchmentShade: '#C9A76B',
  leaf: '#658461',
  leafDark: '#3D5643',
  leafDeep: '#22362B',
  leafLight: '#92A877',
  gold: '#FFBC53',
  goldPale: '#FFE0A0',
  overlayCyan: '#6FD7D9',
  overlayAmber: '#FFB03B',
  ink: '#2A1B12',
  inkSoft: '#4A3324',
  // ant cuticle
  antDark: '#2E1A12',
  antMid: '#6B3A22',
  antLight: '#A65A35',
  antRim: '#F0A45C',
  white: '#FFF6E4',
};

// Hex -> [r,g,b]
function rgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgba(hex, a) {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function mix(hexA, hexB, t) {
  const a = rgb(hexA), b = rgb(hexB);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function shade(hex, t) { // t<0 darker, t>0 lighter
  return t < 0 ? mix(hex, '#000000', -t) : mix(hex, '#FFF6E4', t);
}

module.exports = { PAL, rgb, rgba, mix, shade };
