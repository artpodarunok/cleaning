import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export type HeroCameraPreset = 'overview' | 'surface' | 'kit';
export type CleanStateMode = 'sparkling' | 'before';

interface HeroScene3DProps {
  cameraPreset: HeroCameraPreset;
  cleanState: CleanStateMode;
  resetSignal: number;
  onUserOrbit?: () => void;
}

const CAMERA_PRESETS: Record<
  HeroCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [4.1, 2.35, 5.1], target: [-0.85, 0.95, 0.0] },
  surface: { pos: [1.55, 1.38, 2.95], target: [0.6, 0.9, 0.1] },
  kit: { pos: [2.55, 1.85, 2.35], target: [0.85, 1.15, -0.05] },
};

// Reusable math helpers outside render loop (zero per-frame allocations)
const _tempPos = new THREE.Vector3();
const _tempTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createOakTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c49b6b';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle plank bands
  const planks = 8;
  const plankH = 1024 / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (Math.sin(p * 2.1) * 10) | 0;
    ctx.fillStyle = `rgb(${194 + shade}, ${152 + shade}, ${106 + shade})`;
    ctx.fillRect(0, p * plankH, 1024, plankH - 1);

    // Fine wood grain fibers
    for (let i = 0; i < 65; i++) {
      const y = p * plankH + (i / 65) * plankH;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(110,72,38,0.12)' : 'rgba(235,205,165,0.12)';
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.008 + i * 0.7 + p) * 2.5);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(72,46,24,0.22)';
    ctx.fillRect(0, (p + 1) * plankH - 1.5, 1024, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createTerrazzoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dde4dc';
  ctx.fillRect(0, 0, 512, 512);

  const chipColors = ['#003A26', '#7d8a81', '#b4bbb3', '#c8a97e', '#eef2ed', '#284539'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1.5 + rand() * 5.5;
    ctx.globalAlpha = 0.25 + rand() * 0.45;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + rand() * r, y - r);
    ctx.lineTo(x + r, y + rand() * r * 0.6);
    ctx.lineTo(x - rand() * r * 0.5, y + r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createBottleLabelTexture(title: string, subtitle: string, darkBg: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = darkBg ? '#0B1E1B' : '#F4F8F2';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = darkBg ? '#B5F534' : '#003A26';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 216);

  ctx.fillStyle = darkBg ? '#B5F534' : '#06A054';
  ctx.font = '600 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DCL HOUSE CLEANING', 256, 74);

  ctx.fillStyle = darkBg ? '#FFFFFF' : '#0B1E1B';
  ctx.font = '700 34px sans-serif';
  ctx.fillText(title, 256, 134);

  ctx.fillStyle = darkBg ? '#E6F3E3' : '#003A26';
  ctx.font = '400 20px sans-serif';
  ctx.fillText(subtitle, 256, 180);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(11, 30, 27, 0.55)');
  grad.addColorStop(0.55, 'rgba(11, 30, 27, 0.2)');
  grad.addColorStop(1, 'rgba(11, 30, 27, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function buildSprayBottle(
  bodyMat: THREE.Material,
  labelTex: THREE.CanvasTexture,
  isGlass: boolean
): THREE.Group {
  const group = new THREE.Group();

  // Contoured LatheGeometry bottle body
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.112, 0.025),
    new THREE.Vector2(0.112, 0.29),
    new THREE.Vector2(0.095, 0.35),
    new THREE.Vector2(0.05, 0.405),
    new THREE.Vector2(0.036, 0.43),
    new THREE.Vector2(0.036, 0.475),
    new THREE.Vector2(0.0, 0.475),
  ];
  const bodyGeo = new THREE.LatheGeometry(points, 36);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Inner liquid for translucent glass bottle
  if (isGlass) {
    const liquidGeo = new THREE.CylinderGeometry(0.098, 0.098, 0.25, 24);
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0x9b6623,
      roughness: 0.25,
      metalness: 0.05,
      transparent: true,
      opacity: 0.65,
    });
    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.position.y = 0.135;
    group.add(liquid);
  }

  // Wrap label band
  const labelGeo = new THREE.CylinderGeometry(0.1145, 0.1145, 0.17, 36, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.62,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.y = 0.175;
  label.rotation.y = Math.PI * 0.2;
  group.add(label);

  // Ribbed black collar ring
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x161d1b,
    roughness: 0.42,
    metalness: 0.12,
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.048, 24), collarMat);
  collar.position.y = 0.468;
  collar.castShadow = true;
  group.add(collar);

  // Beveled trigger sprayer head (ExtrudeGeometry)
  const headShape = new THREE.Shape();
  headShape.moveTo(-0.045, 0);
  headShape.lineTo(0.105, 0.015);
  headShape.lineTo(0.128, 0.032);
  headShape.lineTo(0.122, 0.068);
  headShape.lineTo(0.025, 0.088);
  headShape.lineTo(-0.068, 0.062);
  headShape.lineTo(-0.062, 0.018);
  headShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  headGeo.center();
  const head = new THREE.Mesh(headGeo, collarMat);
  head.position.set(0.024, 0.525, 0);
  head.castShadow = true;
  group.add(head);

  // Trigger lever
  const triggerGeo = new THREE.BoxGeometry(0.018, 0.12, 0.034);
  const trigger = new THREE.Mesh(triggerGeo, new THREE.MeshStandardMaterial({ color: 0x26312e, roughness: 0.35, metalness: 0.2 }));
  trigger.position.set(0.065, 0.465, 0);
  trigger.rotation.z = 0.34;
  group.add(trigger);

  // Lime nozzle tip accent
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.024, 16),
    new THREE.MeshStandardMaterial({ color: 0xb5f534, roughness: 0.35, metalness: 0.1 })
  );
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.set(0.155, 0.528, 0);
  group.add(nozzle);

  return group;
}

