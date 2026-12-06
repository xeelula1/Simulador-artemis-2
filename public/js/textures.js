import * as THREE from 'three';

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createEarthTexture() {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#10345c');
  oceanGrad.addColorStop(0.2, '#0c4a8a');
  oceanGrad.addColorStop(0.5, '#0b5ca8');
  oceanGrad.addColorStop(0.8, '#0c4a8a');
  oceanGrad.addColorStop(1, '#10345c');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  const continents = [
    { cx: 230, cy: 170, rx: 95, ry: 55, rot: -0.25, color: '#2d7a47' },
    { cx: 270, cy: 225, rx: 45, ry: 30, rot: 0.4, color: '#3b8c52' },
    { cx: 315, cy: 330, rx: 48, ry: 80, rot: 0.15, color: '#2b733e' },
    { cx: 560, cy: 155, rx: 75, ry: 38, rot: -0.1, color: '#3b8048' },
    { cx: 700, cy: 175, rx: 140, ry: 68, rot: 0.08, color: '#4d8a4f' },
    { cx: 650, cy: 230, rx: 60, ry: 35, rot: 0.2, color: '#9c8b54' },
    { cx: 545, cy: 280, rx: 62, ry: 85, rot: 0.05, color: '#8a7f4c' },
    { cx: 555, cy: 315, rx: 45, ry: 45, rot: 0.1, color: '#357842' },
    { cx: 830, cy: 355, rx: 52, ry: 35, rot: -0.1, color: '#a87d48' },
    { cx: 390, cy: 90, rx: 40, ry: 24, rot: -0.2, color: '#d8e6f2' },
  ];

  const rand = seededRandom(20260401);
  for (const c of continents) {
    ctx.save();
    ctx.translate(c.cx, c.cy);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 9; i++) {
      const ang = rand() * Math.PI * 2;
      const ox = Math.cos(ang) * c.rx * 0.62;
      const oy = Math.sin(ang) * c.ry * 0.62;
      const brx = c.rx * (0.2 + rand() * 0.35);
      const bry = c.ry * (0.2 + rand() * 0.35);
      ctx.beginPath();
      ctx.ellipse(ox, oy, brx, bry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(235, 245, 255, 0.92)';
  ctx.fillRect(0, 0, width, 26);
  ctx.fillRect(0, height - 30, width, 30);

  for (let i = 0; i < 140; i++) {
    const x = rand() * width;
    const y = 30 + rand() * (height - 60);
    const rx = 18 + rand() * 72;
    const ry = 4 + rand() * 14;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.08 + rand() * 0.18).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export function createMoonTextures() {
  const width = 512;
  const height = 256;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d');

  cCtx.fillStyle = '#9b9fa6';
  cCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  const rand = seededRandom(19690720);

  for (let i = 0; i < 18; i++) {
    const x = rand() * width;
    const y = 30 + rand() * (height - 60);
    const rx = 20 + rand() * 55;
    const ry = 14 + rand() * 36;
    const grad = cCtx.createRadialGradient(x, y, 2, x, y, rx);
    grad.addColorStop(0, 'rgba(72, 76, 84, 0.55)');
    grad.addColorStop(1, 'rgba(72, 76, 84, 0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();
  }

  for (let i = 0; i < 220; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 1.5 + Math.pow(rand(), 2.2) * 16;

    cCtx.fillStyle = `rgba(60, 63, 70, ${(0.25 + rand() * 0.35).toFixed(2)})`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    cCtx.strokeStyle = `rgba(215, 220, 228, ${(0.18 + rand() * 0.25).toFixed(2)})`;
    cCtx.lineWidth = Math.max(0.8, r * 0.14);
    cCtx.beginPath();
    cCtx.arc(x, y, r * 1.05, 0, Math.PI * 2);
    cCtx.stroke();

    bCtx.fillStyle = '#3c3c3c';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();

    bCtx.strokeStyle = '#d8d8d8';
    bCtx.lineWidth = Math.max(1, r * 0.2);
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap };
}

export function createAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0x38bdf8) },
      intensity: { value: 1.15 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.2);
        gl_FragColor = vec4(glowColor, fresnel * intensity * 0.85);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

export function createGlowSpriteTexture(innerColor = '#00ff88', outerColor = 'rgba(0,255,136,0)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
