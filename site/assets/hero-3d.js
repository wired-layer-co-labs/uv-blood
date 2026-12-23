// Three.js WebGL Hero: Obsidian-Crimson Blood Droplet, Wheel Tori & Dependency DAG
import * as THREE from "./vendor/three.module.min.js";

const DROP_VERT = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  uniform float uTime;

  void main() {
    vec3 pos = position;
    float ripple = sin(pos.y * 4.2 - uTime * 1.4) * 0.018 + cos(pos.x * 5.0 + uTime * 1.1) * 0.012;
    pos += normal * ripple;
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DROP_FRAG = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uAccent;
  uniform vec3 uCore;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    vec3 L1 = normalize(vec3(2.2, 3.0, 2.8));
    vec3 L2 = normalize(vec3(-2.6, -1.4, 1.6));

    float ndl1 = max(dot(N, L1), 0.0);
    float ndl2 = max(dot(N, L2), 0.0);
    vec3 H1 = normalize(L1 + V);
    float spec = pow(max(dot(N, H1), 0.0), 42.0);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    float pulse = 0.86 + 0.14 * sin(uTime * 1.5 - vWorldPos.y * 1.8);

    vec3 col = uCore;
    col += uAccent * (ndl1 * 0.34 + ndl2 * 0.14);
    col += uAccent * fresnel * 1.35 * pulse;
    col += vec3(1.0, 0.78, 0.82) * spec * 0.55;

    // Subtle scanline contour for ink-etched materiality
    float etch = smoothstep(0.45, 0.55, sin(vWorldPos.y * 34.0) * 0.5 + 0.5);
    col *= 0.94 + 0.06 * etch;

    gl_FragColor = vec4(col, 0.96);
  }
`;

const PARTICLE_VERT = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uScroll;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime * 0.35 + aPhase;
    p.x += sin(t * 0.9 + p.y * 0.7) * 0.16;
    p.y += cos(t * 0.7 + p.x * 0.6) * 0.14 + uScroll * 1.4;
    p.z += sin(t * 0.6) * 0.18;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aScale * (210.0 / max(1.2, -mvPos.z));
    vAlpha = smoothstep(14.0, 2.5, -mvPos.z) * (0.35 + 0.45 * (0.5 + 0.5 * sin(t * 1.6)));
  }
`;

const PARTICLE_FRAG = `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, d);
    gl_FragColor = vec4(uColor, soft * vAlpha);
  }
`;

function createDropletGeometry() {
  // Smooth C2-continuous teardrop profile (Piriform / cubic Hermite blend, zero equator seam)
  const pts = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = bottom pole, 1 = sharp top apex
    const theta = t * Math.PI;
    // Smooth teardrop radius: sin(theta) weighted by (1 - cos(theta)/2)^0.65 toward bottom
    const r = Math.sin(theta) * Math.pow(0.5 + 0.5 * Math.cos(theta), 0.42) * 1.12;
    const y = -Math.cos(theta) * 1.32 + 0.14 * Math.pow(t, 2.2);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.computeVertexNormals();
  return geo;
}