function buildSteelBucket(): THREE.Group {
  const group = new THREE.Group();

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4dcda,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.3,
  });
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.225, 0.32),
    new THREE.Vector2(0.236, 0.33),
    new THREE.Vector2(0.214, 0.33),
    new THREE.Vector2(0.165, 0.018),
    new THREE.Vector2(0.0, 0.018),
  ];
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), steelMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);

  // Rolled top rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.012, 12, 40), steelMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.33;
  group.add(rim);

  // Side accent band in Neatify forest green
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.194, 0.072, 40, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x003a26,
      roughness: 0.55,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  band.position.y = 0.18;
  group.add(band);

  // Curved steel bail handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.232, 0.285, 0),
    new THREE.Vector3(-0.24, 0.45, 0.08),
    new THREE.Vector3(0, 0.52, 0.115),
    new THREE.Vector3(0.24, 0.45, 0.08),
    new THREE.Vector3(0.232, 0.285, 0),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 28, 0.0085, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xbac4c2, metalness: 0.9, roughness: 0.28 })
  );
  handle.castShadow = true;
  group.add(handle);

  // Oak wood grip on handle
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0x9b7247, roughness: 0.72, metalness: 0.02 })
  );
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0, 0.518, 0.112);
  group.add(grip);

  return group;
}

function buildScrubBrush(): THREE.Group {
  const group = new THREE.Group();

  const handleShape = new THREE.Shape();
  handleShape.moveTo(-0.18, -0.025);
  handleShape.quadraticCurveTo(-0.22, 0, -0.18, 0.025);
  handleShape.lineTo(0.02, 0.032);
  handleShape.quadraticCurveTo(0.11, 0.068, 0.19, 0.04);
  handleShape.quadraticCurveTo(0.22, 0, 0.19, -0.04);
  handleShape.quadraticCurveTo(0.11, -0.068, 0.02, -0.032);
  handleShape.closePath();

  const woodGeo = new THREE.ExtrudeGeometry(handleShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  woodGeo.rotateX(Math.PI / 2);
  const wood = new THREE.Mesh(
    woodGeo,
    new THREE.MeshStandardMaterial({ color: 0xb68d61, roughness: 0.68, metalness: 0.02 })
  );
  wood.position.y = 0.072;
  wood.castShadow = true;
  wood.receiveShadow = true;
  group.add(wood);

  // Instanced bristles beneath brush head
  const tuftGeo = new THREE.CylinderGeometry(0.007, 0.009, 0.045, 6);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0xe6d7b9, roughness: 0.92, metalness: 0 });
  const count = 28;
  const bristles = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
  let idx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
      _dummy.position.set(0.065 + col * 0.021, 0.023, -0.036 + row * 0.024);
      _dummy.rotation.set((row - 1.5) * 0.06, 0, (col - 3) * 0.03);
      _dummy.scale.set(1, 0.92 + (idx % 3) * 0.06, 1);
      _dummy.updateMatrix();
      bristles.setMatrixAt(idx++, _dummy.matrix);
    }
  }
  bristles.instanceMatrix.needsUpdate = true;
  bristles.computeBoundingSphere();
  bristles.castShadow = true;
  group.add(bristles);

  return group;
}

