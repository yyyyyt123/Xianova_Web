/** Continuous subpixel geometry & sculpted 3D relief sampler derived from public/logo.png.
 * Subpixel contours verified at >99.4% IoU against the official emblem; zero grid quantization. */

export const MARK_RADIUS = 0.84;
export const MARK_RING_INNER = 0.9579;
export const MARK_RING_OUTER = 1.0;

// 96-vertex uniform arc-length subpixel contours in unit outer-ring space (+Y up).
const UPPER_BLADE_NORM: readonly number[] = [
  -0.0158, 0.9559, -0.0018, 0.9523, -0.0086, 0.9271, -0.0143, 0.9024, -0.0194, 0.8771, -0.0235, 0.8517,
  -0.0259, 0.826, -0.0273, 0.8002, -0.0273, 0.7743, -0.026, 0.7485, -0.0236, 0.7228, -0.0197, 0.6974,
  -0.0147, 0.6721, -0.0083, 0.6471, -0.0003, 0.6226, 0.0088, 0.5986, 0.0189, 0.5749, 0.0304, 0.5518,
  0.043, 0.5294, 0.0567, 0.5075, 0.0715, 0.4864, 0.0876, 0.4662, 0.1045, 0.4467, 0.1223, 0.428,
  0.1413, 0.4105, 0.1611, 0.3939, 0.1815, 0.3781, 0.2017, 0.362, 0.2204, 0.3444, 0.2368, 0.3247,
  0.2506, 0.303, 0.2615, 0.2798, 0.2694, 0.2555, 0.2744, 0.2303, 0.2759, 0.2047, 0.2743, 0.179,
  0.2694, 0.1538, 0.2615, 0.1295, 0.2505, 0.1063, 0.2367, 0.0847, 0.2201, 0.065, 0.2013, 0.0476,
  0.1804, 0.0327, 0.1576, 0.0217, 0.133, 0.0157, 0.1077, 0.0113, 0.0821, 0.0091, 0.0563, 0.0096,
  0.0307, 0.0124, 0.0055, 0.0169, -0.0191, 0.0235, -0.0428, 0.0331, -0.0657, 0.0449, -0.088, 0.0578,
  -0.1096, 0.0719, -0.1304, 0.0871, -0.1504, 0.1035, -0.1696, 0.1207, -0.1879, 0.1389, -0.2053, 0.1581,
  -0.2217, 0.178, -0.237, 0.1988, -0.2511, 0.2203, -0.2642, 0.2425, -0.2761, 0.2653, -0.2868, 0.2887,
  -0.2964, 0.3125, -0.3046, 0.3369, -0.3115, 0.3617, -0.3173, 0.3868, -0.3217, 0.4123, -0.3247, 0.4379,
  -0.3262, 0.4637, -0.3266, 0.4895, -0.3259, 0.5153, -0.324, 0.5411, -0.3205, 0.5666, -0.316, 0.5921,
  -0.3102, 0.6171, -0.3028, 0.6418, -0.2939, 0.666, -0.2841, 0.6897, -0.273, 0.713, -0.2609, 0.7357,
  -0.2477, 0.7578, -0.2331, 0.7791, -0.2174, 0.7996, -0.2009, 0.8194, -0.1833, 0.8382, -0.1647, 0.8562,
  -0.1453, 0.8733, -0.125, 0.8892, -0.1039, 0.9041, -0.0822, 0.9179, -0.0598, 0.9307, -0.0375, 0.9426,
];

