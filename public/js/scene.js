import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createAtmosphereMaterial,
  createEarthTexture,
  createGlowSpriteTexture,
  createMoonTextures,
} from './textures.js';

const EARTH_RADIUS = 6.371;
const MOON_RADIUS = 1.737;
const EARTH_MOON_DIST = 384.4;
const LUNAR_ORBIT_PERIOD = 27.321661 * 86400;
const LUNAR_INCLINATION = (5.145 * Math.PI) / 180;
const CLOSEST_APPROACH_MET = 5 * 86400 + 19 * 3600 + 2 * 60;

export function getMoonPositionAtMet(metSeconds) {
  const omega = (2 * Math.PI) / LUNAR_ORBIT_PERIOD;
  const theta = omega * (metSeconds - CLOSEST_APPROACH_MET);
  return new THREE.Vector3(
    EARTH_MOON_DIST * Math.cos(theta),
    EARTH_MOON_DIST * Math.sin(theta) * Math.sin(LUNAR_INCLINATION),
    -EARTH_MOON_DIST * Math.sin(theta) * Math.cos(LUNAR_INCLINATION),
  );
}

export class MissionScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.cameraMode = 'overview';
    this.trajectoryPoints = [];
    this.currentOrionPos = new THREE.Vector3(6.371, 0, 0);
    this.currentMoonPos = new THREE.Vector3(EARTH_MOON_DIST, 0, 0);
    this.cameraLerpAlpha = 0;
    this.targetCamPos = null;
    this.targetControlsTarget = null;
    this.isHoveringOrion = false;

    this._initRenderer();
    this._initLightsAndSun();
    this._initStarfield();
    this._initEarth();
    this._initMoon();
    this._initOrion();
    this._initTrajectoryLines();
    this._initRaycaster();

    this.setCameraPreset('overview', true);
    this._bindEvents();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0f);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 10000);
    this.camera.position.set(190, 260, 440);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 2600;
    this.controls.target.set(190, 0, 0);

    this.controls.addEventListener('start', () => {
      this.targetCamPos = null;
      this.targetControlsTarget = null;
    });
  }

  _initLightsAndSun() {
    const ambient = new THREE.AmbientLight(0x334155, 0.85);
    this.scene.add(ambient);

    const sunPos = new THREE.Vector3(-1200, 260, 750);
    this.sunLight = new THREE.DirectionalLight(0xfff6e5, 2.6);
    this.sunLight.position.copy(sunPos);
    this.scene.add(this.sunLight);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x090d16, 0.25);
    this.scene.add(hemi);

    const sunGeo = new THREE.SphereGeometry(28, 32, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.sunMesh.position.copy(sunPos);
    this.scene.add(this.sunMesh);

    const sunHaloMat = new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#ffdd66', 'rgba(255, 200, 50, 0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sunHalo = new THREE.Sprite(sunHaloMat);
    sunHalo.scale.set(170, 170, 1);
    this.sunMesh.add(sunHalo);
  }

  _initStarfield() {
    const starCount = 3500;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const r = 1600 + Math.random() * 1400;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const tint = Math.random();
      if (tint < 0.2) {
        colors[i * 3] = 0.72;
        colors[i * 3 + 1] = 0.85;
        colors[i * 3 + 2] = 1.0;
      } else if (tint < 0.35) {
        colors[i * 3] = 1.0;
        colors[i * 3 + 1] = 0.92;
        colors[i * 3 + 2] = 0.76;
      } else {
        const b = 0.75 + Math.random() * 0.25;
        colors[i * 3] = b;
        colors[i * 3 + 1] = b;
        colors[i * 3 + 2] = b;
      }
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 2.6,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    });

    this.starfield = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starfield);
  }

  _initEarth() {
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: createEarthTexture(),
      roughness: 0.65,
      metalness: 0.08,
    });
    this.earthMesh = new THREE.Mesh(earthGeo, earthMat);
    this.earthMesh.rotation.z = (23.44 * Math.PI) / 180;
    this.scene.add(this.earthMesh);

    const atmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.08, 64, 64);
    const atmoMat = createAtmosphereMaterial();
    this.atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.scene.add(this.atmosphereMesh);
  }

  _initMoon() {
    const { map, bumpMap } = createMoonTextures();
    const moonGeo = new THREE.SphereGeometry(MOON_RADIUS, 48, 48);
    const moonMat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.12,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.copy(this.currentMoonPos);
    this.scene.add(this.moonMesh);

    const orbitPts = [];
    const segments = 128;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      orbitPts.push(
        new THREE.Vector3(
          EARTH_MOON_DIST * Math.cos(a),
          EARTH_MOON_DIST * Math.sin(a) * Math.sin(LUNAR_INCLINATION),
          -EARTH_MOON_DIST * Math.sin(a) * Math.cos(LUNAR_INCLINATION),
        ),
      );
    }
    const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
    const orbitMat = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.3,
    });
    this.lunarOrbitLine = new THREE.Line(orbitGeo, orbitMat);
    this.scene.add(this.lunarOrbitLine);
  }

  _initOrion() {
    this.orionGroup = new THREE.Group();
    const bodyScale = 1.6;

    const capsuleGeo = new THREE.ConeGeometry(0.45 * bodyScale, 0.72 * bodyScale, 16);
    const capsuleMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.45,
      roughness: 0.3,
    });
    const capsule = new THREE.Mesh(capsuleGeo, capsuleMat);
    capsule.position.y = 0.52 * bodyScale;
    this.orionGroup.add(capsule);

    const smGeo = new THREE.CylinderGeometry(0.42 * bodyScale, 0.42 * bodyScale, 0.65 * bodyScale, 16);
    const smMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.6,
      roughness: 0.4,
    });
    const sm = new THREE.Mesh(smGeo, smMat);
    sm.position.y = -0.14 * bodyScale;
    this.orionGroup.add(sm);

    const nozzleGeo = new THREE.ConeGeometry(0.18 * bodyScale, 0.3 * bodyScale, 12);
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
    const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
    nozzle.position.y = -0.58 * bodyScale;
    this.orionGroup.add(nozzle);

    const panelGeo = new THREE.BoxGeometry(1.55 * bodyScale, 0.04 * bodyScale, 0.34 * bodyScale);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x0b2566,
      metalness: 0.7,
      roughness: 0.2,
    });
    for (let i = 0; i < 4; i++) {
      const wing = new THREE.Mesh(panelGeo, panelMat);
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      wing.position.set(Math.cos(angle) * 1.15 * bodyScale, -0.1 * bodyScale, Math.sin(angle) * 1.15 * bodyScale);
      wing.rotation.y = -angle;
      wing.rotation.z = 0.25;
      this.orionGroup.add(wing);
    }

    const beaconMat = new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('#00ff88', 'rgba(0, 255, 136, 0)'),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.orionBeacon = new THREE.Sprite(beaconMat);
    this.orionBeacon.scale.set(11, 11, 1);
    this.orionGroup.add(this.orionBeacon);

    const hitGeo = new THREE.SphereGeometry(6.5, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.orionHitTarget = new THREE.Mesh(hitGeo, hitMat);
    this.orionGroup.add(this.orionHitTarget);

    this.scene.add(this.orionGroup);
  }

  _initTrajectoryLines() {
    const emptyGeo = () => new THREE.BufferGeometry();

    this.pastLine = new THREE.Line(
      emptyGeo(),
      new THREE.LineBasicMaterial({ color: 0x00ff88, transparent: false, opacity: 1.0 }),
    );
    this.scene.add(this.pastLine);

    this.currentLine = new THREE.Line(
      emptyGeo(),
      new THREE.LineBasicMaterial({ color: 0xff8c00, transparent: false, opacity: 1.0 }),
    );
    this.scene.add(this.currentLine);

    this.futureLine = new THREE.Line(
      emptyGeo(),
      new THREE.LineBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.26 }),
    );
    this.scene.add(this.futureLine);
  }

  _initRaycaster() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-99, -99);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObject(this.orionHitTarget, false);
      const hovering = hits.length > 0;
      dom.style.cursor = hovering ? 'pointer' : 'grab';

      if (hovering !== this.isHoveringOrion) {
        this.isHoveringOrion = hovering;
        if (this.callbacks.onOrionHover) {
          this.callbacks.onOrionHover(hovering, e.clientX, e.clientY);
        }
      } else if (hovering && this.callbacks.onOrionHover) {
        this.callbacks.onOrionHover(true, e.clientX, e.clientY);
      }
    });

    dom.addEventListener('click', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObject(this.orionHitTarget, false);
      if (hits.length > 0 && this.callbacks.onOrionClick) {
        this.callbacks.onOrionClick(e.clientX, e.clientY);
      }
    });
  }

  setTrajectory(points) {
    this.trajectoryPoints = points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    this._updateTrajectorySegments(0);
  }

  _updateTrajectorySegments(currentIndex) {
    const pts = this.trajectoryPoints;
    if (pts.length < 2) return;

    const idx = Math.max(0, Math.min(pts.length - 1, currentIndex));
    const segRadius = 12;
    const segStart = Math.max(0, idx - segRadius);
    const segEnd = Math.min(pts.length - 1, idx + segRadius);

    const pastPts = segStart >= 1 ? pts.slice(0, segStart + 1) : [pts[0], pts[0]];
    this.pastLine.geometry.dispose();
    this.pastLine.geometry = new THREE.BufferGeometry().setFromPoints(pastPts);

    const currPts = pts.slice(segStart, Math.max(segStart + 2, segEnd + 1));
    this.currentLine.geometry.dispose();
    this.currentLine.geometry = new THREE.BufferGeometry().setFromPoints(currPts);

    const futurePts = segEnd < pts.length - 1 ? pts.slice(segEnd) : [pts[pts.length - 1], pts[pts.length - 1]];
    this.futureLine.geometry.dispose();
    this.futureLine.geometry = new THREE.BufferGeometry().setFromPoints(futurePts);
  }

  updateForTelemetry(point, metSeconds, currentIndex) {
    const newPos = new THREE.Vector3(point.x, point.y, point.z);
    const delta = new THREE.Vector3().subVectors(newPos, this.currentOrionPos);
    this.currentOrionPos.copy(newPos);
    this.orionGroup.position.copy(newPos);

    if (delta.lengthSq() > 1e-6) {
      const dir = delta.clone().normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.orionGroup.quaternion.slerp(quat, 0.25);
    }

    this.currentMoonPos.copy(getMoonPositionAtMet(metSeconds));
    this.moonMesh.position.copy(this.currentMoonPos);

    this._updateTrajectorySegments(currentIndex);

    if (this.cameraMode === 'orion' && !this.targetCamPos) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      this.controls.target.lerp(this.currentOrionPos, 0.15);
      this.camera.position.copy(this.controls.target).add(offset);
    }
  }

  setCameraPreset(mode, instant = false) {
    this.cameraMode = mode;
    let camPos;
    let lookAt;

    switch (mode) {
      case 'earth':
        camPos = new THREE.Vector3(-22, 12, 26);
        lookAt = new THREE.Vector3(0, 0, 0);
        break;
      case 'moon':
        camPos = this.currentMoonPos.clone().add(new THREE.Vector3(14, 7, 18));
        lookAt = this.currentMoonPos.clone();
        break;
      case 'orion':
        camPos = this.currentOrionPos.clone().add(new THREE.Vector3(16, 10, 22));
        lookAt = this.currentOrionPos.clone();
        break;
      case 'earthrise': {
        const moonToEarth = new THREE.Vector3(0, 0, 0).sub(this.currentMoonPos).normalize();
        const side = new THREE.Vector3(0, 1, 0).cross(moonToEarth).normalize();
        camPos = this.currentMoonPos
          .clone()
          .addScaledVector(moonToEarth, -6.2)
          .addScaledVector(side, 2.3)
          .add(new THREE.Vector3(0, 0.9, 0));
        lookAt = this.currentMoonPos.clone().addScaledVector(moonToEarth, 18).add(new THREE.Vector3(0, 0.2, 0));
        break;
      }
      case 'overview':
      default:
        camPos = new THREE.Vector3(195, 290, 390);
        lookAt = new THREE.Vector3(190, 0, 0);
        break;
    }

    if (instant) {
      this.camera.position.copy(camPos);
      this.controls.target.copy(lookAt);
      this.targetCamPos = null;
      this.targetControlsTarget = null;
    } else {
      this.targetCamPos = camPos;
      this.targetControlsTarget = lookAt;
    }
  }

  resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  renderFrame(elapsedTimeSec) {
    this.earthMesh.rotation.y += 0.0008;
    this.moonMesh.rotation.y += 0.0003;

    const pulse = 10 + Math.sin(elapsedTimeSec * 4) * 2.2;
    this.orionBeacon.scale.set(pulse, pulse, 1);

    if (this.targetCamPos && this.targetControlsTarget) {
      this.camera.position.lerp(this.targetCamPos, 0.08);
      this.controls.target.lerp(this.targetControlsTarget, 0.08);
      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.35 &&
        this.controls.target.distanceTo(this.targetControlsTarget) < 0.35
      ) {
        this.targetCamPos = null;
        this.targetControlsTarget = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
