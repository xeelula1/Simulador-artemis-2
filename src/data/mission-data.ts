import type { CrewMember, MissionEvent, MissionPhase } from '../types/mission.js';

/** Escala: 1 unidad de escena = 1,000 km */
export const KM_PER_UNIT = 1000;
export const EARTH_RADIUS_UNITS = 6.371;
export const MOON_RADIUS_UNITS = 1.737;
export const EARTH_MOON_DISTANCE_UNITS = 384.4;
export const LUNAR_ORBIT_PERIOD_SECONDS = 27.321661 * 86400;
export const LUNAR_INCLINATION_RAD = (5.145 * Math.PI) / 180;

/** Época de lanzamiento: 1 de abril de 2026, 6:35 PM EDT (22:35:00 UTC) */
export const LAUNCH_EPOCH_ISO = '2026-04-01T22:35:00Z';

function staticMetToSeconds(met: string): number {
  const [d, h, m, s] = met.split(':').map(Number);
  return d * 86400 + h * 3600 + m * 60 + s;
}

/** La línea de tiempo abarca T+0 a T+10 días (864,000 s); amerizaje en T+9d 07h 10m */
export const TIMELINE_DURATION_SECONDS = 10 * 86400;
export const SPLASHDOWN_MET_SECONDS = staticMetToSeconds('009:07:10:00');
export const CLOSEST_APPROACH_MET_SECONDS = staticMetToSeconds('005:19:02:00');

interface RawMissionEvent {
  id: string;
  title: string;
  met: string;
  icon: string;
  description: string;
  phase: MissionPhase;
}

const RAW_MISSION_EVENTS: RawMissionEvent[] = [
  {
    id: 'launch',
    title: 'Lanzamiento',
    met: '000:00:00:00',
    icon: '🚀',
    description: '1 de abril de 2026, 6:35 PM EDT desde el Centro Espacial Kennedy (LC-39B)',
    phase: 'LANZAMIENTO Y ASCENSO',
  },
  {
    id: 'srb-separation',
    title: 'Separación de Propulsores SRB',
    met: '000:00:02:00',
    icon: '🔥',
    description: 'Los dos propulsores de combustible sólido se separan de la etapa central SLS',
    phase: 'LANZAMIENTO Y ASCENSO',
  },
  {
    id: 'core-stage-separation',
    title: 'Separación de Etapa Central',
    met: '000:00:08:30',
    icon: '🛰️',
    description: 'Apagado principal (MECO) y separación de la etapa central; toma el control ICPS',
    phase: 'ÓRBITA TERRESTRE',
  },
  {
    id: 'perigee-raise',
    title: 'Maniobra de Elevación de Perigeo',
    met: '000:00:18:00',
    icon: '🌍',
    description: 'Encendido para estabilizar la órbita terrestre inicial de estacionamiento',
    phase: 'ÓRBITA TERRESTRE',
  },
  {
    id: 'tli-burn',
    title: 'Inyección Translunar (TLI)',
    met: '000:01:57:00',
    icon: '⚡',
    description: 'Encendido principal que impulsa a Orion hacia su trayectoria lunar de retorno libre',
    phase: 'INYECCIÓN TRANSLUNAR',
  },
  {
    id: 'sm-panel-jettison',
    title: 'Desprendimiento de Paneles de Servicio',
    met: '000:04:00:00',
    icon: '🔧',
    description: 'Desprendimiento de carenados y verificación de paneles solares en ruta de ida',
    phase: 'TRÁNSITO DE IDA',
  },
  {
    id: 'outbound-coast',
    title: 'Inicio de Tránsito de Ida',
    met: '002:00:00:00',
    icon: '🌌',
    description: 'Crucero en espacio profundo; ciclos de sueño/vigilia y navegación óptica',
    phase: 'TRÁNSITO DE IDA',
  },
  {
    id: 'mcc-1',
    title: 'Corrección de Curso 1 (MCC-1)',
    met: '003:12:00:00',
    icon: '🧭',
    description: 'Encendido de ajuste fino de trayectoria hacia el corredor de sobrevuelo lunar',
    phase: 'TRÁNSITO DE IDA',
  },
  {
    id: 'lunar-soi-entry',
    title: 'Entrada a la Esfera de Influencia Lunar',
    met: '004:18:37:00',
    icon: '🌑',
    description: 'La gravedad de la Luna pasa a ser dominante sobre la de la Tierra',
    phase: 'APROXIMACIÓN LUNAR',
  },
  {
    id: 'distance-record',
    title: 'Récord de Distancia Tripulada',
    met: '005:07:56:00',
    icon: '🏆',
    description: 'Supera el récord del Apolo 13 de 400,171 km (248,655 millas) desde la Tierra',
    phase: 'APROXIMACIÓN LUNAR',
  },
  {
    id: 'lunar-obs-start',
    title: 'Inicio de Observación Lunar',
    met: '005:12:45:00',
    icon: '🔭',
    description: 'La tripulación inicia fotografía detallada y estudio geológico de la cara oculta',
    phase: 'OBSERVACIÓN LUNAR',
  },
  {
    id: 'loss-of-signal',
    title: 'Pérdida de Señal (LOS)',
    met: '005:18:44:00',
    icon: '📡',
    description: 'Orion pasa detrás de la Luna; apagón de comunicaciones de ~40 minutos',
    phase: 'PÉRDIDA DE SEÑAL',
  },
  {
    id: 'closest-approach',
    title: 'Máximo Acercamiento Lunar',
    met: '005:19:02:00',
    icon: '🌕',
    description: 'Perilunio a ~6,545 km sobre la superficie de la cara oculta de la Luna',
    phase: 'SOBREVUELO LUNAR',
  },
  {
    id: 'max-distance-earth',
    title: 'Distancia Máxima a la Tierra',
    met: '005:19:07:00',
    icon: '📏',
    description: 'Apogeo máximo a 406,732 km (252,756 millas) de la Tierra',
    phase: 'SOBREVUELO LUNAR',
  },
  {
    id: 'aos-earthrise',
    title: 'Recuperación de Señal + Salida de la Tierra',
    met: '005:19:25:00',
    icon: '🌅',
    description: 'Se restablecen las comunicaciones mientras la Tierra asciende sobre el horizonte lunar',
    phase: 'SOBREVUELO LUNAR',
  },
  {
    id: 'solar-eclipse',
    title: 'Eclipse Solar desde Orion',
    met: '005:20:35:00',
    icon: '🌘',
    description: 'La Luna eclipsa al Sol desde la perspectiva de la nave (~1 hora)',
    phase: 'OBSERVACIÓN LUNAR',
  },
  {
    id: 'lunar-obs-end',
    title: 'Fin de Observación Lunar / Inicio de Regreso',
    met: '005:21:35:00',
    icon: '↩️',
    description: 'La asistencia gravitatoria de retorno libre dirige a Orion de vuelta a la Tierra',
    phase: 'TRÁNSITO DE REGRESO',
  },
  {
    id: 'lunar-soi-exit',
    title: 'Salida de la Esfera de Influencia Lunar',
    met: '006:13:25:00',
    icon: '🌍',
    description: 'La gravedad terrestre recupera el dominio en el tramo de regreso',
    phase: 'TRÁNSITO DE REGRESO',
  },
  {
    id: 'mcc-2',
    title: 'Corrección de Curso 2 (MCC-2)',
    met: '007:12:00:00',
    icon: '🎯',
    description: 'Encendido de precisión apuntando al corredor de reentrada en el Pacífico',
    phase: 'TRÁNSITO DE REGRESO',
  },
  {
    id: 'sm-separation',
    title: 'Separación del Módulo de Servicio',
    met: '009:06:00:00',
    icon: '✂️',
    description: 'El Módulo de Servicio Europeo se separa antes de la entrada atmosférica',
    phase: 'REENTRADA Y AMERIZAJE',
  },
  {
    id: 'reentry-interface',
    title: 'Interfaz de Reentrada',
    met: '009:06:30:00',
    icon: '☄️',
    description: 'Entrada atmosférica a 122 km de altitud viajando a ~40,000 km/h',
    phase: 'REENTRADA Y AMERIZAJE',
  },
  {
    id: 'peak-heating',
    title: 'Calentamiento Máximo',
    met: '009:06:45:00',
    icon: '🔥',
    description: 'El escudo térmico soporta ~2,760 °C durante la desaceleración atmosférica',
    phase: 'REENTRADA Y AMERIZAJE',
  },
  {
    id: 'drogue-chutes',
    title: 'Despliegue de Paracaídas de Frenado',
    met: '009:07:00:00',
    icon: '🪂',
    description: 'Dos paracaídas de frenado estabilizan a Orion en la atmósfera superior',
    phase: 'REENTRADA Y AMERIZAJE',
  },
  {
    id: 'main-chutes',
    title: 'Despliegue de Paracaídas Principales',
    met: '009:07:05:00',
    icon: '🪂',
    description: 'Tres paracaídas principales reducen la velocidad para el descenso oceánico',
    phase: 'REENTRADA Y AMERIZAJE',
  },
  {
    id: 'splashdown',
    title: 'Amerizaje',
    met: '009:07:10:00',
    icon: '🌊',
    description: 'Amerizaje en el Océano Pacífico frente a las costas de San Diego',
    phase: 'MISIÓN COMPLETADA',
  },
];

