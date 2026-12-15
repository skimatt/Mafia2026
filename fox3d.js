import * as THREE from './assets/vendor/three.module.min.js';

const stageEl = document.getElementById('fox-mascot-stage');
const wrapEl = document.getElementById('fox-canvas-wrap');

if (stageEl && wrapEl) {
  initCyberFox3D(stageEl, wrapEl);
}

function createSparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 251, 235, 1.0)');
  grad.addColorStop(0.35, 'rgba(251, 191, 36, 0.9)');
  grad.addColorStop(0.7, 'rgba(234, 88, 12, 0.35)');
  grad.addColorStop(1.0, 'rgba(220, 38, 38, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloMaterial(colorHex, segCount, arcFill, baseOpacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
      uSegs: { value: segCount },
      uArcFill: { value: arcFill },
      uOpacity: { value: baseOpacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uSegs;
      uniform float uArcFill;
      uniform float uOpacity;
      varying vec2 vPos;

      void main() {
        float angle = atan(vPos.y, vPos.x);
        float normAngle = (angle + 3.14159265) / 6.28318530;
        float seg = fract(normAngle * uSegs);
        float dash = smoothstep(0.0, 0.05, seg) * (1.0 - smoothstep(uArcFill - 0.05, uArcFill, seg));
        float pulse = 0.78 + 0.22 * sin(uTime * 2.4 + normAngle * 6.2831853);
        float alpha = dash * uOpacity * pulse;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

function initCyberFox3D(stage, container) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (_) {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
  camera.position.set(0, 0, 3.55);

  function syncSize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(120, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  syncSize();
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);
  } else {
    window.addEventListener('resize', syncSize, { passive: true });
  }

  // Halo + Orbiting Sparks behind Fox at z = -0.18
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0, 0.02, -0.18);
  scene.add(haloGroup);

  const outerRingMat = createHaloMaterial(0xdc2626, 4.0, 0.68, 0.38);
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.06, 1.11, 96), outerRingMat);
  haloGroup.add(outerRing);

  const innerRingMat = createHaloMaterial(0xf59e0b, 6.0, 0.56, 0.36);
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.96, 96), innerRingMat);
  haloGroup.add(innerRing);

  const sparkCount = 36;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkMeta = [];
  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4;
    const radius = 0.72 + Math.random() * 0.58;
    const z = -0.25 + (Math.random() - 0.5) * 0.45;
    sparkPos[i * 3] = Math.cos(angle) * radius;
    sparkPos[i * 3 + 1] = Math.sin(angle) * radius;
    sparkPos[i * 3 + 2] = z;
    sparkMeta.push({
      angle,
      radius,
      speed: (0.18 + Math.random() * 0.32) * (i % 2 === 0 ? 1 : -1),
      bobPhase: Math.random() * Math.PI * 2,
      z,
    });
  }

  const sparkGeom = new THREE.BufferGeometry();
  sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.095,
    map: createSparkTexture(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeom, sparkMat);
  scene.add(sparks);

  // Fox Head Group
  const foxGroup = new THREE.Group();
  scene.add(foxGroup);

  const uniforms = {
    uAlbedo: { value: null },
    uDepth: { value: null },
    uMasks: { value: null },
    uTime: { value: 0 },
    uBlink: { value: 0 },
    uEyeBoost: { value: 0 },
    uEarL: { value: 0 },
    uEarR: { value: 0 },
    uJaw: { value: 0 },
    uRoar: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  };

  const foxMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms,
    vertexShader: /* glsl */ `
      uniform sampler2D uDepth;
      uniform float uTime;
      uniform float uEarL;
      uniform float uEarR;
      uniform float uJaw;
      uniform float uRoar;

      varying vec2 vUv;
      varying float vDepth;

      vec2 rotateAround(vec2 p, vec2 pivot, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        vec2 d = p - pivot;
        return pivot + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
      }

      void main() {
        vUv = uv;
        float depth = texture2D(uDepth, uv).r;
        vDepth = depth;

        vec3 pos = position;

        // True 3D sculpted depth displacement
        pos.z += depth * 0.46;

        // Left & Right Ear Twitch Rig
        float wEarL = smoothstep(0.56, 0.72, uv.y) * (1.0 - smoothstep(0.30, 0.46, uv.x));
        float wEarR = smoothstep(0.56, 0.72, uv.y) * smoothstep(0.54, 0.70, uv.x);
        if (wEarL > 0.001) {
          vec2 pL = rotateAround(pos.xy, vec2(-0.34, 0.13), uEarL * wEarL);
          pos.xy = pL;
          pos.z += uEarL * wEarL * 0.14;
        }
        if (wEarR > 0.001) {
          vec2 pR = rotateAround(pos.xy, vec2(0.34, 0.13), -uEarR * wEarR);
          pos.xy = pR;
          pos.z += uEarR * wEarR * 0.14;
        }

        // Breathing, Upper Snout Lift & Wide Roar Jaw Articulation
        float breathe = sin(uTime * 2.2) * 0.012;
        pos.z += breathe * depth;

        float wUpperSnout = smoothstep(0.24, 0.36, uv.y) * (1.0 - smoothstep(0.42, 0.56, uv.y)) * (1.0 - smoothstep(0.10, 0.24, abs(uv.x - 0.5)));
        pos.y += wUpperSnout * uRoar * 0.032;
        pos.z += wUpperSnout * uRoar * 0.035;

        float wJaw = (1.0 - smoothstep(0.06, 0.33, uv.y)) * (1.0 - smoothstep(0.10, 0.25, abs(uv.x - 0.5)));
        pos.y -= wJaw * (0.016 * (0.5 + 0.5 * sin(uTime * 2.2)) + uJaw * 0.135);
        pos.z += wJaw * uJaw * 0.065;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAlbedo;
      uniform sampler2D uDepth;
      uniform sampler2D uMasks;
      uniform float uTime;
      uniform float uBlink;
      uniform float uEyeBoost;
      uniform float uRoar;
      uniform vec2 uPointer;

      varying vec2 vUv;
      varying float vDepth;

      void main() {
        vec4 tex = texture2D(uAlbedo, vUv);
        if (tex.a < 0.02) discard;

        vec3 masks = texture2D(uMasks, vUv).rgb;
        vec3 color = tex.rgb;

        // Compute 3D surface normal from depth map
        float texel = 1.0 / 512.0;
        float dL = texture2D(uDepth, vUv - vec2(texel, 0.0)).r;
        float dR = texture2D(uDepth, vUv + vec2(texel, 0.0)).r;
        float dD = texture2D(uDepth, vUv - vec2(0.0, texel)).r;
        float dU = texture2D(uDepth, vUv + vec2(0.0, texel)).r;
        vec3 normal = normalize(vec3((dL - dR) * 3.4, (dD - dU) * 3.4, 1.0));

        // Dynamic metallic armor specular & bonfire rim light
        vec3 lightDir = normalize(vec3(uPointer.x * 0.9 + sin(uTime * 0.9) * 0.35, uPointer.y * 0.6 + 0.55, 1.0));
        vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
        vec3 halfVec = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 26.0);
        float armorSheen = 0.25 + masks.b * 0.9;
        color += vec3(1.0, 0.72, 0.36) * spec * 0.28 * armorSheen;

        // Warm bonfire under-glow rim
        float rim = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.3);
        float bottomMask = 1.0 - smoothstep(0.15, 0.85, vUv.y);
        color += vec3(0.95, 0.32, 0.06) * rim * bottomMask * 0.22;

        // Realistic Angled Mecha Eye Blink & Optical Power Surge
        if (masks.r > 0.08) {
          float eyeWeight = smoothstep(0.08, 0.55, masks.r);
          float slitDist = masks.g;
          // Threshold rises from 0.08 to 0.98 as uBlink moves 0 -> 1
          float thresh = mix(0.04, 0.98, uBlink);
          float lidClose = smoothstep(thresh - 0.10, thresh + 0.05, slitDist);
          // 1.0 = eye open, 0.0 = eyelid closed
          float openFactor = mix(1.0, lidClose, step(0.01, uBlink));

          // Subtle idle optical pulse + post-blink power surge
          float idlePulse = 0.08 + 0.07 * sin(uTime * 3.2);
          vec3 openEyeColor = color + vec3(1.0, 0.78, 0.18) * (idlePulse + uEyeBoost * 0.65) * eyeWeight;

          // Dark armored crimson-metal eyelid with razor ember seam just before full shut
          vec3 lidColor = vec3(0.11, 0.02, 0.02) + vec3(0.28, 0.04, 0.03) * max(dot(normal, lightDir), 0.0);
          float emberSeam = smoothstep(0.0, 0.12, slitDist) * (1.0 - smoothstep(0.12, 0.26, slitDist)) * (1.0 - smoothstep(0.92, 1.0, uBlink));
          lidColor += vec3(1.0, 0.45, 0.05) * emberSeam * 0.35;

          color = mix(color, mix(lidColor, openEyeColor, openFactor), eyeWeight);
        }

        // Forehead mini-fox hologram & inner-ear cyber circuit wave
        if (masks.b > 0.45) {
          float circuitMask = smoothstep(0.45, 0.72, masks.b);
          float wave = 0.5 + 0.5 * sin(vUv.y * 18.0 - uTime * 4.2);
          float boost = 0.16 + 0.26 * wave + uEyeBoost * 0.42;
          color += vec3(1.0, 0.66, 0.16) * circuitMask * boost;
        }

        // Open-mouth plasma roar glow inside dark mouth cavity when roaring
        if (uRoar > 0.05) {
          float mouthY = smoothstep(0.11, 0.17, vUv.y) * (1.0 - smoothstep(0.21, 0.28, vUv.y));
          float mouthX = 1.0 - smoothstep(0.05, 0.13, abs(vUv.x - 0.5));
          float darkMouth = 1.0 - smoothstep(0.08, 0.26, max(tex.r, max(tex.g, tex.b)));
          float plasma = mouthY * mouthX * darkMouth * uRoar;
          float flicker = 0.78 + 0.22 * sin(uTime * 42.0);
          color += vec3(1.0, 0.42, 0.06) * plasma * 1.35 * flicker;
          color += vec3(1.0, 0.88, 0.35) * pow(plasma, 2.0) * 0.9 * flicker;
        }

        gl_FragColor = vec4(color, tex.a);
      }
    `,
  });

  const foxMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15, 96, 96), foxMaterial);
  foxGroup.add(foxMesh);

  // Expanding 3D Sonic Shockwave Rings for Roar Effect
  const shockwaves = [];
  for (let i = 0; i < 3; i++) {
    const swMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xf59e0b : 0xef4444,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const swMesh = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.65, 64), swMat);
    swMesh.position.set(0, -0.18, 0.25);
    swMesh.visible = false;
    scene.add(swMesh);
    shockwaves.push({ mesh: swMesh, mat: swMat, age: -1, delay: i * 0.22 });
  }

  // Layered Mastered Cyber-Wolf Roar Audio + Web Audio Sub-Bass Punch Fallback
  const roarSample = new Audio('assets/Music/wolf-roar.mp3');
  roarSample.preload = 'auto';
  roarSample.volume = 0.95;

  let audioCtx = null;
  let noiseBuffer = null;
  let lastRoarAudioAt = 0;
  let duckRestoreTimer = null;

  function makeDistortionCurve(amount = 28) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function playSynthFallback() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;

    try {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const t = audioCtx.currentTime;
      const dur = 2.0;

      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, t);
      comp.ratio.setValueAtTime(6, t);
      comp.connect(audioCtx.destination);

      const master = audioCtx.createGain();
      master.gain.setValueAtTime(0.001, t);
      master.gain.exponentialRampToValueAtTime(0.75, t + 0.08);
      master.gain.setValueAtTime(0.7, t + 1.15);
      master.gain.exponentialRampToValueAtTime(0.001, t + dur);
      master.connect(comp);

      const drive = audioCtx.createWaveShaper();
      drive.curve = makeDistortionCurve(32);
      drive.oversample = '2x';
      drive.connect(master);

      const growlFilter = audioCtx.createBiquadFilter();
      growlFilter.type = 'bandpass';
      growlFilter.frequency.setValueAtTime(220, t);
      growlFilter.frequency.exponentialRampToValueAtTime(760, t + 0.28);
      growlFilter.frequency.exponentialRampToValueAtTime(190, t + dur);
      growlFilter.Q.setValueAtTime(2.6, t);
      growlFilter.connect(drive);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(88, t);
      osc1.frequency.exponentialRampToValueAtTime(155, t + 0.24);
      osc1.frequency.exponentialRampToValueAtTime(64, t + dur);
      osc1.connect(growlFilter);

      const oscSub = audioCtx.createOscillator();
      oscSub.type = 'sawtooth';
      oscSub.frequency.setValueAtTime(44, t);
      oscSub.frequency.exponentialRampToValueAtTime(78, t + 0.24);
      oscSub.frequency.exponentialRampToValueAtTime(36, t + dur);
      const subGain = audioCtx.createGain();
      subGain.gain.setValueAtTime(0.65, t);
      oscSub.connect(subGain);
      subGain.connect(drive);

      if (!noiseBuffer) {
        noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 2.1, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuffer;
      const noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(480, t);
      noiseFilter.frequency.exponentialRampToValueAtTime(1150, t + 0.3);
      noiseFilter.frequency.exponentialRampToValueAtTime(260, t + dur);
      noiseFilter.Q.setValueAtTime(1.5, t);
      const noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.01, t);
      noiseGain.gain.linearRampToValueAtTime(0.45, t + 0.12);
      noiseGain.gain.exponentialRampToValueAtTime(0.005, t + dur);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);

      osc1.start(t);
      oscSub.start(t);
      noise.start(t);
      osc1.stop(t + dur);
      oscSub.stop(t + dur);
      noise.stop(t + dur);
    } catch (_) {
      // Ignore Web Audio errors on restricted devices
    }
  }

  function playCyberWolfRoar() {
    const nowPerf = performance.now();
    if (nowPerf - lastRoarAudioAt < 380) return;
    lastRoarAudioAt = nowPerf;

    // Duck background music briefly during the 2.45s roar if playing
    const bgMusic = document.getElementById('bg-music');
    if (bgMusic && !bgMusic.paused) {
      bgMusic.volume = 0.1;
      clearTimeout(duckRestoreTimer);
      duckRestoreTimer = setTimeout(() => {
        if (bgMusic) bgMusic.volume = 0.38;
      }, 2450);
    }

    try {
      roarSample.currentTime = 0;
      const p = roarSample.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => playSynthFallback());
      }
    } catch (_) {
      playSynthFallback();
    }
  }

  // Load 3 aligned textures via LoadingManager
  const manager = new THREE.LoadingManager();
  let texturesLoaded = false;

  const loader = new THREE.TextureLoader(manager);
  const albedoTex = loader.load('assets/fox-albedo.webp');
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.minFilter = THREE.LinearMipmapLinearFilter;
  albedoTex.magFilter = THREE.LinearFilter;

  const depthTex = loader.load('assets/fox-depth.png');
  depthTex.minFilter = THREE.LinearFilter;
  depthTex.magFilter = THREE.LinearFilter;

  const masksTex = loader.load('assets/fox-masks.png');
  masksTex.minFilter = THREE.LinearFilter;
  masksTex.magFilter = THREE.LinearFilter;

  uniforms.uAlbedo.value = albedoTex;
  uniforms.uDepth.value = depthTex;
  uniforms.uMasks.value = masksTex;

  manager.onLoad = () => {
    texturesLoaded = true;
    renderer.render(scene, camera);
    stage.classList.add('is-webgl-ready');
  };

  // Pointer tracking
  const pointerTarget = { x: 0, y: 0, activeUntil: 0 };
  const pointerCurrent = { x: 0, y: 0 };

  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
      pointerTarget.activeUntil = performance.now() + 2600;
    },
    { passive: true }
  );

  // Blink, Ear Twitch & Awaken State
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nowMs = performance.now();
  const roarHintEl = document.getElementById('fox-roar-hint');
  const roarHintTextEl = document.getElementById('fox-roar-hint-text');

  const state = {
    blinkPhase: -1, // -1 = idle, >=0 = animating blink(s)
    blinkQueue: 0,
    nextBlinkAt: nowMs + 1800,
    eyeBoost: 0.12,
    earLTarget: 0,
    earRTarget: 0,
    earLVal: 0,
    earRVal: 0,
    nextEarAt: nowMs + 1400,
    jawTarget: 0,
    jawVal: 0,
    awakenBoost: 0,
    nodTarget: 0,
    nodVal: 0,
    roarTime: -1,
    roarDuration: 2.15,
    roarVal: 0,
  };

  function triggerBlink(doubleChance = true) {
    state.blinkPhase = 0;
    state.blinkQueue = doubleChance && Math.random() < 0.28 ? 1 : 0;
  }

  function triggerRoar() {
    playCyberWolfRoar();
    state.blinkPhase = 0;
    state.blinkQueue = 0;
    state.eyeBoost = 1.95;
    state.awakenBoost = 1.45;
    state.roarTime = 0;
    state.nextBlinkAt = performance.now() + 3400;

    shockwaves.forEach((sw) => {
      sw.age = -sw.delay;
      sw.mesh.visible = false;
      sw.mat.opacity = 0;
    });

    stage.classList.add('is-roaring');
    if (roarHintTextEl) roarHintTextEl.textContent = 'ROAAAR!';
    if (roarHintEl) roarHintEl.classList.add('is-roaring');

    if (prefersReducedMotion && texturesLoaded) {
      renderer.render(scene, camera);
      setTimeout(() => {
        stage.classList.remove('is-roaring');
        if (roarHintTextEl) roarHintTextEl.textContent = 'Klik serigala untuk mengaung';
        if (roarHintEl) roarHintEl.classList.remove('is-roaring');
      }, 900);
    }
  }

  stage.addEventListener('click', triggerRoar);
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerRoar();
    }
  });

  // Animation loop with visibility, viewport & peek-mode pause
  let rafId = null;
  let lastTime = performance.now();
  let elapsedSec = 0;
  let inViewport = true;

  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0].isIntersecting;
        if (inViewport) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(stage);
  }

  function isPaused() {
    return document.hidden || document.body.classList.contains('peek-mode') || !inViewport;
  }

  function frame(now) {
    if (isPaused()) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!prefersReducedMotion) {
      elapsedSec += dt;

      // 1. Blink Scheduler (160ms crisp close-open)
      if (state.blinkPhase < 0 && now >= state.nextBlinkAt) {
        triggerBlink(true);
        state.nextBlinkAt = now + 2500 + Math.random() * 2300;
      }

      let blinkVal = 0;
      if (state.blinkPhase >= 0) {
        state.blinkPhase += dt / 0.16;
        if (state.blinkPhase >= 1) {
          if (state.blinkQueue > 0) {
            state.blinkQueue -= 1;
            state.blinkPhase = 0;
          } else {
            state.blinkPhase = -1;
            state.eyeBoost = Math.max(state.eyeBoost, 0.72);
          }
        } else {
          // Smooth bell curve 0 -> 1 -> 0
          blinkVal = Math.sin(state.blinkPhase * Math.PI);
        }
      }

      // 2. Asymmetric Robotic Ear Twitch Scheduler
      if (now >= state.nextEarAt) {
        const amt = 0.045 + Math.random() * 0.03;
        const pick = Math.random();
        if (pick < 0.4) state.earLTarget = amt;
        else if (pick < 0.8) state.earRTarget = amt;
        else {
          state.earLTarget = amt;
          state.earRTarget = amt;
        }
        state.nextEarAt = now + 2200 + Math.random() * 2300;
        setTimeout(() => {
          state.earLTarget = 0;
          state.earRTarget = 0;
        }, 150);
      }

      // 3. Roar Envelope & Shockwaves
      let roarEnv = 0;
      let roarShakeX = 0;
      let roarShakeY = 0;
      if (state.roarTime >= 0) {
        state.roarTime += dt;
        const tNorm = state.roarTime / state.roarDuration;
        if (tNorm >= 1) {
          state.roarTime = -1;
          state.earLTarget = 0;
          state.earRTarget = 0;
          state.jawTarget = 0;
          state.nodTarget = 0;
          stage.classList.remove('is-roaring');
          if (roarHintTextEl) roarHintTextEl.textContent = 'Klik serigala untuk mengaung';
          if (roarHintEl) roarHintEl.classList.remove('is-roaring');
        } else {
          // Fast attack (0..0.14), loud sustain (0.14..0.72), smooth close (0.72..1.0)
          if (tNorm < 0.14) {
            roarEnv = tNorm / 0.14;
          } else if (tNorm < 0.72) {
            roarEnv = 1.0;
          } else {
            roarEnv = 1.0 - (tNorm - 0.72) / 0.28;
          }
          roarEnv = Math.max(0, Math.min(1, roarEnv));
          const tremor = Math.sin(elapsedSec * 56) * 0.11 * roarEnv;
          state.jawTarget = roarEnv * 1.45 + tremor;
          state.earLTarget = 0.11 * roarEnv;
          state.earRTarget = 0.11 * roarEnv;
          state.nodTarget = -0.22 * roarEnv;
          roarShakeX = Math.sin(elapsedSec * 62) * 0.024 * roarEnv;
          roarShakeY = Math.cos(elapsedSec * 48) * 0.018 * roarEnv;
        }
      }
      state.roarVal += (roarEnv - state.roarVal) * Math.min(1, dt * 20);

      for (let i = 0; i < shockwaves.length; i++) {
        const sw = shockwaves[i];
        if (sw.age >= -0.5) {
          sw.age += dt;
          if (sw.age >= 0 && sw.age < 0.85) {
            const p = sw.age / 0.85;
            sw.mesh.visible = true;
            const s = 0.55 + p * 1.85;
            sw.mesh.scale.set(s, s, 1);
            sw.mat.opacity = (1 - p) * (1 - p) * 0.75;
          } else if (sw.age >= 0.85) {
            sw.mesh.visible = false;
            sw.mat.opacity = 0;
            sw.age = -1;
          }
        }
      }

      // Decay & smooth spring interpolations
      state.eyeBoost = Math.max(0, state.eyeBoost - dt * 1.15);
      state.awakenBoost = Math.max(0, state.awakenBoost - dt * 0.95);
      state.earLVal += (state.earLTarget - state.earLVal) * Math.min(1, dt * 18);
      state.earRVal += (state.earRTarget - state.earRVal) * Math.min(1, dt * 18);
      state.jawVal += (state.jawTarget - state.jawVal) * Math.min(1, dt * 16);
      state.nodVal += (state.nodTarget - state.nodVal) * Math.min(1, dt * 14);

      // 4. Organic Head Tracking + Idle Prowl Motion + Roar Lunge
      const pointerActive = now < pointerTarget.activeUntil ? 1.0 : 0.0;
      const idleScanX = Math.sin(elapsedSec * 0.85) * 0.42 + Math.sin(elapsedSec * 1.9) * 0.14;
      const idleScanY = Math.cos(elapsedSec * 0.65) * 0.25;

      const targetX = THREE.MathUtils.lerp(idleScanX, pointerTarget.x, pointerActive * 0.82);
      const targetY = THREE.MathUtils.lerp(idleScanY, pointerTarget.y, pointerActive * 0.82);

      pointerCurrent.x += (targetX - pointerCurrent.x) * Math.min(1, dt * 5.2);
      pointerCurrent.y += (targetY - pointerCurrent.y) * Math.min(1, dt * 5.2);

      foxGroup.rotation.y = pointerCurrent.x * 0.28 * (1 - state.roarVal * 0.6);
      foxGroup.rotation.x = -pointerCurrent.y * 0.16 + state.nodVal;
      foxGroup.rotation.z = -pointerCurrent.x * 0.045 + Math.sin(elapsedSec * 1.1) * 0.015;
      foxGroup.position.x = roarShakeX;
      foxGroup.position.y = Math.sin(elapsedSec * 1.8) * 0.042 + roarShakeY;
      foxGroup.position.z = state.awakenBoost * 0.18 + state.roarVal * 0.12;

      // 5. Halo Rings & Orbiting 3D Sparks
      const spinMult = 1.0 + state.awakenBoost * 2.8;
      outerRing.rotation.z += dt * 0.24 * spinMult;
      innerRing.rotation.z -= dt * 0.36 * spinMult;
      outerRingMat.uniforms.uTime.value = elapsedSec;
      innerRingMat.uniforms.uTime.value = elapsedSec;

      const posAttr = sparkGeom.getAttribute('position');
      for (let i = 0; i < sparkCount; i++) {
        const m = sparkMeta[i];
        m.angle += dt * m.speed * spinMult;
        const r = m.radius + Math.sin(elapsedSec * 1.6 + m.bobPhase) * 0.05 + state.roarVal * 0.16;
        posAttr.setXYZ(
          i,
          Math.cos(m.angle) * r,
          Math.sin(m.angle) * r + Math.sin(elapsedSec * 2.1 + m.bobPhase) * 0.04,
          m.z
        );
      }
      posAttr.needsUpdate = true;

      uniforms.uTime.value = elapsedSec;
      uniforms.uBlink.value = blinkVal;
      uniforms.uEyeBoost.value = state.eyeBoost;
      uniforms.uEarL.value = state.earLVal;
      uniforms.uEarR.value = state.earRVal;
      uniforms.uJaw.value = state.jawVal;
      uniforms.uRoar.value = state.roarVal;
      uniforms.uPointer.value.set(pointerCurrent.x, pointerCurrent.y);
    }

    if (texturesLoaded) {
      renderer.render(scene, camera);
    }

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function startLoop() {
    if (isPaused()) return;
    if (rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(frame);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (isPaused()) stopLoop();
    else startLoop();
  });

  window.addEventListener('mafia:peekchange', () => {
    if (isPaused()) stopLoop();
    else startLoop();
  });

  startLoop();
}