function buildFoldedTowels(): THREE.Group {
  const group = new THREE.Group();
  const colors = [0x003a26, 0xe6f3e3, 0xb5f534];
  colors.forEach((hex, idx) => {
    const foldShape = new THREE.Shape();
    const w = 0.34 - idx * 0.014;
    const d = 0.24 - idx * 0.01;
    foldShape.moveTo(-w / 2, -d / 2);
    foldShape.lineTo(w / 2, -d / 2);
    foldShape.lineTo(w / 2, d / 2);
    foldShape.lineTo(-w / 2, d / 2);
    foldShape.closePath();

    const geo = new THREE.ExtrudeGeometry(foldShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    mesh.position.set(idx * 0.008, 0.048 + idx * 0.056, idx * -0.005);
    mesh.rotation.y = (idx - 1) * 0.14;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}

function buildBotanicalPlanter(): THREE.Group {
  const group = new THREE.Group();

  // Ceramic ribbed pot
  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.17, 0.34),
    new THREE.Vector2(0.155, 0.35),
    new THREE.Vector2(0.135, 0.31),
    new THREE.Vector2(0, 0.31),
  ];
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry(potPts, 32),
    new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.78, metalness: 0.02 })
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  // Dark soil bed
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.148, 0.148, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.98 })
  );
  soil.position.y = 0.295;
  group.add(soil);

  // Sculpted leaf geometry
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.08, 0.06, 0.055, 0.17);
  leafShape.quadraticCurveTo(0.02, 0.23, 0, 0.26);
  leafShape.quadraticCurveTo(-0.02, 0.23, -0.055, 0.17);
  leafShape.quadraticCurveTo(-0.08, 0.06, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 12);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2d5e3e, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2e7d4a,
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const leafPlacements = [
    { angle: 0.1, h: 0.68, tilt: 0.55, spread: 0.18 },
    { angle: 1.15, h: 0.82, tilt: 0.48, spread: 0.24 },
    { angle: 2.35, h: 0.62, tilt: 0.65, spread: 0.2 },
    { angle: 3.4, h: 0.76, tilt: 0.52, spread: 0.22 },
    { angle: 4.5, h: 0.88, tilt: 0.42, spread: 0.16 },
    { angle: 5.4, h: 0.58, tilt: 0.68, spread: 0.22 },
  ];

  leafPlacements.forEach((cfg, idx) => {
    const x = Math.cos(cfg.angle) * cfg.spread;
    const z = Math.sin(cfg.angle) * cfg.spread;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.3, 0),
      new THREE.Vector3(x * 0.45, 0.3 + cfg.h * 0.55, z * 0.45),
      new THREE.Vector3(x, cfg.h, z),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0085, 8, false), stemMat);
    stem.castShadow = true;
    group.add(stem);

    const leaf = new THREE.Mesh(leafGeo, leafMat.clone());
    (leaf.material as THREE.MeshStandardMaterial).color.setHSL(0.38 + (idx % 3) * 0.015, 0.46, 0.28 + (idx % 2) * 0.06);
    leaf.position.set(x, cfg.h, z);
    leaf.rotation.set(cfg.tilt, -cfg.angle + Math.PI / 2, 0);
    leaf.scale.setScalar(0.95 + (idx % 3) * 0.12);
    leaf.castShadow = true;
    group.add(leaf);
  });

  return group;
}

