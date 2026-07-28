/*
 * Neural Constellation — refined pointer-reactive hero animation.
 * Drifting nodes linked by synapse lines that brighten and fire near the
 * pointer, with a whisper-soft focus glow (no hard halo). Emerald/slate
 * palette tuned for a dark hero. Adapted and re-styled from the
 * torwager/loveatfirstbyte "neural constellation" concept.
 */
(function () {
  "use strict";

  const canvas = document.getElementById("constellation");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Light-theme palette — subtle gray neural lines on white, with a gentle
  // Dartmouth-green response near the pointer.
  const COLORS = {
    node:  [148, 163, 184], // slate-400
    node2: [120, 134, 156], // slate (darker minority, for depth on white)
    line:  [148, 163, 184], // slate links
    // Accent for synapses/nodes lit near the pointer — restrained Dartmouth green.
    spark: [0, 105, 62],    // Dartmouth green
    glow:  [0, 105, 62],    // green, used at very low opacity
  };

  let W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  let nodes = [];
  let spikes = [];
  const pointer = { x: -9999, y: -9999, active: false, px: 0, py: 0 };
  let raf = null;
  let lastSpawn = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildNodes();
  }

  function buildNodes() {
    const target = Math.max(40, Math.min(130, Math.round((W * H) / 13000)));
    nodes = [];
    for (let i = 0; i < target; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: rand(-0.16, 0.16),
        vy: rand(-0.16, 0.16),
        r: rand(1.0, 2.4),
        hue: Math.random() < 0.22 ? COLORS.node2 : COLORS.node,
        pulse: Math.random() * Math.PI * 2,
      });
    }
  }

  const LINK_DIST = 138;
  const POINTER_REACH = 210;

  function step(t) {
    ctx.clearRect(0, 0, W, H);

    pointer.px = pointer.x; pointer.py = pointer.y;

    // Move + pointer attraction
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!reduceMotion) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
      }
      if (pointer.active) {
        const dx = pointer.x - n.x, dy = pointer.y - n.y;
        const d2 = dx * dx + dy * dy;
        const reach2 = POINTER_REACH * POINTER_REACH;
        if (d2 < reach2) {
          const d = Math.sqrt(d2) || 1;
          const force = (1 - d / POINTER_REACH) * 0.5;
          n.x += (dx / d) * force;
          n.y += (dy / d) * force;
        }
      }
      n.pulse += 0.02;
    }

    // Links
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > LINK_DIST * LINK_DIST) continue;
        const d = Math.sqrt(d2);
        let alpha = (1 - d / LINK_DIST) * 0.22;

        let lit = 0;
        if (pointer.active) {
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          const pd = Math.hypot(pointer.x - mx, pointer.y - my);
          if (pd < POINTER_REACH) {
            lit = 1 - pd / POINTER_REACH;
            alpha += lit * 0.3;
          }
        }
        ctx.strokeStyle = lit > 0.4 ? rgba(COLORS.spark, alpha) : rgba(COLORS.line, alpha);
        ctx.lineWidth = 0.5 + lit * 1.1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        if (!reduceMotion && lit > 0.55 && t - lastSpawn > 90 && Math.random() < 0.05) {
          spikes.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, p: 0 });
          lastSpawn = t;
        }
      }
    }

    // Nodes
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const glow = 0.5 + 0.5 * Math.sin(n.pulse);
      let r = n.r;
      let near = 0;
      if (pointer.active) {
        const pd = Math.hypot(pointer.x - n.x, pointer.y - n.y);
        if (pd < POINTER_REACH) { near = 1 - pd / POINTER_REACH; r += near * 2.2; }
      }
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      // Blend toward emerald as node nears the pointer
      const col = near > 0.55 ? COLORS.spark : n.hue;
      ctx.fillStyle = rgba(col, 0.9);
      ctx.shadowColor = rgba(near > 0.55 ? COLORS.glow : n.hue, 0.4);
      ctx.shadowBlur = 3 + glow * 4 + near * 6;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Traveling synaptic spikes
    for (let i = spikes.length - 1; i >= 0; i--) {
      const s = spikes[i];
      s.p += 0.04;
      if (s.p >= 1) { spikes.splice(i, 1); continue; }
      const x = s.ax + (s.bx - s.ax) * s.p;
      const y = s.ay + (s.by - s.ay) * s.p;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba(COLORS.spark, 0.9 * (1 - s.p));
      ctx.shadowColor = rgba(COLORS.glow, 0.9);
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Whisper-soft focus glow — refined replacement for the red halo.
    // Large, very low-opacity emerald-tinted-to-white gradient; barely there.
    if (pointer.active) {
      const R = 150;
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, R);
      g.addColorStop(0, rgba(COLORS.glow, 0.07));
      g.addColorStop(0.5, rgba(COLORS.glow, 0.025));
      g.addColorStop(1, rgba(COLORS.glow, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, R, 0, Math.PI * 2);
      ctx.fill();
    }

    raf = requestAnimationFrame(step);
  }

  function setPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = clientX - rect.left;
    pointer.y = clientY - rect.top;
    pointer.active = true;
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", (e) => setPointer(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerdown", (e) => {
    setPointer(e.clientX, e.clientY);
    for (let k = 0; k < nodes.length; k++) {
      const n = nodes[k];
      if (Math.hypot(pointer.x - n.x, pointer.y - n.y) < POINTER_REACH) {
        spikes.push({ ax: pointer.x, ay: pointer.y, bx: n.x, by: n.y, p: 0 });
      }
    }
  }, { passive: true });
  window.addEventListener("pointerleave", () => { pointer.active = false; pointer.x = -9999; pointer.y = -9999; });
  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
    else if (!raf) raf = requestAnimationFrame(step);
  });

  resize();
  raf = requestAnimationFrame(step);
})();