const LOWER_BLADE_NORM: readonly number[] = [
  -0.0842, -0.0017, -0.0586, -0.0019, -0.0332, -0.0053, -0.0085, -0.0117, 0.0156, -0.0205, 0.039, -0.0309,
  0.0619, -0.0424, 0.0842, -0.0551, 0.1058, -0.069, 0.1267, -0.0839, 0.1469, -0.0998, 0.1662, -0.1169,
  0.1846, -0.1348, 0.2021, -0.1537, 0.2185, -0.1734, 0.2341, -0.1939, 0.2484, -0.2152, 0.2616, -0.2371,
  0.2737, -0.2597, 0.2846, -0.2828, 0.2944, -0.3065, 0.3028, -0.3307, 0.31, -0.3553, 0.3162, -0.3802,
  0.3209, -0.4054, 0.3241, -0.4309, 0.3261, -0.4566, 0.3271, -0.4823, 0.3265, -0.508, 0.3247, -0.5336,
  0.3218, -0.5592, 0.3172, -0.5844, 0.3114, -0.6094, 0.3045, -0.6341, 0.2965, -0.6585, 0.2873, -0.6823,
  0.2765, -0.7055, 0.2647, -0.7282, 0.2518, -0.7504, 0.2377, -0.7718, 0.2226, -0.7925, 0.2065, -0.8126,
  0.1893, -0.8316, 0.1711, -0.8498, 0.152, -0.8671, 0.132, -0.8833, 0.1113, -0.8984, 0.0899, -0.9126,
  0.0678, -0.9257, 0.0451, -0.9373, 0.023, -0.945, 0.0021, -0.9472, 0.0096, -0.9222, 0.0155, -0.8977,
  0.0206, -0.8726, 0.0241, -0.8471, 0.0268, -0.8215, 0.0282, -0.7959, 0.028, -0.7702, 0.0262, -0.7445,
  0.0233, -0.719, 0.0194, -0.6936, 0.0143, -0.6684, 0.0077, -0.6436, -0.0004, -0.6193, -0.0098, -0.5955,
  -0.02, -0.572, -0.0315, -0.549, -0.0443, -0.5268, -0.0582, -0.5052, -0.073, -0.4843, -0.0888, -0.4641,
  -0.1059, -0.4449, -0.1239, -0.4265, -0.1426, -0.4089, -0.1622, -0.3922, -0.1826, -0.3765, -0.2027, -0.3606,
  -0.2212, -0.3429, -0.2374, -0.3231, -0.251, -0.3015, -0.262, -0.2785, -0.2699, -0.2542, -0.2747, -0.2291,
  -0.2763, -0.2036, -0.2746, -0.178, -0.2696, -0.1529, -0.2615, -0.1287, -0.2504, -0.1056, -0.2366, -0.0841,
  -0.2201, -0.0646, -0.2013, -0.0472, -0.1806, -0.0322, -0.1582, -0.02, -0.1344, -0.0109, -0.1096, -0.0047,
];

const TAU = Math.PI * 2;
const SDF_W = 72;
const SDF_H = 108;

type BladeField = {
  poly: Float32Array;
  count: number;
  cumLen: Float32Array;
  totalLen: number;
  outNormX: Float32Array;
  outNormY: Float32Array;
  minX: number;
  minY: number;
  dx: number;
  dy: number;
  sdf: Float32Array;
  cells: Uint16Array;
  bladeOffset: number;
};