export function initHero3D(canvas, motionToggleBtn) {
  if (!canvas) return null;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let userEnabled = !reducedMotion;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 0.1, 7.6);

  // Main sculptural assembly shifted right on wide screens so left copy stays crisp
  const cluster = new THREE.Group();
  scene.add(cluster);

  // 1. Central Blood Droplet (custom Fresnel obsidian-crimson shader)
  const dropGeo = createDropletGeometry();
  const dropUniforms = {
    uTime: { value: 0 },
    uAccent: { value: new THREE.Color(0xdc1f3a) },
    uCore: { value: new THREE.Color(0x16070a) },
  };
  const dropMat = new THREE.ShaderMaterial({
    vertexShader: DROP_VERT,
    fragmentShader: DROP_FRAG,
    uniforms: dropUniforms,
    transparent: true,
  });
  const droplet = new THREE.Mesh(dropGeo, dropMat);
  droplet.scale.setScalar(1.05);
  cluster.add(droplet);

  // Crisp wireframe cage echoing the smooth droplet silhouette
  const cagePts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const theta = t * Math.PI;
    const r = Math.sin(theta) * Math.pow(0.5 + 0.5 * Math.cos(theta), 0.42) * 1.12;
    const y = -Math.cos(theta) * 1.32 + 0.14 * Math.pow(t, 2.2);
    cagePts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const dropWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.LatheGeometry(cagePts, 14)),
    new THREE.LineBasicMaterial({ color: 0xdc1f3a, transparent: true, opacity: 0.26 })
  );
  dropWire.scale.setScalar(1.09);
  cluster.add(dropWire);

  // 2. Orbiting Wheel Tori (Python .whl precision rings)
  const ringGroup = new THREE.Group();
  cluster.add(ringGroup);

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.022, 12, 84),
    new THREE.MeshBasicMaterial({ color: 0xdc1f3a, transparent: true, opacity: 0.65 })
  );
  ring1.rotation.set(1.12, 0.35, 0);
  ringGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.24, 0.012, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0xedece7, transparent: true, opacity: 0.22 })
  );
  ring2.rotation.set(0.68, -0.82, 0.3);
  ringGroup.add(ring2);

  const ring3 = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.TorusGeometry(1.42, 0.08, 6, 36)),
    new THREE.LineBasicMaterial({ color: 0xf23652, transparent: true, opacity: 0.32 })
  );
  ring3.rotation.set(-0.88, 0.5, 0.2);
  ringGroup.add(ring3);

  // 3. Dependency Graph Lattice (3D orbiting package nodes + DAG edges)
  const dagGroup = new THREE.Group();
  cluster.add(dagGroup);

  const nodePositions = [];
  const nodeMeshes = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.095, 0);
  const nodeMatAccent = new THREE.MeshBasicMaterial({ color: 0xf23652, wireframe: false });
  const nodeMatGhost = new THREE.MeshBasicMaterial({ color: 0xedece7, wireframe: true, transparent: true, opacity: 0.55 });

  const nodeCount = 16;
  for (let i = 0; i < nodeCount; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const radius = 1.95 + (i % 3) * 0.42;
    const pos = new THREE.Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) * 0.82,
      radius * Math.sin(phi) * Math.sin(theta)
    );
    nodePositions.push(pos);
    const mesh = new THREE.Mesh(nodeGeo, i % 3 === 0 ? nodeMatAccent : nodeMatGhost);
    mesh.position.copy(pos);
    mesh.scale.setScalar(i % 3 === 0 ? 1.15 : 0.85);
    dagGroup.add(mesh);
    nodeMeshes.push(mesh);
  }

  // Connect nearby nodes to form a crisp dependency graph
  const edgePts = [];
  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      if (nodePositions[i].distanceTo(nodePositions[j]) < 2.15) {
        edgePts.push(nodePositions[i].x, nodePositions[i].y, nodePositions[i].z);
        edgePts.push(nodePositions[j].x, nodePositions[j].y, nodePositions[j].z);
      }
    }
  }
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(edgePts, 3));
  const edgeLines = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0xdc1f3a, transparent: true, opacity: 0.24 })
  );
  dagGroup.add(edgeLines);

  // 4. Crimson Ink Particle Field
  const pCount = 360;
  const pPositions = new Float32Array(pCount * 3);
  const pScales = new Float32Array(pCount);
  const pPhases = new Float32Array(pCount);

  for (let i = 0; i < pCount; i++) {
    const r = 1.6 + Math.random() * 5.8;
    const angle = Math.random() * Math.PI * 2;
    pPositions[i * 3] = Math.cos(angle) * r + 1.1;
    pPositions[i * 3 + 1] = (Math.random() - 0.5) * 6.2;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5.4 - 0.6;
    pScales[i] = 0.45 + Math.random() * 1.45;
    pPhases[i] = Math.random() * Math.PI * 2;
  }

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
  pGeo.setAttribute("aScale", new THREE.BufferAttribute(pScales, 1));
  pGeo.setAttribute("aPhase", new THREE.BufferAttribute(pPhases, 1));

  const pUniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uColor: { value: new THREE.Color(0xe62945) },
  };

  const particles = new THREE.Points(
    pGeo,
    new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: pUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(particles);

  // Layout positioning based on viewport width
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    if (w > 960) {
      cluster.position.set(2.35, 0.08, 0);
      cluster.scale.setScalar(1.0);
    } else if (w > 640) {
      cluster.position.set(1.5, 0.3, -0.8);
      cluster.scale.setScalar(0.84);
    } else {
      cluster.position.set(0.35, 1.35, -1.6);
      cluster.scale.setScalar(0.7);
    }
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  // Smooth pointer tracking (passive, spring-damped)
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  // Pause rendering completely when hero is offscreen
  let heroVisible = true;
  const io = new IntersectionObserver(
    (entries) => {
      heroVisible = entries[0]?.isIntersecting ?? true;
      if (heroVisible && userEnabled && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    { threshold: 0.01 }
  );
  io.observe(canvas.parentElement);

  let rafId = 0;
  let elapsed = 0;
  let lastTs = performance.now();

  function renderFrame(dt) {
    elapsed += dt;
    const scrollProgress = Math.min(1.5, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));

    // Spring-damped pointer
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4.5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4.5);

    dropUniforms.uTime.value = elapsed;
    pUniforms.uTime.value = elapsed;
    pUniforms.uScroll.value = scrollProgress;

    // Sculptural motion
    droplet.rotation.y = elapsed * 0.28 + pointer.x * 0.42;
    droplet.rotation.x = pointer.y * 0.24 - scrollProgress * 0.35;
    dropWire.rotation.y = -elapsed * 0.16 + pointer.x * 0.3;
    dropWire.rotation.x = pointer.y * 0.18;

    ring1.rotation.z = elapsed * 0.24;
    ring2.rotation.z = -elapsed * 0.17;
    ring3.rotation.y = elapsed * 0.31;

    dagGroup.rotation.y = elapsed * 0.12 + pointer.x * 0.35 + scrollProgress * 0.9;
    dagGroup.rotation.x = Math.sin(elapsed * 0.2) * 0.15 + pointer.y * 0.2;

    for (let i = 0; i < nodeMeshes.length; i++) {
      nodeMeshes[i].rotation.x = elapsed * 0.6 + i;
      nodeMeshes[i].rotation.y = elapsed * 0.4 + i;
    }

    camera.position.z = 7.6 + scrollProgress * 1.9;
    camera.position.y = 0.1 - scrollProgress * 0.65;
    camera.lookAt(cluster.position.x * 0.28, 0, 0);

    renderer.render(scene, camera);
  }

  function tick(now) {
    rafId = 0;
    if (!heroVisible || !userEnabled) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    renderFrame(dt);
    rafId = requestAnimationFrame(tick);
  }

  // Draw initial frame immediately and reveal canvas
  renderFrame(0.016);
  canvas.dataset.ready = "true";

  if (userEnabled) {
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  // Hook up corner 3D toggle button
  if (motionToggleBtn) {
    motionToggleBtn.setAttribute("aria-pressed", String(userEnabled));
    motionToggleBtn.addEventListener("click", () => {
      userEnabled = !userEnabled;
      motionToggleBtn.setAttribute("aria-pressed", String(userEnabled));
      const label = motionToggleBtn.querySelector("[data-motion-label]");
      if (label) label.textContent = userEnabled ? "3d on" : "3d paused";
      if (userEnabled && heroVisible && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!userEnabled && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
  }

  return { resize };
}
