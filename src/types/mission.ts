export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type MissionPhase =
  | 'LANZAMIENTO Y ASCENSO'
  | 'ÓRBITA TERRESTRE'
  | 'INYECCIÓN TRANSLUNAR'
  | 'TRÁNSITO DE IDA'
  | 'APROXIMACIÓN LUNAR'
  | 'SOBREVUELO LUNAR'
  | 'PÉRDIDA DE SEÑAL'
  | 'OBSERVACIÓN LUNAR'
  | 'TRÁNSITO DE REGRESO'
  | 'REENTRADA Y AMERIZAJE'
  | 'MISIÓN COMPLETADA';

export interface TrajectoryPoint {
  met: number;
  met_formatted: string;
  x: number;
  y: number;
  z: number;
  dist_earth: number;
  dist_moon: number;
  velocity: number;
  phase: MissionPhase;
}

export interface MissionEvent {
  id: string;
  title: string;
  met: string;
  met_seconds: number;
  icon: string;
  description: string;
  phase: MissionPhase;
}

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  agency: 'NASA' | 'CSA';
  bio: string;
}

export interface Waypoint {
  met: number;
  position: Vector3;
}