export const MISSION_EVENTS: MissionEvent[] = RAW_MISSION_EVENTS.map((ev) => ({
  ...ev,
  met_seconds: staticMetToSeconds(ev.met),
})).sort((a, b) => a.met_seconds - b.met_seconds);

export const CREW_MEMBERS: CrewMember[] = [
  {
    id: 'wiseman',
    name: 'Reid Wiseman',
    role: 'Comandante',
    agency: 'NASA',
    bio: 'Exjefe de la Oficina de Astronautas e ingeniero de vuelo de la Expedición 41 en la EEI.',
  },
  {
    id: 'glover',
    name: 'Victor Glover',
    role: 'Piloto',
    agency: 'NASA',
    bio: 'Piloto de SpaceX Crew-1 e ingeniero de vuelo de la Expedición 64.',
  },
  {
    id: 'koch',
    name: 'Christina Koch',
    role: 'Especialista de Misión',
    agency: 'NASA',
    bio: 'Poseedora del récord de vuelo espacial individual más largo realizado por una mujer (328 días).',
  },
  {
    id: 'hansen',
    name: 'Jeremy Hansen',
    role: 'Especialista de Misión',
    agency: 'CSA',
    bio: 'Astronauta de la Agencia Espacial Canadiense y primer no estadounidense en volar al entorno lunar.',
  },
];

export function getPhaseForMet(metSeconds: number): MissionPhase {
  if (metSeconds >= SPLASHDOWN_MET_SECONDS) {
    return 'MISIÓN COMPLETADA';
  }
  let currentPhase: MissionPhase = 'LANZAMIENTO Y ASCENSO';
  for (const event of MISSION_EVENTS) {
    if (metSeconds >= event.met_seconds) {
      currentPhase = event.phase;
    } else {
      break;
    }
  }
  return currentPhase;
}
