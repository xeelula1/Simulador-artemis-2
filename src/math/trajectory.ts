import type { TrajectoryPoint, Vector3, Waypoint } from '../types/mission.js';
import {
  EARTH_RADIUS_UNITS,
  getPhaseForMet,
  SPLASHDOWN_MET_SECONDS,
  TIMELINE_DURATION_SECONDS,
} from '../data/mission-data.js';
import {
  catmullRom3D,
  computeVelocityKmh,
  distanceFromEarthKm,
  distanceFromMoonKm,
  formatMetFromSeconds,
  lerpVector3,
  parseMetToSeconds,
} from './orbital-math.js';

export const KEY_WAYPOINTS: Waypoint[] = [
  { met: parseMetToSeconds('000:00:00:00'), position: { x: 5.598, y: 3.04, z: 0.0 } },
  { met: parseMetToSeconds('000:00:18:00'), position: { x: 5.2, y: 2.3, z: -3.55 } },
  { met: parseMetToSeconds('000:01:57:00'), position: { x: 4.9, y: 1.5, z: -4.3 } },
  { met: parseMetToSeconds('000:04:00:00'), position: { x: 24.0, y: 2.6, z: -20.0 } },
  { met: parseMetToSeconds('000:12:00:00'), position: { x: 74.0, y: 4.5, z: -44.0 } },
  { met: parseMetToSeconds('001:00:00:00'), position: { x: 135.0, y: 5.8, z: -56.0 } },
  { met: parseMetToSeconds('002:00:00:00'), position: { x: 214.0, y: 6.0, z: -50.0 } },
  { met: parseMetToSeconds('003:00:00:00'), position: { x: 276.0, y: 4.2, z: -28.0 } },
  { met: parseMetToSeconds('003:12:00:00'), position: { x: 304.0, y: 2.8, z: -12.0 } },
  { met: parseMetToSeconds('004:12:00:00'), position: { x: 350.0, y: 1.2, z: 12.0 } },
  { met: parseMetToSeconds('004:18:37:00'), position: { x: 364.0, y: 0.6, z: 18.0 } },
  { met: parseMetToSeconds('005:07:56:00'), position: { x: 382.0, y: 0.2, z: 16.5 } },
  { met: parseMetToSeconds('005:12:45:00'), position: { x: 388.5, y: 0.1, z: 10.5 } },
  { met: parseMetToSeconds('005:18:44:00'), position: { x: 392.3, y: 0.0, z: 2.2 } },
  { met: parseMetToSeconds('005:19:02:00'), position: { x: 392.682, y: 0.0, z: 0.0 } },
  { met: parseMetToSeconds('005:19:25:00'), position: { x: 392.2, y: 0.0, z: -2.6 } },
  { met: parseMetToSeconds('005:21:35:00'), position: { x: 386.5, y: -0.2, z: -11.5 } },
  { met: parseMetToSeconds('006:13:25:00'), position: { x: 356.0, y: -1.0, z: -16.0 } },
  { met: parseMetToSeconds('007:00:00:00'), position: { x: 312.0, y: -2.4, z: 6.0 } },
  { met: parseMetToSeconds('007:12:00:00'), position: { x: 266.0, y: -3.8, z: 32.0 } },
  { met: parseMetToSeconds('008:06:00:00'), position: { x: 176.0, y: -4.2, z: 50.0 } },
  { met: parseMetToSeconds('008:20:00:00'), position: { x: 74.0, y: -2.6, z: 36.0 } },
  { met: parseMetToSeconds('009:06:00:00'), position: { x: 11.5, y: -0.8, z: 7.2 } },
  { met: parseMetToSeconds('009:06:30:00'), position: { x: 5.4, y: -0.4, z: 3.58 } },
  { met: parseMetToSeconds('009:07:10:00'), position: { x: 5.42, y: 3.35, z: 0.0 } },
];

export function samplePositionAtMet(metSeconds: number): Vector3 {
  if (metSeconds <= KEY_WAYPOINTS[0].met) {
    return { ...KEY_WAYPOINTS[0].position };
  }
  const lastIdx = KEY_WAYPOINTS.length - 1;
  if (metSeconds >= KEY_WAYPOINTS[lastIdx].met) {
    return { ...KEY_WAYPOINTS[lastIdx].position };
  }

  let low = 0;
  let high = lastIdx - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (metSeconds < KEY_WAYPOINTS[mid].met) {
      high = mid - 1;
    } else if (metSeconds > KEY_WAYPOINTS[mid + 1].met) {
      low = mid + 1;
    } else {
      low = mid;
      break;
    }
  }

  const i = Math.max(0, Math.min(lastIdx - 1, low));
  const w1 = KEY_WAYPOINTS[i];
  const w2 = KEY_WAYPOINTS[i + 1];
  const span = w2.met - w1.met;
  const t = span > 0 ? (metSeconds - w1.met) / span : 0;

  const p0 = KEY_WAYPOINTS[Math.max(0, i - 1)].position;
  const p1 = w1.position;
  const p2 = w2.position;
  const p3 = KEY_WAYPOINTS[Math.min(lastIdx, i + 2)].position;

  const pos = catmullRom3D(p0, p1, p2, p3, t);

  const r = Math.sqrt(pos.x * pos.x + pos.y * pos.y + pos.z * pos.z);
  if (r > 0 && r < EARTH_RADIUS_UNITS) {
    const scale = EARTH_RADIUS_UNITS / r;
    return { x: pos.x * scale, y: pos.y * scale, z: pos.z * scale };
  }
  return pos;
}

