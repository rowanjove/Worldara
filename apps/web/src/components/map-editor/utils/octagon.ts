import type { Point } from './geometry';

// Angle step for an 8-sided regular polygon
const OCTAGON_ANGLE_STEP = Math.PI / 4; // 45 degrees
// Rotate by 22.5 deg (pi/8) so top and bottom edges are perfectly horizontal
const OCTAGON_INITIAL_ANGLE = Math.PI / 8; // 22.5 degrees

/**
 * Returns the 8 corner vertices of a regular octagon centered at (centerX, centerY).
 * @param centerX Center X coordinate
 * @param centerY Center Y coordinate
 * @param radius Circumradius of the octagon (distance from center to each vertex)
 */
export function getOctagonCorners(centerX: number, centerY: number, radius: number): Point[] {
  const corners: Point[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = OCTAGON_INITIAL_ANGLE + i * OCTAGON_ANGLE_STEP;
    corners.push({
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    });
  }
  return corners;
}

/**
 * For a regular octagon with flat top/bottom:
 * Inradius r = R * cos(22.5 deg)
 * Width = Height = 2 * r = 2 * R * cos(22.5 deg)
 * Side length s = 2 * r * (sqrt(2) - 1)
 */
export function getOctagonDimensions(radius: number): { width: number; height: number; inradius: number; sideLength: number } {
  const inradius = radius * Math.cos(OCTAGON_INITIAL_ANGLE);
  const width = inradius * 2;
  const height = width;
  const sideLength = 2 * inradius * (Math.SQRT2 - 1);
  return { width, height, inradius, sideLength };
}

/**
 * Returns the 4 corner vertices of the square gap between four octagons centered at (centerX, centerY).
 * This square is rotated by 45 degrees, seamlessly matching the slanted edges of surrounding octagons.
 */
export function getSquareGapCorners(centerX: number, centerY: number, radius: number): Point[] {
  const inradius = radius * Math.cos(OCTAGON_INITIAL_ANGLE);
  const rSq = inradius * (2 - Math.SQRT2);
  return [
    { x: centerX, y: centerY - rSq }, // top
    { x: centerX + rSq, y: centerY }, // right
    { x: centerX, y: centerY + rSq }, // bottom
    { x: centerX - rSq, y: centerY }, // left
  ];
}

/**
 * Snaps a 2D world coordinate to an octagonal grid with dual truncated-square tiling (4.8.8).
 * Detects whether coordinate falls inside a primary octagon or in the quadrilateral/square gap between 4 octagons.
 */
export function snapToOctagonGrid(
  x: number,
  y: number,
  size: number,
  gap = 0,
  offsetX = 0,
  offsetY = 0
): {
  point: Point;
  col: number;
  row: number;
  kind: 'octagon' | 'square_gap';
  key: string;
  rSq: number;
  inradius: number;
} {
  const inradius = size * Math.cos(OCTAGON_INITIAL_ANGLE);
  const step = inradius * 2 + gap;

  // Closest octagon center
  const col = Math.round((x - offsetX) / step);
  const row = Math.round((y - offsetY) / step);
  const octCx = col * step + offsetX;
  const octCy = row * step + offsetY;

  const dx = Math.abs(x - octCx);
  const dy = Math.abs(y - octCy);

  // Exact convex bounding of flat-top regular octagon:
  // dx <= inradius, dy <= inradius, and dx + dy <= sqrt(2) * inradius
  const isInsideOctagon = (dx + dy) <= (Math.SQRT2 * inradius) && dx <= inradius && dy <= inradius;
  const rSq = inradius * (2 - Math.SQRT2);

  if (isInsideOctagon) {
    return {
      point: { x: octCx, y: octCy },
      col,
      row,
      kind: 'octagon',
      key: `octagon_${col}_${row}`,
      rSq,
      inradius,
    };
  }

  // Falls in the square/quadrilateral gap between surrounding octagons
  const sgnX = (x - octCx) >= 0 ? 0.5 : -0.5;
  const sgnY = (y - octCy) >= 0 ? 0.5 : -0.5;
  const sqCx = (col + sgnX) * step + offsetX;
  const sqCy = (row + sgnY) * step + offsetY;

  const gapCol = sgnX > 0 ? col : col - 1;
  const gapRow = sgnY > 0 ? row : row - 1;

  return {
    point: { x: sqCx, y: sqCy },
    col: gapCol,
    row: gapRow,
    kind: 'square_gap',
    key: `octagon_gap_${gapCol}_${gapRow}`,
    rSq,
    inradius,
  };
}
