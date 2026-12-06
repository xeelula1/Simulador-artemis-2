import { describe, expect, it } from 'vitest';
import {
  catmullRom3D,
  computeVelocityKmh,
  distance3D,
  distanceFromEarthKm,
  distanceFromMoonKm,
  formatMetFromSeconds,
  getMoonPositionAtMet,
  lerpVector3,
  parseMetToSeconds,
} from '../src/math/orbital-math.js';
import { CLOSEST_APPROACH_MET_SECONDS, EARTH_MOON_DISTANCE_UNITS } from '../src/data/mission-data.js';

describe('orbital-math', () => {
  describe('MET conversion', () => {
    it('parses DDD:HH:MM:SS into exact seconds', () => {
      expect(parseMetToSeconds('000:00:00:00')).toBe(0);
      expect(parseMetToSeconds('000:01:57:00')).toBe(7020);
      expect(parseMetToSeconds('005:19:02:00')).toBe(5 * 86400 + 19 * 3600 + 2 * 60);
      expect(parseMetToSeconds('T+ 009:07:10:00')).toBe(803400);
    });

    it('accepts numeric seconds and rejects invalid formats', () => {
      expect(parseMetToSeconds(3600)).toBe(3600);
      expect(parseMetToSeconds('7200')).toBe(7200);
      expect(() => parseMetToSeconds(-10)).toThrow();
      expect(() => parseMetToSeconds('invalid-met')).toThrow();
      expect(() => parseMetToSeconds('001:25:00:00')).toThrow();
    });

    it('formats seconds back to DDD:HH:MM:SS', () => {
      expect(formatMetFromSeconds(0)).toBe('000:00:00:00');
      expect(formatMetFromSeconds(7020)).toBe('000:01:57:00');
      expect(formatMetFromSeconds(803400)).toBe('009:07:10:00');
      expect(formatMetFromSeconds(-50)).toBe('000:00:00:00');
    });
  });

  describe('distances & lunar orbit', () => {
    it('computes Euclidean 3D distance and Earth distance in km', () => {
      expect(distance3D({ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 })).toBeCloseTo(5, 6);
      expect(distanceFromEarthKm({ x: 6.371, y: 0, z: 0 })).toBeCloseTo(6371, 3);
    });

    it('anchors the Moon at (384.4, 0, 0) at Closest Approach and maintains orbital radius', () => {
      const moonAtFlyby = getMoonPositionAtMet(CLOSEST_APPROACH_MET_SECONDS);
      expect(moonAtFlyby.x).toBeCloseTo(EARTH_MOON_DISTANCE_UNITS, 4);
      expect(moonAtFlyby.y).toBeCloseTo(0, 4);
      expect(moonAtFlyby.z).toBeCloseTo(0, 4);

      const moonAtLaunch = getMoonPositionAtMet(0);
      const radiusAtLaunch = distance3D({ x: 0, y: 0, z: 0 }, moonAtLaunch);
      expect(radiusAtLaunch).toBeCloseTo(EARTH_MOON_DISTANCE_UNITS, 3);
    });

    it('computes distance from Moon in km at Closest Approach', () => {
      const distKm = distanceFromMoonKm({ x: 392.682, y: 0, z: 0 }, CLOSEST_APPROACH_MET_SECONDS);
      expect(distKm).toBeCloseTo(8282, 0);
    });
  });

  describe('interpolation & velocity', () => {
    it('linearly interpolates 3D vectors and clamps t', () => {
      const a = { x: 0, y: 0, z: 0 };
      const b = { x: 10, y: 20, z: -30 };
      expect(lerpVector3(a, b, 0.5)).toEqual({ x: 5, y: 10, z: -15 });
      expect(lerpVector3(a, b, -1)).toEqual(a);
      expect(lerpVector3(a, b, 2)).toEqual(b);
    });

    it('interpolates smoothly with Catmull-Rom 3D', () => {
      const p0 = { x: 0, y: 0, z: 0 };
      const p1 = { x: 10, y: 0, z: 0 };
      const p2 = { x: 20, y: 0, z: 0 };
      const p3 = { x: 30, y: 0, z: 0 };
      const mid = catmullRom3D(p0, p1, p2, p3, 0.5);
      expect(mid.x).toBeCloseTo(15, 5);
      expect(mid.y).toBeCloseTo(0, 5);
      expect(mid.z).toBeCloseTo(0, 5);
    });

    it('computes velocity in km/h and handles zero deltaSeconds safely', () => {
      const vel = computeVelocityKmh({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 3600);
      expect(vel).toBeCloseTo(10000, 3);
      expect(computeVelocityKmh({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 0)).toBe(0);
    });
  });
});