export function generateTrajectory(numSamples = 600): TrajectoryPoint[] {
  const count = Math.max(500, Math.floor(numSamples));
  const metSet = new Set<number>();

  const baseCount = Math.floor(count * 0.85);
  for (let i = 0; i < baseCount; i++) {
    const met = Math.round((i / (baseCount - 1)) * SPLASHDOWN_MET_SECONDS);
    metSet.add(met);
  }

  for (const wp of KEY_WAYPOINTS) {
    metSet.add(wp.met);
  }

  const flybyStart = parseMetToSeconds('005:12:00:00');
  const flybyEnd = parseMetToSeconds('005:22:00:00');
  const flybySteps = Math.max(40, Math.floor(count * 0.1));
  for (let i = 0; i <= flybySteps; i++) {
    metSet.add(Math.round(flybyStart + (i / flybySteps) * (flybyEnd - flybyStart)));
  }

  const launchEnd = parseMetToSeconds('000:04:00:00');
  for (let i = 1; i <= 20; i++) {
    metSet.add(Math.round((i / 20) * launchEnd));
  }
  const reentryStart = parseMetToSeconds('009:05:30:00');
  for (let i = 0; i <= 15; i++) {
    metSet.add(Math.round(reentryStart + (i / 15) * (SPLASHDOWN_MET_SECONDS - reentryStart)));
  }

  const sortedMets = Array.from(metSet).sort((a, b) => a - b);
  const positions = sortedMets.map((met) => samplePositionAtMet(met));

  return sortedMets.map((met, idx) => {
    const pos = positions[idx];
    const distEarth = Math.round(distanceFromEarthKm(pos));
    const distMoon = Math.round(distanceFromMoonKm(pos, met));

    let velocity = 0;
    if (met >= SPLASHDOWN_MET_SECONDS) {
      velocity = 0;
    } else if (idx === 0) {
      velocity = computeVelocityKmh(positions[0], positions[1], sortedMets[1] - sortedMets[0]);
    } else if (idx === sortedMets.length - 1) {
      velocity = 0;
    } else {
      const dt = sortedMets[idx + 1] - sortedMets[idx - 1];
      velocity = computeVelocityKmh(positions[idx - 1], positions[idx + 1], dt);
    }

    return {
      met,
      met_formatted: formatMetFromSeconds(met),
      x: Number(pos.x.toFixed(4)),
      y: Number(pos.y.toFixed(4)),
      z: Number(pos.z.toFixed(4)),
      dist_earth: distEarth,
      dist_moon: distMoon,
      velocity: Math.round(Math.min(velocity, 42000)),
      phase: getPhaseForMet(met),
    };
  });
}

export function getTelemetryAtMet(trajectory: TrajectoryPoint[], metSeconds: number): TrajectoryPoint {
  const clampedMet = Math.max(0, Math.min(TIMELINE_DURATION_SECONDS, Math.round(metSeconds)));
  const first = trajectory[0];
  const last = trajectory[trajectory.length - 1];

  if (clampedMet <= first.met) {
    return { ...first, met: clampedMet, met_formatted: formatMetFromSeconds(clampedMet) };
  }
  if (clampedMet >= last.met) {
    return {
      ...last,
      met: clampedMet,
      met_formatted: formatMetFromSeconds(clampedMet),
      velocity: 0,
      phase: 'MISIÓN COMPLETADA',
    };
  }

  let low = 0;
  let high = trajectory.length - 2;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (clampedMet < trajectory[mid].met) {
      high = mid - 1;
    } else if (clampedMet > trajectory[mid + 1].met) {
      low = mid + 1;
    } else {
      low = mid;
      break;
    }
  }

  const a = trajectory[low];
  const b = trajectory[low + 1];
  const t = b.met > a.met ? (clampedMet - a.met) / (b.met - a.met) : 0;
  const pos = lerpVector3({ x: a.x, y: a.y, z: a.z }, { x: b.x, y: b.y, z: b.z }, t);

  return {
    met: clampedMet,
    met_formatted: formatMetFromSeconds(clampedMet),
    x: Number(pos.x.toFixed(4)),
    y: Number(pos.y.toFixed(4)),
    z: Number(pos.z.toFixed(4)),
    dist_earth: Math.round(distanceFromEarthKm(pos)),
    dist_moon: Math.round(distanceFromMoonKm(pos, clampedMet)),
    velocity: Math.round(a.velocity + (b.velocity - a.velocity) * t),
    phase: getPhaseForMet(clampedMet),
  };
}
