const DEFAULT_MODEL_URL = '/assets/count-the-cubes/model.json';

const PALETTE = {
  lit: {
    top: '#f5c71a',
    front: '#daad10',
    back: '#ac8408',
    left: '#be920a',
    right: '#cc9e0c',
    stroke: '#322606',
  },
  dim: {
    top: '#78621d',
    front: '#5e4c14',
    back: '#47390e',
    left: '#524211',
    right: '#665317',
    stroke: '#261e07',
  },
};

const FACES = [
  { key: 'top', n: [0, 0, 1], idx: [4, 5, 6, 7] },
  { key: 'front', n: [0, 1, 0], idx: [3, 2, 6, 7] },
  { key: 'back', n: [0, -1, 0], idx: [0, 1, 5, 4] },
  { key: 'left', n: [-1, 0, 0], idx: [0, 3, 7, 4] },
  { key: 'right', n: [1, 0, 0], idx: [1, 2, 6, 5] },
];

function buildExposedFaces(cubes) {
  const occupied = new Set(cubes.map(c => `${c.r},${c.c},${c.z}`));
  const quads = [];
  for (const cube of cubes) {
    const { r, c, z, x, y, group } = cube;
    const pts = [
      [x - 0.5, y - 0.5, z],
      [x + 0.5, y - 0.5, z],
      [x + 0.5, y + 0.5, z],
      [x - 0.5, y + 0.5, z],
      [x - 0.5, y - 0.5, z + 1],
      [x + 0.5, y - 0.5, z + 1],
      [x + 0.5, y + 0.5, z + 1],
      [x - 0.5, y + 0.5, z + 1],
    ];
    for (const f of FACES) {
      const [nx, ny, nz] = f.n;
      if (occupied.has(`${r + ny},${c + nx},${z + nz}`)) continue;
      const verts = f.idx.map(i => pts[i]);
      const center = [
        (verts[0][0] + verts[2][0]) * 0.5,
        (verts[0][1] + verts[2][1]) * 0.5,
        (verts[0][2] + verts[2][2]) * 0.5,
      ];
      quads.push({ key: f.key, n: f.n, verts, center, group });
    }
  }
  return quads;
}

export async function mountCubeViewer(container, options = {}) {
  const modelUrl = options.modelUrl ?? DEFAULT_MODEL_URL;
  const response = await fetch(modelUrl);
  if (!response.ok) throw new Error(`Failed to load ${modelUrl}: ${response.status}`);
  const model = await response.json();
  return renderCubeViewer(container, model, options);
}

export function renderCubeViewer(container, model, options = {}) {
  const quads = buildExposedFaces(model.cubes);

  let yaw = (options.yawDeg ?? 45) * Math.PI / 180;
  let pitch = (options.pitchDeg ?? 32) * Math.PI / 180;
  let autoRotate = options.autoRotate ?? true;
  let highlight = 'all';

  container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'cube-rotator';
  root.style.cssText = 'display:grid;gap:8px;max-width:520px;';

  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '큐브 세기 입체 모형');
  canvas.style.cssText = 'width:100%;aspect-ratio:4/3;background:#181c22;border:1px solid #303844;border-radius:6px;cursor:grab;touch-action:none;display:block;';
  root.appendChild(canvas);

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;';
  const buttons = [
    ['all', '전체 360'],
    ['base', '10×10×2 = 200'],
    ['triangles', '(2+4+6+8)×4 = 80'],
    ['diagonals', '(10+10)×4 = 80'],
  ];
  for (const [key, label] of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.dataset.group = key;
    btn.style.cssText = 'padding:4px 8px;border:1px solid #3c4654;background:#222831;color:#e2e8f0;border-radius:4px;cursor:pointer;';
    btn.addEventListener('click', () => {
      highlight = key;
      draw();
    });
    controls.appendChild(btn);
  }

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.textContent = autoRotate ? '회전 일시정지' : '자동 회전';
  toggleBtn.style.cssText = 'margin-left:auto;padding:4px 8px;border:1px solid #3c4654;background:#222831;color:#f5c71a;border-radius:4px;cursor:pointer;';
  toggleBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    toggleBtn.textContent = autoRotate ? '회전 일시정지' : '자동 회전';
  });
  controls.appendChild(toggleBtn);
  if (options.controls !== false) root.appendChild(controls);
  container.appendChild(root);

  const ctx = canvas.getContext('2d');
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw -= dx * 0.01;
    pitch = Math.max(0.08, Math.min(1.45, pitch + dy * 0.01));
    draw();
  });
  const endDrag = () => {
    dragging = false;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, canvas.clientWidth || 480);
    const h = Math.round(w * 0.75);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const scale = w * 0.052;
    const cx = w * 0.5;
    const cy = h * 0.62;

    const visible = [];
    for (const q of quads) {
      const [nx, ny, nz] = q.n;
      const rny = nx * sinY + ny * cosY;
      const facing = rny * cosP + nz * sinP;
      if (facing <= 1e-4) continue;
      const [mx, my, mz] = q.center;
      const rmy = mx * sinY + my * cosY;
      const depth = rmy * cosP + (mz - 2.5) * sinP;
      visible.push({ q, depth });
    }
    visible.sort((a, b) => a.depth - b.depth);

    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    for (const { q } of visible) {
      const pal = highlight === 'all' || q.group === highlight ? PALETTE.lit : PALETTE.dim;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const [vx, vy, vz] = q.verts[i];
        const rx = vx * cosY - vy * sinY;
        const ry = vx * sinY + vy * cosY;
        const sx = cx + rx * scale;
        const sy = cy + (ry * sinP - vz * cosP) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = pal[q.key];
      ctx.strokeStyle = pal.stroke;
      ctx.fill();
      ctx.stroke();
    }
  }

  let rafId = 0;
  let lastTs = performance.now();
  function tick(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (autoRotate && !dragging) {
      yaw += dt * 0.45;
      draw();
    }
    rafId = requestAnimationFrame(tick);
  }
  draw();
  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      root.remove();
    },
    setHighlight(group) {
      highlight = group;
      draw();
    },
  };
}
