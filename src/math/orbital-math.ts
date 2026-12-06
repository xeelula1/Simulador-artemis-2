import type { Vector3 } from '../types/mission.js';
import {
  CLOSEST_APPROACH_MET_SECONDS,
  EARTH_MOON_DISTANCE_UNITS,
  KM_PER_UNIT,
  LUNAR_INCLINATION_RAD,
  LUNAR_ORBIT_PERIOD_SECONDS,
} from '../data/mission-data.js';

const MET_REGEX = /^(\d{1,3}):([0-5]?\d):([0-5]?\d):([0-5]?\d)$/;

export function parseMetToSeconds(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) {
      throw new Error(`Invalid MET seconds: ${input}`);
    }
    return Math.round(input);
  }

  const trimmed = input.trim().replace(/^T\+\s*/i, '');

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed);
    if (!Number.isFinite(val) || val < 0) {
      throw new Error(`Invalid MET seconds: ${input}`);
    }
    return Math.round(val);
  }

  const match = MET_REGEX.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid MET format "${input}". Expected "DDD:HH:MM:SS" or non-negative seconds.`);
  }

  const days = Number(match[1]);
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = Number(match[4]);

  if (hours > 23) {
    throw new Error(`Invalid MET hours "${hours}" in "${input}". Must be 0-23.`);
  }

  return days * 86400 + hours * 3600 + minutes * 60 + seconds;
}

export function formatMetFromSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  return `${String(days).padStart(3, '0')}:${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function distance3D(a: Vector3, b: Vector3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function distanceFromEarthKm(pos: Vector3): number {
  return Math.sqrt(pos.x * pos.x + pos.y * pos.y + pos.z * pos.z) * KM_PER_UNIT;
}

export function getMoonPositionAtMet(metSeconds: number): Vector3 {
  const angularVelocity = (2 * Math.PI) / LUNAR_ORBIT_PERIOD_SECONDS;
  const theta = angularVelocity * (metSeconds - CLOSEST_APPROACH_MET_SECONDS);

  return {
    x: EARTH_MOON_DISTANCE_UNITS * Math.cos(theta),
    y: EARTH_MOON_DISTANCE_UNITS * Math.sin(theta) * Math.sin(LUNAR_INCLINATION_RAD),
    z: -EARTH_MOON_DISTANCE_UNITS * Math.sin(theta) * Math.cos(LUNAR_INCLINATION_RAD),
  };
}

export function distanceFromMoonKm(pos: Vector3, metSeconds: number): number {
  const moonPos = getMoonPositionAtMet(metSeconds);
  return distance3D(pos, moonPos) * KM_PER_UNIT;
}

export function lerpVector3(a: Vector3, b: Vector3, t: number): Vector3 {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    x: a.x + (b.x - a.x) * clamped,
    y: a.y + (b.y - a.y) * clamped,
    z: a.z + (b.z - a.z) * clamped,
  };
}

export function catmullRom3D(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number): Vector3 {
  const u = Math.max(0, Math.min(1, t));
  const u2 = u * u;
  const u3 = u2 * u;

  const interp = (v0: number, v1: number, v2: number, v3: number): number =>
    0.5 *
    (2 * v1 +
      (-v0 + v2) * u +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * u3);

  return {
    x: interp(p0.x, p1.x, p2.x, p3.x),
    y: interp(p0.y, p1.y, p2.y, p3.y),
    z: interp(p0.z, p1.z, p2.z, p3.z),
  };
}

export function computeVelocityKmh(pPrev: Vector3, pNext: Vector3, deltaSeconds: number): number {
  if (deltaSeconds <= 0) {
    return 0;
  }
  const distKm = distance3D(pPrev, pNext) * KM_PER_UNIT;
  return (distKm / deltaSeconds) * 3600;
}
