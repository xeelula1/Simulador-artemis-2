import { describe, expect, it } from 'vitest';
import { generateTrajectory, getTelemetryAtMet } from '../src/math/trajectory.js';
import {
  CLOSEST_APPROACH_MET_SECONDS,
  MISSION_EVENTS,
  MOON_RADIUS_UNITS,
  SPLASHDOWN_MET_SECONDS,
} from '../src/data/mission-data.js';
import { parseMetToSeconds } from '../src/math/orbital-math.js';

describe('trajectory', () => {
  const trajectory = generateTrajectory(600);

  it('generates at least 500 chronologically ordered points', () => {
    expect(trajectory.length).toBeGreaterThanOrEqual(500);
    for (let i = 1; i < trajectory.length; i++) {
      expect(trajectory[i].met).toBeGreaterThan(trajectory[i - 1].met);
    }
  });

  it('starts on Earth surface at T+0 and ends at splashdown on Earth surface', () => {
    const launch = trajectory[0];
    const splashdown = trajectory[trajectory.length - 1];

    expect(launch.met).toBe(0);
    expect(launch.dist_earth).toBeGreaterThanOrEqual(6300);
    expect(launch.dist_earth).toBeLessThanOrEqual(6450);

    expect(splashdown.met).toBe(SPLASHDOWN_MET_SECONDS);
    expect(splashdown.dist_earth).toBeGreaterThanOrEqual(6300);
    expect(splashdown.dist_earth).toBeLessThanOrEqual(6450);
    expect(splashdown.velocity).toBe(0);
    expect(splashdown.phase).toBe('MISIÓN COMPLETADA');
  });

  it('passes behind the Moon at Closest Approach (~6,545 km above lunar surface)', () => {
    const flyby = getTelemetryAtMet(trajectory, CLOSEST_APPROACH_MET_SECONDS);
    const altitudeAboveLunarSurfaceKm = flyby.dist_moon - MOON_RADIUS_UNITS * 1000;

    expect(flyby.x).toBeGreaterThan(384.4);
    expect(altitudeAboveLunarSurfaceKm).toBeGreaterThan(5500);
    expect(altitudeAboveLunarSurfaceKm).toBeLessThan(7500);
    expect(flyby.dist_earth).toBeGreaterThan(390000);
    expect(flyby.phase).toBe('SOBREVUELO LUNAR');
  });

  it('forms a figure-8 crossing both -Z (outbound) and +Z (return) lobes', () => {
    const minZ = Math.min(...trajectory.map((p) => p.z));
    const maxZ = Math.max(...trajectory.map((p) => p.z));
    expect(minZ).toBeLessThan(-40);
    expect(maxZ).toBeGreaterThan(40);
  });

  it('keeps distances and velocities within physically reasonable bounds', () => {
    for (const pt of trajectory) {
      expect(pt.dist_earth).toBeGreaterThanOrEqual(6000);
      expect(pt.dist_earth).toBeLessThan(430000);
      expect(pt.dist_moon).toBeGreaterThan(MOON_RADIUS_UNITS * 1000);
      expect(pt.velocity).toBeGreaterThanOrEqual(0);
      expect(pt.velocity).toBeLessThanOrEqual(42000);
    }
  });

  it('interpolates telemetry cleanly at arbitrary MET and keeps events sorted', () => {
    const tli = getTelemetryAtMet(trajectory, parseMetToSeconds('000:01:57:00'));
    expect(tli.phase).toBe('INYECCIÓN TRANSLUNAR');
    expect(tli.dist_earth).toBeGreaterThan(6400);
    expect(tli.dist_earth).toBeLessThan(8000);

    for (let i = 1; i < MISSION_EVENTS.length; i++) {
      expect(MISSION_EVENTS[i].met_seconds).toBeGreaterThanOrEqual(MISSION_EVENTS[i - 1].met_seconds);
    }
  });
});