export function HeroScene3D({
  cameraPreset,
  cleanState,
  resetSignal,
  onUserOrbit,
}: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const presetRef = useRef<HeroCameraPreset>(cameraPreset);
  const cleanStateRef = useRef<CleanStateMode>(cleanState);
  const transitionActiveRef = useRef<boolean>(false);
  const onUserOrbitRef = useRef(onUserOrbit);
  const requestFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onUserOrbitRef.current = onUserOrbit;
  }, [onUserOrbit]);

  useEffect(() => {
    presetRef.current = cameraPreset;
    transitionActiveRef.current = true;
    requestFrameRef.current?.();
  }, [cameraPreset, resetSignal]);

  useEffect(() => {
    cleanStateRef.current = cleanState;
    requestFrameRef.current?.();
  }, [cleanState]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL strictly for rendering cost (not scene content)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const coarsePointer = matchMedia('(pointer: coarse)').matches;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, coarsePointer ? 1.25 : 1.75));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // The light and shadow-casting geometry do not move when orbiting or
    // switching polish. Reuse the map instead of rerendering shadows per frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      renderer.shadowMap.needsUpdate = true;
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f241f);
    scene.fog = new THREE.Fog(0x0f241f, 8.5, 22);

    // Zero-dependency studio environment map reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      50
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    // OrbitControls defaults to touch-action:none; keep native vertical page scroll.
    renderer.domElement.style.touchAction = 'pan-y pinch-zoom';
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl && !motion.matches;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false; // Allow natural page scrolling over the hero!
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minAzimuthAngle = -Math.PI * 0.15;
    controls.maxAzimuthAngle = Math.PI * 0.52;
    controls.update();

    const onControlStart = () => {
      transitionActiveRef.current = false;
      onUserOrbitRef.current?.();
    };
    controls.addEventListener('start', onControlStart);

    // Warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xdff0e8, 0x263529, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(5.5, 6.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(coarsePointer ? 512 : 1024, coarsePointer ? 512 : 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb5f534, 0.65);
    rimLight.position.set(-4.5, 3.8, -4.0);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const windowSoftbox = new THREE.RectAreaLight(0xeef7f2, 3.2, 4.8, 3.0);
      windowSoftbox.position.set(0.8, 2.5, -2.5);
      windowSoftbox.lookAt(0.8, 1.0, 0.4);
      scene.add(windowSoftbox);
    }

    // Procedural textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const oakTex = createOakTexture();
    oakTex.anisotropy = maxAniso;
    const terrazzoTex = createTerrazzoTexture();
    terrazzoTex.anisotropy = maxAniso;
    const labelGreenTex = createBottleLabelTexture('ALL-PURPOSE', 'PLANT-BASED', true);
    labelGreenTex.anisotropy = maxAniso;
    const labelAmberTex = createBottleLabelTexture('GLASS CARE', 'STREAK-FREE', false);
    labelAmberTex.anisotropy = maxAniso;
    const shadowTex = createContactShadowTexture();

    // --- Architectural Room Shell ---
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({
        map: terrazzoTex,
        roughness: 0.36,
        metalness: 0.06,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Back sunlit architectural glass wall with mullions
    const backWallMat = new THREE.MeshStandardMaterial({ color: 0x16312a, roughness: 0.88 });
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.5, 10), backWallMat);
    sideWall.position.set(-3.2, 2.75, -1.5);
    sideWall.receiveShadow = true;
    scene.add(sideWall);

    const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x0b1e1b, roughness: 0.38, metalness: 0.55 });
    for (let i = -2; i <= 3; i++) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.8, 0.14), glassFrameMat);
      mullion.position.set(i * 1.45, 2.4, -2.8);
      scene.add(mullion);
    }
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(10, 0.24, 0.24), glassFrameMat);
    headerBeam.position.set(0.8, 4.45, -2.8);
    scene.add(headerBeam);
    const sillBeam = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.24), glassFrameMat);
    sillBeam.position.set(0.8, 0.4, -2.8);
    scene.add(sillBeam);

    // Warm glowing exterior daylight panel behind glass
    const daylightBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 4.4),
      new THREE.MeshBasicMaterial({ color: 0x2f5a4a })
    );
    daylightBackdrop.position.set(1.2, 2.5, -3.15);
    scene.add(daylightBackdrop);

    // Architectural pendant linear light overhead
    const pendantBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.06, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0b1e1b, metalness: 0.7, roughness: 0.25 })
    );
    pendantBar.position.set(0.85, 2.65, 0.1);
    scene.add(pendantBar);
    const pendantGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.46, 0.065),
      new THREE.MeshBasicMaterial({ color: 0xf7fae8 })
    );
    pendantGlow.rotation.x = Math.PI / 2;
    pendantGlow.position.set(0.85, 2.618, 0.1);
    scene.add(pendantGlow);

    // --- Hero Oak Cleaning Console Table ---
    const tableGroup = new THREE.Group();
    tableGroup.position.set(0.82, 0, 0.1);
    scene.add(tableGroup);

    const oakTopMat = new THREE.MeshPhysicalMaterial({
      map: oakTex,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 1.5), oakTopMat);
    tableTop.position.y = 0.88;
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    tableGroup.add(tableTop);

    // Dust film overlay toggled in "Before" state
    const dustOverlayMat = new THREE.MeshStandardMaterial({
      color: 0xaeb3a9,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const dustOverlay = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 1.47), dustOverlayMat);
    dustOverlay.rotation.x = -Math.PI / 2;
    dustOverlay.position.y = 0.942;
    tableGroup.add(dustOverlay);

    // Fluted timber base pedestal
    const pedestalCore = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.82, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0b1e1b, roughness: 0.72 })
    );
    pedestalCore.position.y = 0.41;
    pedestalCore.castShadow = true;
    pedestalCore.receiveShadow = true;
    tableGroup.add(pedestalCore);

    const slatGeo = new THREE.BoxGeometry(0.055, 0.82, 0.04);
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x9b744c, roughness: 0.68 });
    const slatCount = 32;
    const slats = new THREE.InstancedMesh(slatGeo, slatMat, slatCount);
    for (let i = 0; i < slatCount; i++) {
      const t = i / (slatCount - 1);
      _dummy.position.set(-1.35 + t * 2.7, 0.41, 0.56);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      slats.setMatrixAt(i, _dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    slats.computeBoundingSphere();
    slats.castShadow = true;
    tableGroup.add(slats);

    // Ground contact shadow plane directly beneath console
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.3),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    tableGroup.add(contactShadow);

    // --- Hero Props Seated Flush on Tabletop (Y = 0.94) ---
    const TABLE_TOP_Y = 0.94;

    const greenBottleMat = new THREE.MeshPhysicalMaterial({
      color: 0x003a26,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    const greenBottle = buildSprayBottle(greenBottleMat, labelGreenTex, false);
    greenBottle.position.set(0.32, TABLE_TOP_Y, 0.02);
    greenBottle.rotation.y = 0.42;
    scene.add(greenBottle);

    const amberBottleMat = new THREE.MeshPhysicalMaterial({
      color: 0x9c5a18,
      roughness: 0.14,
      metalness: 0.02,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 1,
      ior: 1.5,
      thickness: 0.35,
      clearcoat: 0.9,
    });
    const amberBottle = buildSprayBottle(amberBottleMat, labelAmberTex, true);
    amberBottle.position.set(0.64, TABLE_TOP_Y, 0.22);
    amberBottle.rotation.y = -0.18;
    scene.add(amberBottle);

    const bucket = buildSteelBucket();
    bucket.position.set(1.22, TABLE_TOP_Y, -0.05);
    bucket.rotation.y = -0.5;
    scene.add(bucket);

    const towels = buildFoldedTowels();
    towels.position.set(0.86, TABLE_TOP_Y, 0.35);
    towels.rotation.y = 0.25;
    scene.add(towels);

    const brush = buildScrubBrush();
    brush.position.set(1.48, TABLE_TOP_Y, 0.36);
    brush.rotation.y = 0.88;
    scene.add(brush);

    const planter = buildBotanicalPlanter();
    planter.position.set(1.98, TABLE_TOP_Y, -0.24);
    scene.add(planter);

    // Subtle floating sheen particles above the spotless surface (InstancedMesh)
    const sparkleCount = 26;
    const sparkleGeo = new THREE.OctahedronGeometry(0.022, 0);
    const sparkleMat = new THREE.MeshBasicMaterial({
      color: 0xb5f534,
      transparent: true,
      opacity: 0.72,
    });
    const sparkles = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparkleCount);
    const sparkleSeeds = Array.from({ length: sparkleCount }, (_, i) => ({
      x: -0.2 + (i * 0.6180339 % 1) * 2.35,
      y: 1.08 + ((i * 0.381966) % 1) * 0.95,
      z: -0.45 + ((i * 0.754877) % 1) * 1.1,
      phase: i * 1.37,
      speed: 0.55 + (i % 5) * 0.14,
      scale: 0.55 + (i % 4) * 0.28,
    }));
    sparkles.frustumCulled = false;
    scene.add(sparkles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Only render when the hero is visible. Keep interactive frames responsive,
    // but leave room for native scrolling and compositing on touch devices.
    let frameId: number | null = null;
    let disposed = false;
    let onScreen = !('IntersectionObserver' in window);
    let contextLost = false;
    let lastFrameTime = -Infinity;
    let elapsed = 0;
    const minFrameMs = isSoftwareGl ? 100 : coarsePointer ? 1000 / 24 : 1000 / 30;
    const canRender = () => !disposed && onScreen && !document.hidden && !contextLost;

    function stopFrames() {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      lastFrameTime = -Infinity;
    }

    function requestFrame() {
      if (canRender() && frameId === null) frameId = requestAnimationFrame(tick);
    }

    function tick(now: number) {
      frameId = null;
      if (!canRender()) return;
      const reduced = motion.matches;
      if (!reduced && now - lastFrameTime < minFrameMs - 1) {
        requestFrame();
        return;
      }
      const delta = reduced ? 10 : Math.min((now - lastFrameTime) / 1000, 0.1);
      lastFrameTime = now;
      if (!reduced) elapsed += delta;

      // Smoothly damp camera when a preset is selected
      if (transitionActiveRef.current) {
        const preset = CAMERA_PRESETS[presetRef.current];
        _tempPos.set(...preset.pos);
        _tempTarget.set(...preset.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _tempPos.x, 4.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _tempPos.y, 4.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _tempPos.z, 4.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _tempTarget.x, 4.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _tempTarget.y, 4.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _tempTarget.z, 4.5, delta);

        if (
          camera.position.distanceTo(_tempPos) < 0.015 &&
          controls.target.distanceTo(_tempTarget) < 0.015
        ) {
          transitionActiveRef.current = false;
        }
      }

      // Smoothly transition tabletop polish vs dusty "before" state
      const isSparkling = cleanStateRef.current === 'sparkling';
      const targetDust = isSparkling ? 0.0 : 0.42;
      const targetRoughness = isSparkling ? 0.2 : 0.85;
      const targetClearcoat = isSparkling ? 0.9 : 0.08;
      dustOverlayMat.opacity = THREE.MathUtils.damp(dustOverlayMat.opacity, targetDust, 5, delta);
      oakTopMat.roughness = THREE.MathUtils.damp(oakTopMat.roughness, targetRoughness, 5, delta);
      oakTopMat.clearcoat = THREE.MathUtils.damp(oakTopMat.clearcoat, targetClearcoat, 5, delta);

      // Update floating sheen particles (zero allocations)
      sparkleMat.color.setHex(isSparkling ? 0xb5f534 : 0x9aa39b);
      sparkleMat.opacity = THREE.MathUtils.damp(sparkleMat.opacity, isSparkling ? 0.72 : 0.28, 4, delta);

      for (let i = 0; i < sparkleCount; i++) {
        const s = sparkleSeeds[i];
        const bob = Math.sin(elapsed * s.speed + s.phase) * 0.08;
        const pulse = s.scale * (0.7 + Math.sin(elapsed * 2.1 + s.phase) * 0.3);
        _dummy.position.set(s.x, s.y + bob, s.z);
        _dummy.rotation.set(elapsed * 0.5 + s.phase, elapsed * 0.8, 0);
        _dummy.scale.setScalar(isSparkling ? pulse : pulse * 0.6);
        _dummy.updateMatrix();
        sparkles.setMatrixAt(i, _dummy.matrix);
      }
      sparkles.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      if (!reduced) requestFrame();
    }

    requestFrameRef.current = requestFrame;
    const updateVisibility = () => canRender() ? requestFrame() : stopFrames();
    const onContextLost = () => { contextLost = true; stopFrames(); };
    const onContextRestored = () => { contextLost = false; requestFrame(); };
    const onMotionChange = () => {
      controls.enableDamping = !isSoftwareGl && !motion.matches;
      requestFrame();
    };
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          onScreen = Boolean(entry?.isIntersecting) && entry.intersectionRatio >= 0.02;
          updateVisibility();
        }, { threshold: [0, 0.02] })
      : null;
    observer?.observe(container);
    document.addEventListener('visibilitychange', updateVisibility);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    motion.addEventListener('change', onMotionChange);
    // In reduced-motion mode a drag still renders the changed camera on demand.
    controls.addEventListener('change', requestFrame);
    requestFrame();

    const handleResize = () => {
      if (!container || disposed) return;
      const width = container.clientWidth;
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      requestFrame();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      stopFrames();
      requestFrameRef.current = null;
      observer?.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
      motion.removeEventListener('change', onMotionChange);
      controls.removeEventListener('change', requestFrame);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      envTarget.dispose();
      oakTex.dispose();
      terrazzoTex.dispose();
      labelGreenTex.dispose();
      labelAmberTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="absolute inset-0 bg-[#0B1E1B]">
        <img
          src="/src/assets/images/about_cleaning_walkthrough_1797615296057.jpg"
          alt="DCL House Cleaning Services sunlit workspace interior"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D architectural cleaning studio scene"
    />
  );
}
