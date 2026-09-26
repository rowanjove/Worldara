import type { Point } from './geometry';

export interface AxialCoord {
  q: number;
  r: number;
}

export interface CubeCoord {
  x: number;
  y: number;
  z: number;
}

export function axialToCube(hex: AxialCoord): CubeCoord {
  return {
    x: hex.q,
    z: hex.r,
    y: -hex.q - hex.r,
  };
}

export function cubeToAxial(cube: CubeCoord): AxialCoord {
  return {
    q: cube.x,
    r: cube.z,
  };
}

export function cubeRound(frac: CubeCoord): CubeCoord {
  let rx = Math.round(frac.x);
  let ry = Math.round(frac.y);
  let rz = Math.round(frac.z);

  const xDiff = Math.abs(rx - frac.x);
  const yDiff = Math.abs(ry - frac.y);
  const zDiff = Math.abs(rz - frac.z);

  if (xDiff > yDiff && xDiff > zDiff) {
    rx = -ry - rz;
  } else if (yDiff > zDiff) {
    ry = -rx - rz;
  } else {
    rz = -rx - ry;
  }

  return { x: rx, y: ry, z: rz };
}

export function hexDistance(a: AxialCoord, b: AxialCoord): number {
  const ac = axialToCube(a);
  const bc = axialToCube(b);
  return Math.max(Math.abs(ac.x - bc.x), Math.abs(ac.y - bc.y), Math.abs(ac.z - bc.z));
}

export interface OffsetCoord {
  col: number;
  row: number;
}

// Flat-top Hexagon Math (Even-Q Offset System)
// Width = 2 * size, Height = sqrt(3) * size
// Horizontal column spacing = 1.5 * size
// Vertical row spacing = sqrt(3) * size
// Odd columns offset vertically by sqrt(3)/2 * size

export function axialToEvenQ(hex: AxialCoord): OffsetCoord {
  const col = hex.q;
  const row = hex.r + (hex.q - (hex.q & 1)) / 2;
  return { col, row };
}

export function evenQToAxial(col: number, row: number): AxialCoord {
  const q = col;
  const r = row - (col - (col & 1)) / 2;
  return { q, r };
}

export function evenQToPixel(col: number, row: number, size: number, offsetX = 0, offsetY = 0): Point {
  const x = size * (1.5 * col) + offsetX;
  const y = size * (Math.sqrt(3) * row + (col % 2 !== 0 ? Math.sqrt(3) / 2 : 0)) + offsetY;
  return { x, y };
}

export function pixelToEvenQ(x: number, y: number, size: number, offsetX = 0, offsetY = 0): OffsetCoord {
  const hex = pixelToHexFlat(x, y, size, offsetX, offsetY);
  return axialToEvenQ(hex);
}

// Backward-compatible Flat-top functions that now use Even-Q coordinates (col, row)
export function hexFlatToPixel(col: number, row: number, size: number, offsetX = 0, offsetY = 0): Point {
  return evenQToPixel(col, row, size, offsetX, offsetY);
}

export function pixelToHexFlat(x: number, y: number, size: number, offsetX = 0, offsetY = 0): AxialCoord {
  const px = x - offsetX;
  const py = y - offsetY;
  const q = ((2 / 3) * px) / size;
  const r = ((-1 / 3) * px + (Math.sqrt(3) / 3) * py) / size;
  return cubeToAxial(cubeRound({ x: q, y: -q - r, z: r }));
}

// Pointy-top Hexagon Math (Even-R Offset System)
// Width = sqrt(3) * size, Height = 2 * size
// Horizontal column spacing = sqrt(3) * size
// Vertical row spacing = 1.5 * size
// Odd rows offset horizontally by sqrt(3)/2 * size

export function axialToEvenR(hex: AxialCoord): OffsetCoord {
  const row = hex.r;
  const col = hex.q + (hex.r - (hex.r & 1)) / 2;
  return { col, row };
}

export function evenRToAxial(col: number, row: number): AxialCoord {
  const r = row;
  const q = col - (row - (row & 1)) / 2;
  return { q, r };
}

export function evenRToPixel(col: number, row: number, size: number, offsetX = 0, offsetY = 0): Point {
  const x = size * (Math.sqrt(3) * col + (row % 2 !== 0 ? Math.sqrt(3) / 2 : 0)) + offsetX;
  const y = size * (1.5 * row) + offsetY;
  return { x, y };
}

export function pixelToEvenR(x: number, y: number, size: number, offsetX = 0, offsetY = 0): OffsetCoord {
  const hex = pixelToHexPointy(x, y, size, offsetX, offsetY);
  return axialToEvenR(hex);
}

// Backward-compatible Pointy-top functions that now use Even-R coordinates (col, row)
export function hexPointyToPixel(col: number, row: number, size: number, offsetX = 0, offsetY = 0): Point {
  return evenRToPixel(col, row, size, offsetX, offsetY);
}

export function pixelToHexPointy(x: number, y: number, size: number, offsetX = 0, offsetY = 0): AxialCoord {
  const px = x - offsetX;
  const py = y - offsetY;
  const q = ((Math.sqrt(3) / 3) * px - (1 / 3) * py) / size;
  const r = ((2 / 3) * py) / size;
  return cubeToAxial(cubeRound({ x: q, y: -q - r, z: r }));
}

// Corner points for rendering
export function getHexFlatCorners(centerX: number, centerY: number, size: number): Point[] {
  const corners: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const angleRad = (Math.PI / 180) * (60 * i);
    corners.push({
      x: centerX + size * Math.cos(angleRad),
      y: centerY + size * Math.sin(angleRad),
    });
  }
  return corners;
}

export function getHexPointyCorners(centerX: number, centerY: number, size: number): Point[] {
  const corners: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const angleRad = (Math.PI / 180) * (60 * i - 30);
    corners.push({
      x: centerX + size * Math.cos(angleRad),
      y: centerY + size * Math.sin(angleRad),
    });
  }
  return corners;
}

// Hex neighbor directions
const AXIAL_DIRECTIONS: AxialCoord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

export function getHexNeighbors(center: AxialCoord): AxialCoord[] {
  return AXIAL_DIRECTIONS.map(dir => ({
    q: center.q + dir.q,
    r: center.r + dir.r,
  }));
}

// Hexes in range (radius N)
export function getHexesInRange(center: AxialCoord, radius: number): AxialCoord[] {
  const results: AxialCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      results.push({
        q: center.q + q,
        r: center.r + r,
      });
    }
  }
  return results;
}
