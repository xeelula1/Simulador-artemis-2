import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CREW_MEMBERS,
  LAUNCH_EPOCH_ISO,
  MISSION_EVENTS,
  TIMELINE_DURATION_SECONDS,
} from './data/mission-data.js';
import { parseMetToSeconds } from './math/orbital-math.js';
import { generateTrajectory, getTelemetryAtMet } from './math/trajectory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const PORT = Number(process.env.PORT) || 3000;

const TRAJECTORY = generateTrajectory(600);

const SERVER_START_MS = Date.now();
function getCurrentSimulatedMet(): number {
  const launchMs = Date.parse(LAUNCH_EPOCH_ISO);
  const realElapsed = Math.floor((Date.now() - launchMs) / 1000);
  if (realElapsed >= 0 && realElapsed <= TIMELINE_DURATION_SECONDS) {
    return realElapsed;
  }
  const simElapsed = Math.floor(((Date.now() - SERVER_START_MS) / 1000) * 100);
  return simElapsed % TIMELINE_DURATION_SECONDS;
}

export function createApp(): express.Express {
  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  app.get('/api/trajectory', (_req: Request, res: Response) => {
    res.json(TRAJECTORY);
  });

  app.get('/api/events', (_req: Request, res: Response) => {
    res.json(MISSION_EVENTS);
  });

  app.get('/api/events/upcoming', (req: Request, res: Response) => {
    let metSeconds = getCurrentSimulatedMet();
    if (typeof req.query.met === 'string' && req.query.met.trim() !== '') {
      try {
        metSeconds = parseMetToSeconds(req.query.met);
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Invalid met query parameter',
        });
        return;
      }
    }

    const upcoming = MISSION_EVENTS.filter((ev) => ev.met_seconds >= metSeconds).slice(0, 3);
    res.json({
      current_met: metSeconds,
      upcoming,
    });
  });

  app.get('/api/telemetry/current', (_req: Request, res: Response) => {
    const metSeconds = getCurrentSimulatedMet();
    res.json(getTelemetryAtMet(TRAJECTORY, metSeconds));
  });

  app.get('/api/telemetry/:met', (req: Request, res: Response) => {
    try {
      const rawMet = Array.isArray(req.params.met) ? req.params.met[0] : req.params.met;
      const metSeconds = parseMetToSeconds(rawMet);
      if (metSeconds > TIMELINE_DURATION_SECONDS) {
        res.status(400).json({
          error: `MET exceeds mission timeline duration (${TIMELINE_DURATION_SECONDS}s)`,
        });
        return;
      }
      res.json(getTelemetryAtMet(TRAJECTORY, metSeconds));
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid MET parameter',
      });
    }
  });

  app.get('/api/crew', (_req: Request, res: Response) => {
    res.json(CREW_MEMBERS);
  });

  app.get('/', (_req: Request, res: Response) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  return app;
}

const isDirectRun =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Artemis II Mission Tracker running at http://localhost:${PORT}`);
  });
}
