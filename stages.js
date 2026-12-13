/* 45°躺平 — 四页专属常驻硬核互动动画引擎（零外部依赖，按当前激活页签智能启停，后台页 0 CPU 占用）
 *
 * 1. 首页 (home)  : 实时 45° 斜抛重力弹道光子流与落点火花实验室 (#homeBallisticCanvas)
 * 2. 作品 (apps)  : 可 360° 拖拽的 3D 全息投影展台 — Renewly 全息手机 / 4D 超立方体 (#worksHoloCanvas)
 * 3. 随笔 (notes) : 可磁吸交互的脑电波神经元知识拓扑星图 (#notesNeuralCanvas)
 * 4. 关于 (about) : 可 360° 拖拽与点击信标的 3D 斐波那契极客脑洞星球 (#aboutPlanetCanvas)
 */

(() => {
  const htmlEl = document.documentElement;
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (!document.getElementById("homeBallisticCanvas")) return;

  function isLightTheme() {
    return htmlEl.getAttribute("data-theme") === "light";
  }

  function setupHiDPICanvas(canvas) {
    if (!canvas) return null;
    const host = canvas.parentElement || canvas;
    const w = Math.max(1, Math.floor(host.clientWidth));
    const h = Math.max(1, Math.floor(host.clientHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function project3D(x, y, z, cx, cy, fov = 360) {
    const scale = fov / Math.max(60, fov + z);
    return {
      x: cx + x * scale,
      y: cy + y * scale,
      scale,
      z
    };
  }

  function rotateX(p, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }

  function rotateY(p, a) {
    const c = Math.cos(a);
    const s = Math.sin(a);
    return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
  }

  let activeTab = document.querySelector(".view-panel.active")?.getAttribute("data-tab-panel") || "home";

  // =========================================================================
  // Stage 1: 首页 — 45° 斜抛弹道光子流与火花实验室
  // =========================================================================
  const homeCanvas = document.getElementById("homeBallisticCanvas");
  let currentAngleDeg = Number(document.getElementById("angleSlider")?.value || 45);
  const photons = [];
  const sparks = [];
  let spawnTick = 0;

  function stepHomeStage() {
    const info = setupHiDPICanvas(homeCanvas);
    if (!info) return;
    const { ctx, w, h } = info;
    ctx.clearRect(0, 0, w, h);
    if (prefersReducedMotion) return;

    const light = isLightTheme();
    const startX = w * 0.125;
    const baseY = h * 0.835;
    const rad = (currentAngleDeg * Math.PI) / 180;
    const overclock = currentAngleDeg >= 78;

    // 定期发射弹道光子（与 SVG 抛物线精确同轨）
    spawnTick++;
    if (spawnTick % 16 === 0 && photons.length < 14) {
      const speed = Math.sqrt(Math.max(12, w * 0.71) * 0.22);
      photons.push({
        x: startX,
        y: baseY,
        vx: speed * Math.cos(rad),
        vy: -speed * Math.sin(rad),
        gravity: 0.22,
        trail: [],
        color: overclock ? "#f87171" : (Math.random() < 0.5 ? "#facc15" : "#2dd4bf")
      });
    }

    // 更新并绘制光子彗尾
    for (let i = photons.length - 1; i >= 0; i--) {
      const p = photons[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 12) p.trail.shift();

      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;

      if (p.trail.length > 1) {
        for (let t = 1; t < p.trail.length; t++) {
          const alpha = (t / p.trail.length) * (light ? 0.65 : 0.8);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.2 + (t / p.trail.length) * 1.6;
          ctx.beginPath();
          ctx.moveTo(p.trail[t - 1].x, p.trail[t - 1].y);
          ctx.lineTo(p.trail[t].x, p.trail[t].y);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // 落地溅射火花
      if (p.y >= baseY && p.vy > 0) {
        for (let s = 0; s < 6; s++) {
          sparks.push({
            x: p.x,
            y: baseY,
            vx: (Math.random() - 0.5) * 2.8,
            vy: -0.8 - Math.random() * 2.2,
            life: 1,
            color: p.color
          });
        }
        photons.splice(i, 1);
      } else if (p.x > w + 20 || p.y > h + 20) {
        photons.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.14;
      sp.life -= 0.05;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = sp.life;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener("site:angle-change", (e) => {
    currentAngleDeg = Number(e.detail?.angle ?? 45);
  });

  // =========================================================================
  // Stage 2: 作品页 — 3D 全息投影展台 (Renewly 全息手机 / 4D 超立方体 Tesseract)
  // =========================================================================
  const holoCanvas = document.getElementById("worksHoloCanvas");
  const holoTitleEl = document.getElementById("holoStageTitle");
  const holoPauseBtn = document.getElementById("holoPauseBtn");
  const holoResetBtn = document.getElementById("holoResetBtn");

  let activeWork = "renewly";
  let holoPaused = false;
  let holoRotX = -0.24;
  let holoRotY = 0.48;
  let holoVelX = 0;
  let holoVelY = 0;
  let holoDragging = false;
  let holoLastPos = { x: 0, y: 0 };
  let holoTime = 0;

  // 4D 超立方体 16 顶点与 32 条棱
  const tesseractVerts = [];
  for (let i = 0; i < 16; i++) {
    tesseractVerts.push([
      (i & 1) ? 1 : -1,
      (i & 2) ? 1 : -1,
      (i & 4) ? 1 : -1,
      (i & 8) ? 1 : -1
    ]);
  }
  const tesseractEdges = [];
  for (let i = 0; i < 16; i++) {
    for (let j = i + 1; j < 16; j++) {
      const diff = i ^ j;
      if ((diff & (diff - 1)) === 0) tesseractEdges.push([i, j]);
    }
  }

  if (holoCanvas) {
    holoCanvas.addEventListener("pointerdown", (e) => {
      holoDragging = true;
      holoLastPos = { x: e.clientX, y: e.clientY };
      holoCanvas.setPointerCapture?.(e.pointerId);
    });
    holoCanvas.addEventListener("pointermove", (e) => {
      if (!holoDragging) return;
      const dx = e.clientX - holoLastPos.x;
      const dy = e.clientY - holoLastPos.y;
      holoRotY += dx * 0.011;
      holoRotX = Math.max(-1.2, Math.min(1.2, holoRotX + dy * 0.011));
      holoVelY = dx * 0.002;
      holoVelX = dy * 0.002;
      holoLastPos = { x: e.clientX, y: e.clientY };
    });
    const endDrag = () => { holoDragging = false; };
    holoCanvas.addEventListener("pointerup", endDrag);
    holoCanvas.addEventListener("pointercancel", endDrag);
  }

  holoPauseBtn?.addEventListener("click", () => {
    holoPaused = !holoPaused;
    holoPauseBtn.setAttribute("aria-pressed", String(holoPaused));
    holoPauseBtn.textContent = holoPaused ? "▶ 继续" : "Ⅱ 暂停";
  });

  holoResetBtn?.addEventListener("click", () => {
    holoRotX = -0.24;
    holoRotY = 0.48;
    holoVelX = 0;
    holoVelY = 0;
  });

  window.addEventListener("site:work-change", (e) => {
    activeWork = e.detail?.work || "renewly";
    if (holoTitleEl) {
      holoTitleEl.textContent = activeWork === "renewly"
        ? "OBJECT 01 · RENEWLY 3D"
        : "OBJECT 02 · 4D TESSERACT";
    }
  });

  function transformHoloPoint(x, y, z, cx, cy) {
    const p1 = rotateY({ x, y, z }, holoRotY);
    const p2 = rotateX(p1, holoRotX);
    return project3D(p2.x, p2.y, p2.z, cx, cy, 380);
  }

  function drawPoly3D(ctx, pts3d, cx, cy, stroke, fill) {
    const proj = pts3d.map((p) => transformHoloPoint(p[0], p[1], p[2], cx, cy));
    ctx.beginPath();
    proj.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function stepWorksHoloStage() {
    const info = setupHiDPICanvas(holoCanvas);
    if (!info) return;
    const { ctx, w, h } = info;
    ctx.clearRect(0, 0, w, h);

    if (!holoDragging && !holoPaused && !prefersReducedMotion) {
      holoRotY += 0.011 + holoVelY;
      holoRotX += holoVelX;
      holoVelX *= 0.94;
      holoVelY *= 0.94;
      holoTime += 0.03;
    }

    const light = isLightTheme();
    const cx = w * 0.5;
    const cy = h * 0.52;

    // 底部全息投影基座光环
    ctx.save();
    ctx.strokeStyle = light ? "rgba(13, 148, 136, 0.25)" : "rgba(45, 212, 191, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, h - 26, 74, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (activeWork === "renewly") {
      // 3D 全息 iPhone 机身 + 悬浮订阅卡片 + 双轨符号星环
      const pw = 46;
      const ph = 86;
      const pd = 7;
      const front = [[-pw, -ph, -pd], [pw, -ph, -pd], [pw, ph, -pd], [-pw, ph, -pd]];
      const back = [[-pw, -ph, pd], [pw, -ph, pd], [pw, ph, pd], [-pw, ph, pd]];

      const edgeColor = light ? "rgba(13, 148, 136, 0.72)" : "rgba(45, 212, 191, 0.85)";
      const faceFill = light ? "rgba(13, 148, 136, 0.08)" : "rgba(20, 184, 166, 0.11)";

      ctx.lineWidth = 1.6;
      drawPoly3D(ctx, back, cx, cy, light ? "rgba(13,148,136,0.35)" : "rgba(45,212,191,0.35)", null);
      for (let i = 0; i < 4; i++) {
        const a = transformHoloPoint(...front[i], cx, cy);
        const b = transformHoloPoint(...back[i], cx, cy);
        ctx.strokeStyle = light ? "rgba(13,148,136,0.45)" : "rgba(56,189,248,0.5)";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      drawPoly3D(ctx, front, cx, cy, edgeColor, faceFill);

      // 灵动岛
      drawPoly3D(
        ctx,
        [[-14, -ph + 10, -pd - 1], [14, -ph + 10, -pd - 1], [14, -ph + 16, -pd - 1], [-14, -ph + 16, -pd - 1]],
        cx,
        cy,
        edgeColor,
        light ? "rgba(15, 23, 42, 0.25)" : "rgba(250, 204, 21, 0.45)"
      );

      // 屏幕前悬浮的 3 张全息账单层（Z 轴错落呼吸浮动）
      const floatZ = -pd - 11 - Math.sin(holoTime * 1.6) * 4;
      const cardColors = [
        light ? "rgba(13, 148, 136, 0.22)" : "rgba(45, 212, 191, 0.26)",
        light ? "rgba(2, 132, 199, 0.18)" : "rgba(56, 189, 248, 0.22)",
        light ? "rgba(245, 158, 11, 0.20)" : "rgba(250, 204, 21, 0.24)"
      ];
      [-38, -2, 34].forEach((yMid, idx) => {
        const zLayer = floatZ - idx * 3;
        drawPoly3D(
          ctx,
          [[-34, yMid - 12, zLayer], [34, yMid - 12, zLayer], [34, yMid + 12, zLayer], [-34, yMid + 12, zLayer]],
          cx,
          cy,
          idx === 2 ? "rgba(250, 204, 21, 0.85)" : edgeColor,
          cardColors[idx]
        );
      });

      // 环绕 3D 手机的账单粒子轨道
      const glyphs = ["¥", "$", "🔒", "📅"];
      glyphs.forEach((g, idx) => {
        const a = holoTime * 0.9 + (idx * Math.PI) / 2;
        const ox = Math.cos(a) * 96;
        const oz = Math.sin(a) * 96;
        const oy = Math.sin(a * 1.5) * 24;
        const pt = transformHoloPoint(ox, oy, oz, cx, cy);
        ctx.save();
        ctx.globalAlpha = pt.z > 0 ? 0.42 : 0.95;
        ctx.font = `600 ${Math.round(13 * pt.scale)}px ui-monospace, Menlo, monospace`;
        ctx.fillStyle = idx % 2 === 0 ? "#facc15" : (light ? "#0d9488" : "#5eead4");
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(g, pt.x, pt.y);
        ctx.restore();
      });
    } else {
      // 4D 超立方体 (Tesseract) 实时四维旋转投影
      const wAngle = holoTime * 0.85;
      const cosW = Math.cos(wAngle);
      const sinW = Math.sin(wAngle);

      const projected = tesseractVerts.map(([x, y, z, w4]) => {
        // XW 与 ZW 四维平面旋转
        const rx = x * cosW - w4 * sinW;
        const rw = x * sinW + w4 * cosW;
        const rz = z * cosW - rw * sinW;
        const rw2 = z * sinW + rw * cosW;
        const wScale = 54 / (2.4 - rw2 * 0.55);
        return transformHoloPoint(rx * wScale, y * wScale, rz * wScale, cx, cy);
      });

      ctx.lineWidth = 1.35;
      tesseractEdges.forEach(([i, j]) => {
        const a = projected[i];
        const b = projected[j];
        const isInner = (i & 8) !== (j & 8);
        ctx.strokeStyle = isInner
          ? (light ? "rgba(217, 119, 6, 0.55)" : "rgba(250, 204, 21, 0.65)")
          : (light ? "rgba(13, 148, 136, 0.68)" : "rgba(45, 212, 191, 0.78)");
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      projected.forEach((p, idx) => {
        ctx.fillStyle = idx >= 8 ? "#facc15" : "#2dd4bf";
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.8, 3.2 * p.scale), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // =========================================================================
  // Stage 3: 随笔页 — 脑电波神经元知识拓扑星图 (#notesNeuralCanvas)
  // =========================================================================
  const neuralCanvas = document.getElementById("notesNeuralCanvas");
  const neuralPulseBtn = document.getElementById("neuralPulseBtn");
  const neuralPauseBtn = document.getElementById("neuralPauseBtn");
  const neuralPacketReadout = document.getElementById("neuralPacketReadout");

  const TOPIC_CLUSTERS = [
    { label: "iOS 实战", color: "#38bdf8" },
    { label: "HarmonyOS", color: "#2dd4bf" },
    { label: "独立开发", color: "#facc15" },
    { label: "阅读思考", color: "#c084fc" },
    { label: "生活态度", color: "#fb923c" },
    { label: "45° 内核", color: "#5eead4" }
  ];

  const neurons = [];
  const packets = [];
  let neuralPaused = false;
  let selectedNoteTag = "全部";
  let neuralPointer = { x: null, y: null };

  function initNeurons(w, h) {
    neurons.length = 0;
    const count = 24;
    for (let i = 0; i < count; i++) {
      const cluster = TOPIC_CLUSTERS[i % TOPIC_CLUSTERS.length];
      neurons.push({
        x: 36 + Math.random() * Math.max(80, w - 72),
        y: 26 + Math.random() * Math.max(60, h - 52),
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55,
        tag: cluster.label,
        color: cluster.color,
        isHub: i < TOPIC_CLUSTERS.length,
        r: i < TOPIC_CLUSTERS.length ? 4.6 : 2.6
      });
    }
  }

  function fireNeuralBurst(filterTag = "全部", count = 12) {
    if (neurons.length < 2) return;
    for (let k = 0; k < count; k++) {
      const candidates = filterTag === "全部"
        ? neurons
        : neurons.filter((n) => n.tag === filterTag);
      const from = candidates[Math.floor(Math.random() * candidates.length)] || neurons[0];
      const to = neurons[Math.floor(Math.random() * neurons.length)];
      if (from !== to) {
        packets.push({ from, to, t: 0, speed: 0.02 + Math.random() * 0.022, color: from.color });
      }
    }
  }

  if (neuralCanvas) {
    neuralCanvas.addEventListener("pointermove", (e) => {
      const r = neuralCanvas.getBoundingClientRect();
      neuralPointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    neuralCanvas.addEventListener("pointerleave", () => {
      neuralPointer = { x: null, y: null };
    });
    neuralCanvas.addEventListener("click", () => fireNeuralBurst(selectedNoteTag, 14));
  }

  neuralPulseBtn?.addEventListener("click", () => fireNeuralBurst(selectedNoteTag, 16));
  neuralPauseBtn?.addEventListener("click", () => {
    neuralPaused = !neuralPaused;
    neuralPauseBtn.setAttribute("aria-pressed", String(neuralPaused));
    neuralPauseBtn.textContent = neuralPaused ? "▶ 继续" : "Ⅱ 暂停";
  });

  window.addEventListener("site:tag-change", (e) => {
    selectedNoteTag = e.detail?.tag || "全部";
    fireNeuralBurst(selectedNoteTag, 16);
  });

  function stepNotesNeuralStage() {
    const info = setupHiDPICanvas(neuralCanvas);
    if (!info) return;
    const { ctx, w, h } = info;
    if (neurons.length === 0) initNeurons(w, h);

    ctx.clearRect(0, 0, w, h);
    const light = isLightTheme();

    if (!neuralPaused && !prefersReducedMotion) {
      neurons.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 24 || n.x > w - 24) n.vx *= -1;
        if (n.y < 20 || n.y > h - 20) n.vy *= -1;

        if (neuralPointer.x !== null) {
          const dx = neuralPointer.x - n.x;
          const dy = neuralPointer.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d > 12 && d < 140) {
            n.x += (dx / d) * 0.42;
            n.y += (dy / d) * 0.42;
          }
        }
      });

      if (Math.random() < 0.14 && packets.length < 24) {
        fireNeuralBurst(selectedNoteTag, 1);
      }
    }

    // 绘制突触连接线
    let linkCount = 0;
    const maxDist = Math.min(165, Math.max(115, w * 0.18));
    for (let i = 0; i < neurons.length; i++) {
      for (let j = i + 1; j < neurons.length; j++) {
        const a = neurons[i];
        const b = neurons[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < maxDist) {
          linkCount++;
          const matchFilter = selectedNoteTag === "全部" || a.tag === selectedNoteTag || b.tag === selectedNoteTag;
          const alpha = (1 - dist / maxDist) * (matchFilter ? 0.48 : 0.12);
          ctx.strokeStyle = matchFilter
            ? (light ? `rgba(13, 148, 136, ${alpha})` : `rgba(45, 212, 191, ${alpha})`)
            : `rgba(148, 163, 184, ${alpha})`;
          ctx.lineWidth = matchFilter ? 1.2 : 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // 鼠标引力线
    if (neuralPointer.x !== null) {
      neurons.forEach((n) => {
        const d = Math.hypot(neuralPointer.x - n.x, neuralPointer.y - n.y);
        if (d < 135) {
          ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - d / 135) * 0.55})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(neuralPointer.x, neuralPointer.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
        }
      });
    }

    // 绘制传输中的神经电信号脉冲包
    for (let i = packets.length - 1; i >= 0; i--) {
      const pk = packets[i];
      if (!neuralPaused) pk.t += pk.speed;
      if (pk.t >= 1) {
        packets.splice(i, 1);
        continue;
      }
      const px = pk.from.x + (pk.to.x - pk.from.x) * pk.t;
      const py = pk.from.y + (pk.to.y - pk.from.y) * pk.t;
      ctx.fillStyle = pk.color;
      ctx.shadowColor = pk.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 绘制神经元节点与主脑区标签
    neurons.forEach((n) => {
      const active = selectedNoteTag === "全部" || n.tag === selectedNoteTag;
      ctx.globalAlpha = active ? 1 : 0.28;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();

      if (n.isHub) {
        ctx.font = "600 11px -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif";
        ctx.fillStyle = light ? "#0f172a" : "#e2e8f0";
        ctx.fillText(n.tag, n.x + 8, n.y + 4);
      }
    });
    ctx.globalAlpha = 1;

    if (neuralPacketReadout) {
      neuralPacketReadout.textContent = `SYNAPSES: ${linkCount} · PULSES: ${packets.length}`;
    }
  }

  // =========================================================================
  // Stage 4: 关于页 — 3D 极客脑洞星球 (#aboutPlanetCanvas)
  // =========================================================================
  const planetCanvas = document.getElementById("aboutPlanetCanvas");
  const planetPauseBtn = document.getElementById("planetPauseBtn");
  const planetResetBtn = document.getElementById("planetResetBtn");
  const planetBeaconTag = document.getElementById("planetBeaconTag");
  const beaconKicker = document.getElementById("beaconKicker");
  const beaconTitle = document.getElementById("beaconTitle");
  const beaconDesc = document.getElementById("beaconDesc");
  const beaconCode = document.getElementById("beaconCode");
  const beaconButtons = Array.from(document.querySelectorAll(".beacon-pill"));

  const BEACONS = [
    {
      tag: "PLANET 45° · 武汉主基地",
      label: "武汉基地",
      lat: 0.45,
      lon: 0.2,
      color: "#facc15",
      kicker: "COORDINATE · 30.59°N, 114.30°E",
      title: "中国 · 武汉主基地",
      desc: "热干面与冰美式双燃料驱动型碳基程序员。夏天吹东湖的风构思新工具，冬天窝在工位敲纯本地无广告的小产品。",
      code: 'runtime.locate() // => "Wuhan · 努力但不内卷"'
    },
    {
      tag: "PLANET 45° · iOS 原生群岛",
      label: "iOS / Swift",
      lat: -0.35,
      lon: 1.35,
      color: "#38bdf8",
      kicker: "ISLAND 01 · APPLE ECOSYSTEM",
      title: "iOS 原生体验控",
      desc: "深耕 SwiftUI、SwiftData、WidgetKit 与 UIKit 120Hz 混合架构。对掉帧、内存泄漏和花哨冗余弹窗有天然洁癖。",
      code: "let craft = SwiftUI + UIKit + Decimal.precision"
    },
    {
      tag: "PLANET 45° · 鸿蒙次世代轨道",
      label: "HarmonyOS",
      lat: 0.55,
      lon: 2.45,
      color: "#2dd4bf",
      kicker: "ISLAND 02 · HARMONYOS NEXT",
      title: "HarmonyOS / ArkTS 探索站",
      desc: "全面拥抱 @ComponentV2 与 @ObservedV2 属性级精准追踪，致力于用单向数据流治好深层嵌套组件刷新强迫症。",
      code: "@ObservedV2 class Mindset { @Trace angle = 45 }"
    },
    {
      tag: "PLANET 45° · 跨端像素空间站",
      label: "Flutter",
      lat: -0.5,
      lon: 3.6,
      color: "#60a5fa",
      kicker: "ISLAND 03 · CROSS-PLATFORM",
      title: "Flutter / Dart 跨端工坊",
      desc: "一套代码跑多端的高效武器库，追求跟原生几乎无异的物理滚动阻尼与细腻微交互。",
      code: "Widget build() => ChillLayout(angle: pi / 4);"
    },
    {
      tag: "PLANET 45° · 黄金仰角观测台",
      label: "45° 定律",
      lat: 0.15,
      lon: 4.7,
      color: "#f59e0b",
      kicker: "PHYSICS LAW · OPTIMAL TRAJECTORY",
      title: "为什么偏偏是 45°？",
      desc: "90° 绷得太紧容易折断，0° 彻底躺平又难免无聊。真空斜抛运动中 45° 射程最远——既有向上的支撑力，又留足看风景的松弛感。",
      code: "assert(sin(2 * 45°) == 1.0) // 射程理论最大值"
    },
    {
      tag: "PLANET 45° · 碳水与灵感反应堆",
      label: "碳水引擎",
      lat: -0.15,
      lon: 5.65,
      color: "#fb923c",
      kicker: "FUEL CORE · NOODLES & MOVIES",
      title: "代码之外的生活反应堆",
      desc: "不写代码的时候靠阅读、科幻电影和街头美食回血。坚信懂生活的开发者，写出来的工具才不会冷冰冰。",
      code: "energy.recharge(with: [.hotDryNoodles, .cinema, .books])"
    }
  ];

  // 生成 140 个斐波那契均匀球面点
  const sphereDots = [];
  const DOT_COUNT = 140;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < DOT_COUNT; i++) {
    const y = 1 - (i / (DOT_COUNT - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    sphereDots.push({ x: Math.cos(theta) * radius, y, z: Math.sin(theta) * radius });
  }

  let selectedBeaconIdx = 0;
  let planetPaused = false;
  let planetRotX = -BEACONS[0].lat;
  let planetRotY = BEACONS[0].lon + Math.PI / 2;
  let planetTargetRotX = null;
  let planetTargetRotY = null;
  let planetDragging = false;
  let planetLastPos = { x: 0, y: 0 };
  let planetPulse = 0;
  let projectedBeacons = [];

  function selectBeacon(idx) {
    const b = BEACONS[idx];
    if (!b) return;
    selectedBeaconIdx = idx;
    beaconButtons.forEach((btn, i) => btn.classList.toggle("active", i === idx));
    if (planetBeaconTag) planetBeaconTag.textContent = b.tag;
    if (beaconKicker) beaconKicker.textContent = b.kicker;
    if (beaconTitle) beaconTitle.textContent = b.title;
    if (beaconDesc) beaconDesc.textContent = b.desc;
    if (beaconCode) beaconCode.textContent = b.code;

    // 自动平滑旋转星球把选中的信标精准转到镜头正中央 (x=0, y=0, z=-R)
    planetTargetRotY = b.lon + Math.PI / 2;
    planetTargetRotX = -b.lat;
  }

  beaconButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-beacon") || 0);
      selectBeacon(idx);
    });
  });

  if (planetCanvas) {
    let downPos = null;
    planetCanvas.addEventListener("pointerdown", (e) => {
      planetDragging = true;
      planetTargetRotX = null;
      planetTargetRotY = null;
      planetLastPos = { x: e.clientX, y: e.clientY };
      downPos = { x: e.clientX, y: e.clientY };
      planetCanvas.setPointerCapture?.(e.pointerId);
    });
    planetCanvas.addEventListener("pointermove", (e) => {
      if (!planetDragging) return;
      const dx = e.clientX - planetLastPos.x;
      const dy = e.clientY - planetLastPos.y;
      planetRotY += dx * 0.01;
      planetRotX = Math.max(-1.1, Math.min(1.1, planetRotX + dy * 0.01));
      planetLastPos = { x: e.clientX, y: e.clientY };
    });
    planetCanvas.addEventListener("pointerup", (e) => {
      planetDragging = false;
      // 若几乎未拖动，检测是否直接点击了星球上的某个 3D 信标
      if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 6) {
        const rect = planetCanvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        let hit = -1;
        let bestDist = 26;
        projectedBeacons.forEach((pb) => {
          const d = Math.hypot(pb.x - mx, pb.y - my);
          if (d < bestDist) {
            bestDist = d;
            hit = pb.idx;
          }
        });
        if (hit !== -1) selectBeacon(hit);
      }
      downPos = null;
    });
    planetCanvas.addEventListener("pointercancel", () => { planetDragging = false; });
  }

  planetPauseBtn?.addEventListener("click", () => {
    planetPaused = !planetPaused;
    planetPauseBtn.setAttribute("aria-pressed", String(planetPaused));
    planetPauseBtn.textContent = planetPaused ? "▶ 继续" : "Ⅱ 暂停";
  });

  planetResetBtn?.addEventListener("click", () => {
    selectBeacon(0);
  });

  function stepAboutPlanetStage() {
    const info = setupHiDPICanvas(planetCanvas);
    if (!info) return;
    const { ctx, w, h } = info;
    ctx.clearRect(0, 0, w, h);

    const light = isLightTheme();
    const cx = w * 0.5;
    const cy = h * 0.5;
    const R = Math.min(w, h) * 0.36;
    planetPulse += 0.05;

    if (planetTargetRotY !== null && planetTargetRotX !== null) {
      // 最短角度差平滑插值转向目标信标
      let dy = ((planetTargetRotY - planetRotY + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dy < -Math.PI) dy += Math.PI * 2;
      const dx = planetTargetRotX - planetRotX;
      planetRotY += dy * 0.1;
      planetRotX += dx * 0.1;
      if (Math.abs(dy) < 0.01 && Math.abs(dx) < 0.01) {
        planetTargetRotX = null;
        planetTargetRotY = null;
      }
    } else if (!planetDragging && !planetPaused && !prefersReducedMotion) {
      planetRotY += 0.0065;
    }

    // 星球赤道与 45° 倾角星环
    ctx.save();
    ctx.strokeStyle = light ? "rgba(13, 148, 136, 0.22)" : "rgba(45, 212, 191, 0.22)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 1.38, R * 0.36, -Math.PI / 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 投影球面点阵并按 Z 深度排序
    const transformedDots = sphereDots.map((d) => {
      const p1 = rotateY({ x: d.x * R, y: d.y * R, z: d.z * R }, planetRotY);
      const p2 = rotateX(p1, planetRotX);
      return project3D(p2.x, p2.y, p2.z, cx, cy, 380);
    }).sort((a, b) => b.z - a.z);

    transformedDots.forEach((p) => {
      const frontFactor = Math.max(0.15, (R - p.z) / (2 * R));
      ctx.globalAlpha = frontFactor * (light ? 0.72 : 0.85);
      ctx.fillStyle = light ? "#0d9488" : "#2dd4bf";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.1, 2.3 * frontFactor), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 投影并绘制 6 座 3D 地标信标
    projectedBeacons = BEACONS.map((b, idx) => {
      const cosLat = Math.cos(b.lat);
      const bx = Math.cos(b.lon) * cosLat * (R * 1.05);
      const by = Math.sin(b.lat) * (R * 1.05);
      const bz = Math.sin(b.lon) * cosLat * (R * 1.05);
      const p1 = rotateY({ x: bx, y: by, z: bz }, planetRotY);
      const p2 = rotateX(p1, planetRotX);
      const proj = project3D(p2.x, p2.y, p2.z, cx, cy, 380);
      return { ...proj, idx, beacon: b };
    }).sort((a, b) => b.z - a.z);

    projectedBeacons.forEach((pb) => {
      const isSelected = pb.idx === selectedBeaconIdx;
      const inFront = pb.z < R * 0.25;
      ctx.globalAlpha = inFront ? 1 : 0.28;

      if (isSelected) {
        const ringR = 8 + (Math.sin(planetPulse) * 0.5 + 0.5) * 7;
        ctx.strokeStyle = pb.beacon.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pb.x, pb.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = pb.beacon.color;
      ctx.shadowColor = pb.beacon.color;
      ctx.shadowBlur = isSelected ? 12 : 6;
      ctx.beginPath();
      ctx.arc(pb.x, pb.y, isSelected ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (inFront || isSelected) {
        ctx.font = `${isSelected ? "700" : "600"} 11px -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif`;
        ctx.fillStyle = isSelected ? pb.beacon.color : (light ? "#0f172a" : "#e2e8f0");
        ctx.fillText(pb.beacon.label, pb.x + 8, pb.y + 4);
      }
    });
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // 统一帧调度器：仅驱动当前可见页面的常驻动画，隐藏页 0 开销
  // =========================================================================
  let loopId = null;

  function tickActiveStage() {
    if (document.hidden) {
      loopId = null;
      return;
    }
    if (activeTab === "home") stepHomeStage();
    else if (activeTab === "apps") stepWorksHoloStage();
    else if (activeTab === "notes") stepNotesNeuralStage();
    else if (activeTab === "about") stepAboutPlanetStage();

    loopId = requestAnimationFrame(tickActiveStage);
  }

  function ensureStageLoop() {
    if (loopId === null && !document.hidden) {
      loopId = requestAnimationFrame(tickActiveStage);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) ensureStageLoop();
  });

  window.addEventListener("site:tab-change", (e) => {
    activeTab = e.detail?.tab || "home";
    requestAnimationFrame(() => {
      if (activeTab === "notes" && neurons.length === 0 && neuralCanvas) {
        const rect = neuralCanvas.getBoundingClientRect();
        if (rect.width > 0) initNeurons(rect.width, rect.height);
      }
      ensureStageLoop();
    });
  });

  window.addEventListener("resize", () => {
    if (activeTab === "notes" && neuralCanvas) {
      const rect = neuralCanvas.getBoundingClientRect();
      if (rect.width > 0) initNeurons(rect.width, rect.height);
    }
  }, { passive: true });

  ensureStageLoop();
})();