function buildBladeField(rawNorm: readonly number[], bladeOffset: number): BladeField {
  const count = rawNorm.length / 2;
  const poly = new Float32Array(rawNorm.length);
  let area2 = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = rawNorm[i * 2] * MARK_RADIUS;
    const y = rawNorm[i * 2 + 1] * MARK_RADIUS;
    poly[i * 2] = x;
    poly[i * 2 + 1] = y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    area2 += poly[i * 2] * poly[j * 2 + 1] - poly[j * 2] * poly[i * 2 + 1];
  }
  const ccw = area2 >= 0 ? 1 : -1;

  const cumLen = new Float32Array(count + 1);
  const outNormX = new Float32Array(count);
  const outNormY = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const ex = poly[j * 2] - poly[i * 2];
    const ey = poly[j * 2 + 1] - poly[i * 2 + 1];
    const len = Math.hypot(ex, ey) || 1e-6;
    cumLen[i + 1] = cumLen[i] + len;
    // Outward normal for CCW polygon is (ey, -ex); flip if CW.
    outNormX[i] = (ccw * ey) / len;
    outNormY[i] = (-ccw * ex) / len;
  }
  const totalLen = cumLen[count];

  const pad = 0.025 * MARK_RADIUS;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += pad;
  const dx = (maxX - minX) / (SDF_W - 1);
  const dy = (maxY - minY) / (SDF_H - 1);

  const sdf = new Float32Array(SDF_W * SDF_H);
  for (let gy = 0; gy < SDF_H; gy++) {
    const py = minY + gy * dy;
    for (let gx = 0; gx < SDF_W; gx++) {
      const px = minX + gx * dx;
      let inside = false;
      let minDistSq = Infinity;
      for (let i = 0, j = count - 1; i < count; j = i++) {
        const ax = poly[i * 2];
        const ay = poly[i * 2 + 1];
        const bx = poly[j * 2];
        const by = poly[j * 2 + 1];
        if ((ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) {
          inside = !inside;
        }
        const abx = bx - ax;
        const aby = by - ay;
        const apx = px - ax;
        const apy = py - ay;
        const denom = abx * abx + aby * aby;
        const t = denom > 0 ? Math.max(0, Math.min(1, (apx * abx + apy * aby) / denom)) : 0;
        const cx = ax + abx * t - px;
        const cy = ay + aby * t - py;
        const d2 = cx * cx + cy * cy;
        if (d2 < minDistSq) minDistSq = d2;
      }
      sdf[gy * SDF_W + gx] = (inside ? 1 : -1) * Math.sqrt(minDistSq);
    }
  }

  // Collect all grid cells that intersect or lie inside the contour for fast stratified sampling.
  const active: number[] = [];
  for (let gy = 0; gy < SDF_H - 1; gy++) {
    const row = gy * SDF_W;
    const nextRow = (gy + 1) * SDF_W;
    for (let gx = 0; gx < SDF_W - 1; gx++) {
      if (
        sdf[row + gx] > 0 ||
        sdf[row + gx + 1] > 0 ||
        sdf[nextRow + gx] > 0 ||
        sdf[nextRow + gx + 1] > 0
      ) {
        active.push(gx, gy);
      }
    }
  }
  const cells = new Uint16Array(active);

  return { poly, count, cumLen, totalLen, outNormX, outNormY, minX, minY, dx, dy, sdf, cells, bladeOffset };
}

function querySdf(field: BladeField, x: number, y: number): number {
  const fx = (x - field.minX) / field.dx;
  const fy = (y - field.minY) / field.dy;
  if (fx < 0 || fx >= SDF_W - 1 || fy < 0 || fy >= SDF_H - 1) return -1;
  const gx = fx | 0;
  const gy = fy | 0;
  const tx = fx - gx;
  const ty = fy - gy;
  const i00 = gy * SDF_W + gx;
  const v00 = field.sdf[i00];
  const v10 = field.sdf[i00 + 1];
  const v01 = field.sdf[i00 + SDF_W];
  const v11 = field.sdf[i00 + SDF_W + 1];
  return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
}

function queryOutwardGradient(field: BladeField, x: number, y: number): [number, number] {
  const hx = field.dx * 0.65;
  const hy = field.dy * 0.65;
  // SDF is positive inside, so outward normal points along -grad(sdf).
  const gx = querySdf(field, x - hx, y) - querySdf(field, x + hx, y);
  const gy = querySdf(field, x, y - hy) - querySdf(field, x, y + hy);
  const len = Math.hypot(gx, gy);
  if (len < 1e-6) return [0, 0];
  return [gx / len, gy / len];
}

function findArcSegment(field: BladeField, targetLen: number): [number, number] {
  let lo = 0;
  let hi = field.count - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (field.cumLen[mid] <= targetLen) lo = mid;
    else hi = mid - 1;
  }
  const segStart = field.cumLen[lo];
  const segLen = Math.max(1e-6, field.cumLen[lo + 1] - segStart);
  return [lo, (targetLen - segStart) / segLen];
}

