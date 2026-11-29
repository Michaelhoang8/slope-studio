// Original orthographic height-field renderer. Every vertex comes from the sampled objective.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function normalizedHeight(value, grid) {
  if (value === null || !Number.isFinite(value) || grid.min === null)
    return null;
  return (
    Math.log1p(Math.max(0, value - grid.min)) /
    (Math.log1p(grid.max - grid.min) || 1)
  );
}
export function project(x, y, z, yaw, tilt) {
  const side = x * Math.cos(yaw) - y * Math.sin(yaw);
  const depth = x * Math.sin(yaw) + y * Math.cos(yaw);
  return [
    side,
    depth * Math.sin(tilt) - z * Math.cos(tilt),
    depth * Math.cos(tilt) + z * Math.sin(tilt),
  ];
}
export class Relief {
  constructor(canvas, { hero = false } = {}) {
    this.canvas = canvas;
    this.hero = hero;
    this.yaw = -0.63;
    this.tilt = 0.65;
    this.resize = new ResizeObserver(() => this.draw());
    this.resize.observe(canvas);
    if (!hero) {
      let start = null;
      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        start = [e.clientX, e.clientY, this.yaw, this.tilt];
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!start) return;
        this.yaw = start[2] + (e.clientX - start[0]) * 0.006;
        this.tilt = clamp(start[3] + (e.clientY - start[1]) * 0.004, 0.25, 1.2);
        this.draw();
      });
      const release = () => {
        start = null;
      };
      canvas.addEventListener("pointerup", release);
      canvas.addEventListener("pointercancel", release);
      canvas.addEventListener("keydown", (e) => {
        if (
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
            e.key,
          )
        )
          return;
        e.preventDefault();
        if (e.key === "Home") {
          this.yaw = -0.63;
          this.tilt = 0.65;
        } else if (e.key === "ArrowLeft") this.yaw -= 0.08;
        else if (e.key === "ArrowRight") this.yaw += 0.08;
        else
          this.tilt = clamp(
            this.tilt + (e.key === "ArrowUp" ? 0.05 : -0.05),
            0.25,
            1.2,
          );
        this.draw();
      });
    }
  }
  set(result, selected, point) {
    this.result = result;
    this.selected = selected;
    this.point = point;
    this.draw();
  }
  draw() {
    if (!this.result) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(devicePixelRatio || 1, 2),
      w = rect.width,
      h = rect.height;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const ctx = this.canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const grid = this.result.surface,
      size = grid.size,
      scale = Math.min(
        w * (this.hero ? 0.28 : 0.25),
        h * (this.hero ? 0.37 : 0.25),
      );
    const cx = w * 0.5,
      cy = h * 0.62,
      yaw = this.yaw,
      tilt = this.tilt;
    const screen = (x, y, z) => {
      const p = project(x, y, z, yaw, tilt);
      return [cx + p[0] * scale, cy + p[1] * scale, p[2]];
    };
    ctx.fillStyle = "#111714";
    ctx.fillRect(0, 0, w, h);
    const halo = ctx.createRadialGradient(
      cx,
      cy,
      0,
      cx,
      cy,
      Math.max(w, h) * 0.55,
    );
    halo.addColorStop(0, "#283429");
    halo.addColorStop(1, "#111714");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy + scale * 0.57);
    ctx.scale(1, 0.26);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, scale * 1.8);
    shadow.addColorStop(0, "#020604cc");
    shadow.addColorStop(1, "#02060400");
    ctx.fillStyle = shadow;
    ctx.fillRect(-scale * 2, -scale * 2, scale * 4, scale * 4);
    ctx.restore();
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "#bcd6b019";
    for (let i = -5; i <= 5; i++)
      for (const axis of [0, 1]) {
        const a = screen(axis ? i * 0.4 : -2, axis ? -2 : i * 0.4, -0.06),
          b = screen(axis ? i * 0.4 : 2, axis ? 2 : i * 0.4, -0.06);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    const vertices = grid.values.map((v, i) => {
      const z = normalizedHeight(v, grid);
      const world = [
        (((i % size) + 0.5) / size - 0.5) * 2.6,
        ((Math.floor(i / size) + 0.5) / size - 0.5) * 2.6,
        z * 1.55,
      ];
      return z === null ? null : { p: screen(...world), world, z };
    });
    const faces = [];
    const stride = this.hero ? 2 : 1;
    for (let row = 0; row < size - stride; row += stride)
      for (let col = 0; col < size - stride; col += stride) {
        const a = row * size + col;
        for (const ids of [
          [a, a + stride, a + size * stride],
          [a + stride, a + size * stride + stride, a + size * stride],
        ]) {
          const vs = ids.map((i) => vertices[i]);
          if (vs.some((v) => !v)) continue;
          faces.push({ vs, depth: vs.reduce((n, v) => n + v.p[2], 0) / 3 });
        }
      }
    faces.sort((a, b) => a.depth - b.depth);
    for (const { vs } of faces) {
      const z = vs.reduce((n, v) => n + v.z, 0) / 3;
      const u = vs[1].world.map((v, i) => v - vs[0].world[i]),
        v = vs[2].world.map((v, i) => v - vs[0].world[i]);
      const normal = [
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ],
        length = Math.hypot(...normal) || 1;
      const shade =
        0.48 +
        0.52 *
          Math.max(
            0,
            (-0.4 * normal[0] - 0.5 * normal[1] + 0.77 * normal[2]) / length,
          );
      const rgb = [
        (100 + 146 * z) * shade,
        (123 + 100 * z) * shade,
        (55 + 72 * z) * shade,
      ].map(Math.round);
      ctx.beginPath();
      ctx.moveTo(...vs[0].p.slice(0, 2));
      ctx.lineTo(...vs[1].p.slice(0, 2));
      ctx.lineTo(...vs[2].p.slice(0, 2));
      ctx.closePath();
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(232,247,156,${0.05 + 0.14 * z})`;
      ctx.lineWidth = 0.45;
      ctx.stroke();
    }
    const [xmin, xmax, ymin, ymax] = this.result.input.bounds;
    const position = (p) =>
      screen(
        ((p.x - xmin) / (xmax - xmin) - 0.5) * 2.6,
        ((ymax - p.y) / (ymax - ymin) - 0.5) * 2.6,
        normalizedHeight(p.value, grid) * 1.55 + 0.025,
      );
    const inside = (p) =>
      p.x >= xmin && p.x <= xmax && p.y >= ymin && p.y <= ymax;
    const colors = {
      gradient: "#f4f4d6",
      momentum: "#73d4c7",
      adam: "#ee986b",
      bfgs: "#efff77",
    };
    for (const run of this.result.runs) {
      ctx.beginPath();
      let pen = false;
      for (const p of run.trace) {
        if (!inside(p)) {
          pen = false;
          continue;
        }
        const q = position(p);
        if (pen) ctx.lineTo(q[0], q[1]);
        else ctx.moveTo(q[0], q[1]);
        pen = true;
      }
      ctx.strokeStyle = colors[run.method];
      ctx.globalAlpha = run.method === this.selected ? 0.65 : 0.22;
      ctx.lineWidth = run.method === this.selected ? 2.4 : 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (this.point && inside(this.point)) {
      const p = position(this.point);
      ctx.shadowColor = "#f5ff9c";
      ctx.shadowBlur = 15;
      ctx.fillStyle = "#f5ff9c";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#f5ff9c66";
      ctx.beginPath();
      ctx.arc(p[0], p[1], 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!this.hero) {
      ctx.fillStyle = "#a5b1a6";
      ctx.font = "13px Manrope, sans-serif";
      ctx.fillText("Height: log(1 + loss − sampled minimum)", 24, h - 23);
    }
  }
}
