// Minimal QR Model 2, version 1-L byte-mode encoder (up to 17 ASCII bytes).
// Used only for opaque appointment/share tokens; no health data is embedded.
const SIZE = 21;
const GF_EXP = new Array<number>(512).fill(0);
const GF_LOG = new Array<number>(256).fill(0);
let gf = 1;
for (let i = 0; i < 255; i++) { GF_EXP[i] = gf; GF_LOG[gf] = i; gf <<= 1; if (gf & 0x100) gf ^= 0x11d; }
for (let i = 255; i < GF_EXP.length; i++) GF_EXP[i] = GF_EXP[i - 255];

function multiply(a: number, b: number) { return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]; }
function errorCorrection(data: number[], degree: number) {
  let generator = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(generator.length + 1).fill(0);
    generator.forEach((value, index) => { next[index] ^= value; next[index + 1] ^= multiply(value, GF_EXP[i]); });
    generator = next;
  }
  const work = [...data, ...new Array<number>(degree).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const factor = work[i];
    if (factor) generator.forEach((coefficient, index) => { work[i + index] ^= multiply(coefficient, factor); });
  }
  return work.slice(data.length);
}
function appendBits(bits: number[], value: number, length: number) { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); }
function formatBits() {
  const data = 0b01000; // Error correction L, mask pattern 0.
  let remainder = data << 10;
  for (let i = 14; i >= 10; i--) if ((remainder >>> i) & 1) remainder ^= 0x537 << (i - 10);
  return ((data << 10) | remainder) ^ 0x5412;
}

export function encodeShareQr(payload: string): boolean[][] {
  if (!/^[\x20-\x7E]{1,17}$/.test(payload)) {
    throw new Error("QR payload must contain 1–17 ASCII characters.");
  }
  const bits: number[] = [];
  appendBits(bits, 0b0100, 4); appendBits(bits, payload.length, 8);
  for (const char of payload) appendBits(bits, char.charCodeAt(0), 8);
  for (let i = 0; i < Math.min(4, 152 - bits.length); i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((value, bit) => (value << 1) | bit, 0));
  for (let pad = 0; data.length < 19; pad++) data.push(pad % 2 === 0 ? 0xec : 0x11);
  const codewords = [...data, ...errorCorrection(data, 7)];
  const matrix = Array.from({ length: SIZE }, () => new Array<boolean>(SIZE).fill(false));
  const reserved = Array.from({ length: SIZE }, () => new Array<boolean>(SIZE).fill(false));
  const setFunction = (x: number, y: number, value: boolean) => { if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) { matrix[y][x] = value; reserved[y][x] = true; } };
  const finder = (cx: number, cy: number) => {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const x = cx + dx, y = cy + dy;
      const inside = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
      const distance = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      setFunction(x, y, inside && (distance === 3 || distance <= 1));
    }
  };
  finder(0, 0); finder(SIZE - 7, 0); finder(0, SIZE - 7);
  for (let i = 8; i < SIZE - 8; i++) { if (!reserved[6][i]) setFunction(i, 6, i % 2 === 0); if (!reserved[i][6]) setFunction(6, i, i % 2 === 0); }
  setFunction(8, SIZE - 8, true);
  const format = formatBits();
  const setFormat = (x: number, y: number, bit: number) => setFunction(x, y, ((format >>> bit) & 1) !== 0);
  for (let i = 0; i <= 5; i++) setFormat(8, i, i);
  setFormat(8, 7, 6); setFormat(8, 8, 7); setFormat(7, 8, 8);
  for (let i = 9; i < 15; i++) setFormat(14 - i, 8, i);
  for (let i = 0; i < 8; i++) setFormat(SIZE - 1 - i, 8, i);
  for (let i = 8; i < 15; i++) setFormat(8, SIZE - 15 + i, i);
  let bitIndex = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    const upward = ((right + 1) & 2) === 0;
    for (let step = 0; step < SIZE; step++) {
      const y = upward ? SIZE - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const x = right - offset;
        if (reserved[y][x]) continue;
        const value = bitIndex < codewords.length * 8 && ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
        matrix[y][x] = value !== ((x + y) % 2 === 0);
        bitIndex++;
      }
    }
  }
  return matrix;
}