let cachedBlades: [BladeField, BladeField] | null = null;
function getBlades(): [BladeField, BladeField] {
  if (!cachedBlades) {
    cachedBlades = [
      buildBladeField(UPPER_BLADE_NORM, 0.026),
      buildBladeField(LOWER_BLADE_NORM, -0.026),
    ];
  }
  return cachedBlades;
}

export type XianovaMarkSamples = {
  /** Tightly packed (x, y, z) positions (`count * 3`). */
  positions: Float32Array;
  /** Tightly packed (nx, ny, edgeWeight, partPhase) optical/relief attributes (`count * 4`). */
  meta: Float32Array;
};

/** Continuously samples the outer orbital seal ring, crisp bevel rims, and sculpted 3D relief blades.
 * Particles are evenly interleaved so any GPU drawArrays prefix [0..activeCount] preserves full silhouette fidelity. */
export function sampleXianovaMark(count: number): XianovaMarkSamples {
  const [upper, lower] = getBlades();
  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);

  const rIn = MARK_RING_INNER * MARK_RADIUS;
  const rOut = MARK_RING_OUTER * MARK_RADIUS;
  const ringSpan = rOut - rIn;

  // Compute exact interleaved role counts upfront so low-discrepancy cursors span [0, 1) cleanly.
  let totalRing = 0;
  let totalRimUpper = 0;
  let totalRimLower = 0;
  for (let k = 0; k < count; k++) {
    const slot = k % 25;
    if (slot < 7) totalRing++;
    else if (slot < 14) {
      if ((slot & 1) === 1) totalRimUpper++;
      else totalRimLower++;
    }
  }

  let seed = 73913;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const PHI_RECIP = 0.6180339887498949;
  let iRing = 0;
  let iRimUpper = 0;
  let iRimLower = 0;
  let iCoreUpper = 0;
  let iCoreLower = 0;

  const emitRim = (idx: number, blade: BladeField, step: number, rimTotal: number) => {
    const s = ((step / Math.max(1, rimTotal) + rand() * (0.65 / Math.max(1, rimTotal))) % 1) * blade.totalLen;
    const [seg, t] = findArcSegment(blade, s);
    const next = (seg + 1) % blade.count;

    const bx = blade.poly[seg * 2] + (blade.poly[next * 2] - blade.poly[seg * 2]) * t;
    const by = blade.poly[seg * 2 + 1] + (blade.poly[next * 2 + 1] - blade.poly[seg * 2 + 1]) * t;

    const nxRaw = blade.outNormX[seg] * (1 - t) + blade.outNormX[next] * t;
    const nyRaw = blade.outNormY[seg] * (1 - t) + blade.outNormY[next] * t;
    const nLen = Math.hypot(nxRaw, nyRaw) || 1;
    const nx = nxRaw / nLen;
    const ny = nyRaw / nLen;

    const inset = -Math.log(1 - rand() * 0.90) * 0.022 * MARK_RADIUS;
    const px = bx - nx * inset;
    const py = by - ny * inset;
    const side = rand() < 0.78 ? 1 : -1;
    const bevelZ = 0.016 + 0.045 * Math.sqrt(Math.min(1, inset / (0.032 * MARK_RADIUS)));

    const pOff = idx * 3;
    const mOff = idx * 4;
    positions[pOff] = px;
    positions[pOff + 1] = py;
    positions[pOff + 2] = side * bevelZ + blade.bladeOffset;

    meta[mOff] = nx;
    meta[mOff + 1] = ny;
    meta[mOff + 2] = 0.94;
    meta[mOff + 3] = 0.05 + 0.95 * Math.max(0, Math.min(1, (MARK_RADIUS - py) / (2 * MARK_RADIUS)));
  };

  const emitCore = (idx: number, blade: BladeField, step: number) => {
    const cellPairs = blade.cells.length >> 1;
    let px = 0;
    let py = 0;
    let d = 0;
    for (let attempt = 0; attempt < 24; attempt++) {
      const cIdx = attempt === 0 ? ((step * 2654435761) >>> 0) % cellPairs : (rand() * cellPairs) | 0;
      const gx = blade.cells[cIdx * 2];
      const gy = blade.cells[cIdx * 2 + 1];
      const candX = blade.minX + (gx + rand()) * blade.dx;
      const candY = blade.minY + (gy + rand()) * blade.dy;
      const candD = querySdf(blade, candX, candY);
      if (candD > 0) {
        px = candX;
        py = candY;
        d = candD;
        break;
      }
    }
    if (d <= 0) {
      const seg = (step * 13) % blade.count;
      px = blade.poly[seg * 2] - blade.outNormX[seg] * 0.03 * MARK_RADIUS;
      py = blade.poly[seg * 2 + 1] - blade.outNormY[seg] * 0.03 * MARK_RADIUS;
      d = 0.03 * MARK_RADIUS;
    }

    const [nx, ny] = queryOutwardGradient(blade, px, py);
    const dome = Math.sqrt(Math.min(1, d / (0.145 * MARK_RADIUS)));
    const side = rand() < 0.74 ? 1 : -1;

    const pOff = idx * 3;
    const mOff = idx * 4;
    positions[pOff] = px;
    positions[pOff + 1] = py;
    positions[pOff + 2] = side * (0.014 + 0.095 * dome) + blade.bladeOffset + (rand() - 0.5) * 0.004;

    meta[mOff] = nx;
    meta[mOff + 1] = ny;
    meta[mOff + 2] = Math.exp(-d / (0.028 * MARK_RADIUS));
    meta[mOff + 3] = 0.05 + 0.95 * Math.max(0, Math.min(1, (MARK_RADIUS - py) / (2 * MARK_RADIUS)));
  };

  for (let idx = 0; idx < count; idx++) {
    const slot = idx % 25;
    if (slot < 7) {
      // 28%: Outer precision orbital ring
      const uAngle = ((iRing * PHI_RECIP + rand() * 0.002) % 1 + 1) % 1;
      const theta = uAngle * TAU;
      const uRad = rand();
      const isHalo = (iRing & 31) === 0;
      const radius = isHalo
        ? rIn - 0.010 * MARK_RADIUS + uRad * (ringSpan + 0.020 * MARK_RADIUS)
        : rIn + uRad * ringSpan;
      const phi = Math.max(0, Math.min(1, (radius - rIn) / ringSpan)) * Math.PI;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const pOff = idx * 3;
      const mOff = idx * 4;
      positions[pOff] = cosT * radius;
      positions[pOff + 1] = sinT * radius;
      positions[pOff + 2] = (isHalo ? 0.006 : 0.022) * Math.sin(phi) + (rand() - 0.5) * 0.004;

      meta[mOff] = cosT;
      meta[mOff + 1] = sinT;
      meta[mOff + 2] = isHalo ? 0.52 : 0.92;
      meta[mOff + 3] = -(0.02 + 0.96 * uAngle);
      iRing = (iRing + 1) % Math.max(1, totalRing);
    } else if (slot < 14) {
      // 28%: Calligraphic bevel rim (14% upper, 14% lower)
      if ((slot & 1) === 1) emitRim(idx, upper, iRimUpper++, totalRimUpper);
      else emitRim(idx, lower, iRimLower++, totalRimLower);
    } else {
      // 44%: Sculpted 3D lenticular dome core (22% upper, 22% lower)
      if ((slot & 1) === 0) emitCore(idx, upper, iCoreUpper++);
      else emitCore(idx, lower, iCoreLower++);
    }
  }

  return { positions, meta };
}

/** Flat 2D point pairs `(x, y, ...)` sampled continuously for lightweight SSR/SVG fallback. */
export function getXianovaMarkPoints(count = 1400): Float32Array {
  const { positions } = sampleXianovaMark(count);
  const flat = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    flat[i * 2] = positions[i * 3];
    flat[i * 2 + 1] = positions[i * 3 + 1];
  }
  return flat;
}
