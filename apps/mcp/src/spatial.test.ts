import { describe, it, expect } from 'vitest';
import { tools, calculateHexDistance, isPointInPolygon } from './index';

describe('MCP Spatial Tools & Math', () => {
  describe('Tool Schemas', () => {
    it('registers map_spatial_overview tool with required properties', () => {
      const tool = tools.find((t) => t.name === 'map_spatial_overview');
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.required).toContain('worldId');
      expect(tool?.inputSchema.required).toContain('mapId');
    });

    it('registers map_nearby_locations tool with coordinates and mapId', () => {
      const tool = tools.find((t) => t.name === 'map_nearby_locations');
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.required).toContain('worldId');
      expect(tool?.inputSchema.required).toContain('mapId');
      expect(tool?.inputSchema.required).toContain('x');
      expect(tool?.inputSchema.required).toContain('y');
    });

    it('registers map_hex_distance tool with q1, r1, q2, r2', () => {
      const tool = tools.find((t) => t.name === 'map_hex_distance');
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.required).toContain('q1');
      expect(tool?.inputSchema.required).toContain('r1');
      expect(tool?.inputSchema.required).toContain('q2');
      expect(tool?.inputSchema.required).toContain('r2');
    });

    it('registers map_region_containment tool with point query', () => {
      const tool = tools.find((t) => t.name === 'map_region_containment');
      expect(tool).toBeDefined();
      expect(tool?.inputSchema.required).toContain('worldId');
      expect(tool?.inputSchema.required).toContain('mapId');
      expect(tool?.inputSchema.required).toContain('x');
      expect(tool?.inputSchema.required).toContain('y');
    });
  });

  describe('Hex Distance Calculation', () => {
    it('calculates zero distance for identical coordinates', () => {
      expect(calculateHexDistance(0, 0, 0, 0)).toBe(0);
      expect(calculateHexDistance(3, -2, 3, -2)).toBe(0);
    });

    it('calculates correct neighbor distance', () => {
      // 6 neighbors of (0, 0)
      expect(calculateHexDistance(0, 0, 1, 0)).toBe(1);
      expect(calculateHexDistance(0, 0, 1, -1)).toBe(1);
      expect(calculateHexDistance(0, 0, 0, -1)).toBe(1);
      expect(calculateHexDistance(0, 0, -1, 0)).toBe(1);
      expect(calculateHexDistance(0, 0, -1, 1)).toBe(1);
      expect(calculateHexDistance(0, 0, 0, 1)).toBe(1);
    });

    it('calculates multi-step axial distances', () => {
      expect(calculateHexDistance(0, 0, 3, 0)).toBe(3);
      expect(calculateHexDistance(0, 0, 2, 2)).toBe(4);
      expect(calculateHexDistance(-2, 3, 3, -1)).toBe(5);
    });
  });

  describe('Point-in-Polygon Ray Casting Containment', () => {
    const squareRing: Array<[number, number]> = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
      [0, 0],
    ];

    it('detects point clearly inside polygon', () => {
      expect(isPointInPolygon(50, 50, squareRing)).toBe(true);
      expect(isPointInPolygon(10, 10, squareRing)).toBe(true);
      expect(isPointInPolygon(90, 90, squareRing)).toBe(true);
    });

    it('detects point clearly outside polygon', () => {
      expect(isPointInPolygon(-10, 50, squareRing)).toBe(false);
      expect(isPointInPolygon(150, 50, squareRing)).toBe(false);
      expect(isPointInPolygon(50, -20, squareRing)).toBe(false);
      expect(isPointInPolygon(50, 120, squareRing)).toBe(false);
    });

    it('detects complex concave polygon containment', () => {
      // L-shaped polygon
      const lShape: Array<[number, number]> = [
        [0, 0],
        [100, 0],
        [100, 50],
        [50, 50],
        [50, 100],
        [0, 100],
        [0, 0],
      ];

      // Inside bottom-left branch
      expect(isPointInPolygon(20, 80, lShape)).toBe(true);
      // Inside top-right branch
      expect(isPointInPolygon(80, 20, lShape)).toBe(true);
      // Inside corner
      expect(isPointInPolygon(20, 20, lShape)).toBe(true);
      // In the cutout dent of the L
      expect(isPointInPolygon(80, 80, lShape)).toBe(false);
    });
  });
});
