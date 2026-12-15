import * as THREE from './assets/vendor/three.module.min.js';

const stageEl = document.getElementById('shirt-3d-stage');
const wrapEl = document.getElementById('shirt-3d-canvas-wrap');

if (stageEl && wrapEl) {
  initShirt3D(stageEl, wrapEl);
}

function createPedestalMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        float angle = atan(vPos.y, vPos.x);
        float blend = 0.5 + 0.5 * sin(angle * 2.0 + uTime * 1.1);
        vec3 amber = vec3(0.96, 0.62, 0.04);
        vec3 violet = vec3(0.66, 0.33, 0.97);
        vec3 col = mix(amber, violet, blend);
        float r = length(vPos);
        float ring = smoothstep(0.66, 0.72, r) * (1.0 - smoothstep(0.92, 0.98, r));
        float alpha = ring * (0.28 + 0.08 * sin(uTime * 2.0));
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

async function initShirt3D(stage, container) {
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0, 0.02, 4.35);

  function syncSize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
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

  // 4-Point Studio Lighting Rig for Black Cotton Apparel
  const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x1f1628, 1.25);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
  keyLight.position.set(2.4, 2.2, 3.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xfef3c7, 0.65);
  fillLight.position.set(-2.2, 0.8, 3.2);
  scene.add(fillLight);

  const rimAmber = new THREE.DirectionalLight(0xf59e0b, 2.35);
  rimAmber.position.set(-3.6, 1.8, -2.8);
  scene.add(rimAmber);

  const rimPurple = new THREE.DirectionalLight(0xa855f7, 2.15);
  rimPurple.position.set(3.6, 1.6, -2.8);
  scene.add(rimPurple);

  // Subtle glowing showroom pedestal ring beneath the shirt
  const pedestalMat = createPedestalMaterial();
  const pedestal = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.98, 72), pedestalMat);
  pedestal.rotation.x = -Math.PI / 2;
  pedestal.position.set(0, -1.12, 0);
  scene.add(pedestal);

  // Single 3D Shirt Group
  const shirtGroup = new THREE.Group();
  scene.add(shirtGroup);

  // Controls & Interaction State
  const btnFront = document.getElementById('shirt-btn-front');
  const btnBack = document.getElementById('shirt-btn-back');
  const btnAuto = document.getElementById('shirt-btn-auto');
  const btnZoom = document.getElementById('shirt-btn-zoom');
  const dragHintEl = document.getElementById('shirt-drag-hint');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    rotY: 0,
    rotX: 0,
    targetRotY: null,
    targetRotX: null,
    velY: 0,
    autoRotate: !prefersReducedMotion,
    zoomed: false,
    dragging: false,
    lastClientX: 0,
    lastClientY: 0,
    isReady: false,
    inViewport: true,
  };

  function updateButtonsUI() {
    if (btnAuto) btnAuto.classList.toggle('is-active', state.autoRotate);
    if (btnZoom) btnZoom.classList.toggle('is-active', state.zoomed);

    if (btnFront && btnBack) {
      const twoPi = Math.PI * 2;
      const norm = ((state.rotY % twoPi) + twoPi) % twoPi;
      const facingFront = norm < Math.PI * 0.5 || norm > Math.PI * 1.5;
      btnFront.classList.toggle('is-active', !state.autoRotate && facingFront);
      btnBack.classList.toggle('is-active', !state.autoRotate && !facingFront);
    }
  }

  function hideDragHint() {
    if (dragHintEl && !dragHintEl.classList.contains('is-hidden')) {
      dragHintEl.classList.add('is-hidden');
    }
  }

  function snapToAngle(targetAngle) {
    state.autoRotate = false;
    state.velY = 0;
    const twoPi = Math.PI * 2;
    const k = Math.round((state.rotY - targetAngle) / twoPi);
    state.targetRotY = targetAngle + k * twoPi;
    state.targetRotX = 0;
    updateButtonsUI();
    ensureAnimating();
  }

  if (btnFront) {
    btnFront.addEventListener('click', () => {
      hideDragHint();
      snapToAngle(0);
    });
  }

  if (btnBack) {
    btnBack.addEventListener('click', () => {
      hideDragHint();
      snapToAngle(Math.PI);
    });
  }

  if (btnAuto) {
    btnAuto.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate;
      if (state.autoRotate) {
        state.targetRotY = null;
        state.targetRotX = 0;
      }
      updateButtonsUI();
      ensureAnimating();
    });
  }

  if (btnZoom) {
    btnZoom.addEventListener('click', () => {
      state.zoomed = !state.zoomed;
      updateButtonsUI();
      ensureAnimating();
    });
  }

  // Pointer Drag (touch-action: pan-y preserves mobile vertical page scroll)
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    state.dragging = true;
    state.autoRotate = false;
    state.targetRotY = null;
    state.targetRotX = null;
    state.velY = 0;
    state.lastClientX = e.clientX;
    state.lastClientY = e.clientY;
    stage.classList.add('is-dragging');
    hideDragHint();
    updateButtonsUI();
    if (stage.setPointerCapture) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
    ensureAnimating();
  });

  stage.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastClientX;
    const dy = e.clientY - state.lastClientY;
    state.lastClientX = e.clientX;
    state.lastClientY = e.clientY;

    const deltaY = dx * 0.011;
    const deltaX = dy * 0.0065;
    state.rotY += deltaY;
    state.rotX = Math.max(-0.45, Math.min(0.45, state.rotX + deltaX));
    state.velY = deltaY;
    updateButtonsUI();
  });

  function stopDrag(e) {
    if (!state.dragging) return;
    state.dragging = false;
    stage.classList.remove('is-dragging');
    if (e && stage.releasePointerCapture) {
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }
  }

  stage.addEventListener('pointerup', stopDrag);
  stage.addEventListener('pointercancel', stopDrag);

  // Load Mesh + Textures
  try {
    const texLoader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    const [meshRes, atlasTex, roughTex] = await Promise.all([
      fetch('assets/shirt-mesh.json').then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} loading shirt-mesh.json`);
        return r.json();
      }),
      new Promise((resolve, reject) => {
        texLoader.load('assets/shirt-atlas.webp', resolve, undefined, reject);
      }),
      new Promise((resolve, reject) => {
        texLoader.load('assets/shirt-roughness.png', resolve, undefined, reject);
      }),
    ]);

    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = maxAniso;
    atlasTex.minFilter = THREE.LinearMipmapLinearFilter;
    atlasTex.magFilter = THREE.LinearFilter;

    roughTex.minFilter = THREE.LinearFilter;
    roughTex.magFilter = THREE.LinearFilter;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(meshRes.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(meshRes.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(meshRes.uvs, 2));
    geometry.setIndex(meshRes.indices);

    const material = new THREE.MeshStandardMaterial({
      map: atlasTex,
      roughnessMap: roughTex,
      roughness: 1.0,
      metalness: 0.05,
    });

    const shirtMesh = new THREE.Mesh(geometry, material);
    shirtGroup.add(shirtMesh);

    state.isReady = true;
    renderer.render(scene, camera);
    stage.classList.add('is-ready');
    updateButtonsUI();
  } catch (err) {
    console.error('Failed to initialize 3D shirt:', err);
    return;
  }

  // Lifecycle & Viewport Pause
  if (typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver(
      (entries) => {
        state.inViewport = entries[0].isIntersecting;
        if (state.inViewport) ensureAnimating();
        else stopAnimating();
      },
      { threshold: 0.02 }
    );
    io.observe(stage);
  }

  let rafId = null;
  let lastTime = performance.now();
  let elapsed = 0;

  function isPaused() {
    return (
      document.hidden ||
      document.body.classList.contains('peek-mode') ||
      !state.inViewport
    );
  }

  function animate(now) {
    if (isPaused()) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    if (state.targetRotY !== null) {
      const k = Math.min(1, dt * 7.5);
      state.rotY += (state.targetRotY - state.rotY) * k;
      if (state.targetRotX !== null) {
        state.rotX += (state.targetRotX - state.rotX) * k;
      }
      if (Math.abs(state.targetRotY - state.rotY) < 0.003) {
        state.rotY = state.targetRotY;
        state.targetRotY = null;
        state.targetRotX = null;
      }
    } else if (!state.dragging) {
      if (state.autoRotate) {
        state.rotY += dt * 0.65;
        state.rotX += (0 - state.rotX) * Math.min(1, dt * 3.0);
      } else if (Math.abs(state.velY) > 0.0004) {
        state.rotY += state.velY;
        state.velY *= 0.93;
      } else {
        state.velY = 0;
      }
    }

    const targetZ = state.zoomed ? 3.1 : 4.35;
    camera.position.z += (targetZ - camera.position.z) * Math.min(1, dt * 6.5);

    shirtGroup.rotation.y = state.rotY;
    shirtGroup.rotation.x = state.rotX;
    if (!prefersReducedMotion) {
      shirtGroup.position.y = Math.sin(elapsed * 1.4) * 0.025;
      pedestalMat.uniforms.uTime.value = elapsed;
    }

    renderer.render(scene, camera);

    if (
      !prefersReducedMotion ||
      state.dragging ||
      state.targetRotY !== null ||
      Math.abs(state.velY) > 0.0004 ||
      Math.abs(targetZ - camera.position.z) > 0.005
    ) {
      rafId = requestAnimationFrame(animate);
    } else {
      rafId = null;
    }
  }

  function ensureAnimating() {
    if (!state.isReady || isPaused()) return;
    if (rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  }

  function stopAnimating() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (isPaused()) stopAnimating();
    else ensureAnimating();
  });

  window.addEventListener('mafia:peekchange', () => {
    if (isPaused()) stopAnimating();
    else ensureAnimating();
  });

  ensureAnimating();
}
