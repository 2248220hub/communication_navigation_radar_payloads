/* GNSS principles & signals — symbols and widgets (from Prof. P. Lombardo, Satellite Payloads, Part 2). */
window.SYMBOLS = {
  rho: { n: "ρⱼ — pseudorange to satellite j", t: "m", s: "What the receiver actually measures: c × (receive time on its clock − transmit time). It is the true range plus clock and propagation errors." },
  rj: { n: "rⱼ — geometric range", t: "m", s: "True distance between satellite j and the user: √((xⱼ−x)²+(yⱼ−y)²+(zⱼ−z)²). Nonlinear in the user position." },
  c: { n: "c — speed of light", t: "299 792 458 m/s", s: "Turns time into distance: 1 ns of clock error = 0.30 m of range error." },
  dtu: { n: "δtᵤ — receiver clock bias", t: "s", s: "Offset of the user's (quartz) clock. The same for all satellites at one epoch → it becomes the 4th unknown." },
  dts: { n: "δtₛ — satellite clock error", t: "s", s: "Offset of the satellite's atomic clock from system time; broadcast as a₀, a₁, a₂ in the navigation message and removed." },
  dS: { n: "ΔSⱼ — extra propagation delay", t: "m", s: "Ionosphere, troposphere and other delays, modelled or measured and subtracted to get the corrected pseudorange." },
  a: { n: "a — semi-major axis", t: "m", s: "Size of the orbit ellipse. Broadcast as √a. GPS: a ≈ 26 560 km." },
  e: { n: "e — eccentricity", t: "—", s: "Shape of the ellipse: 0 = circle. GPS orbits are nearly circular (e < 0.02)." },
  nu: { n: "ν — true anomaly", t: "rad", s: "Real angle of the satellite from perigee, seen from the Earth's centre (the focus). Not uniform in time." },
  Mm: { n: "M — mean anomaly", t: "rad", s: "A fictitious angle that grows uniformly: M = M₀ + n(t − t₀ₑ). The only anomaly linear in time." },
  E: { n: "E — eccentric anomaly", t: "rad", s: "Angle on the auxiliary circle; links M and ν through Kepler's equation M = E − e sin E (solved iteratively)." },
  n: { n: "n — mean motion", t: "rad/s", s: "Average angular rate √(μ/a³); one orbit takes T = 2π/n." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const boxAsp = (P) => { P.begin({ xlim: [0, 1], ylim: [0, 1], axes: false }); return (P.x1 - P.x0) / Math.max(1, P.y0 - P.y1); };
  const circ = (cx, cy, r, n = 160) => { const t = M.linspace(0, 2 * Math.PI, n); return [t.map((u) => cx + r * Math.cos(u)), t.map((u) => cy + r * Math.sin(u))]; };
  const drag = (P, onMove) => {
    let on = false; const pos = (e) => { const b = P.c.getBoundingClientRect(); return P.inv(e.clientX - b.left, e.clientY - b.top); };
    P.c.style.touchAction = "none"; P.c.style.cursor = "grab";
    P.c.addEventListener("pointerdown", (e) => { on = true; P.c.setPointerCapture(e.pointerId); onMove(...pos(e)); });
    P.c.addEventListener("pointermove", (e) => { if (on) onMove(...pos(e)); });
    P.c.addEventListener("pointerup", () => { on = false; });
  };

  /* 1 · ranging in 2-D with a clock bias */
  W.trilat = (root) => {
    UI.head(root, "DRAG THE USER · ADD A CLOCK ERROR · THEN ESTIMATE IT");
    const k = UI.kpis(root, [["n", "references"], ["sol", "solutions"], ["b", "clock bias c·δt"], ["est", "estimated bias"]]);
    const P = UI.canvas(root, (w) => Math.min(340, w * 0.62), { pad: [6, 6, 6, 6] });
    const c = UI.ctrls(root); let u = [4.2, 3.0], bias = 0, nref = 3, solve = false;
    const S = [[1, 6.4], [8.6, 6.8], [5.2, 0.6]];
    UI.select(c, { label: "references", options: [["2", "2 (ambiguous)"], ["3", "3"]], value: "3", on: (v) => { nref = +v; draw(); } });
    UI.slider(c, { label: "clock error c·δt (units)", min: -1.5, max: 1.5, step: 0.05, value: 0, fmt: (v) => v.toFixed(2), on: (v) => { bias = v; draw(); } });
    const bt = UI.btns(c); const b1 = UI.button(bt, "estimate δt as an extra unknown", () => { solve = !solve; b1.textContent = solve ? "show raw pseudoranges" : "estimate δt as an extra unknown"; draw(); });
    drag(P, (x, y) => { u = [Math.max(0.3, Math.min(9.7, x)), Math.max(0.3, Math.min(P._hy - 0.3, y))]; draw(); });
    function lsq(rho) { // Gauss-Newton on (x, y, b) with 3 references
      let x = [5, 3.5, 0];
      for (let it = 0; it < 12; it++) {
        const H = [], r = [];
        S.forEach((s, j) => { const d = Math.hypot(x[0] - s[0], x[1] - s[1]); H.push([(x[0] - s[0]) / d, (x[1] - s[1]) / d, 1]); r.push(rho[j] - d - x[2]); });
        const dx = solve3(H, r); x = x.map((v, i) => v + dx[i]);
      }
      return x;
    }
    function solve3(A, b) { const m = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]]; for (let j = 0; j < 3; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let q = i; q < 4; q++) m[j][q] -= f * m[i][q]; } } return m.map((r, i) => r[3] / r[i]); }
    function draw() {
      const asp = boxAsp(P), hy = Math.max(7.5, 10 / asp); P._hy = hy;
      P.begin({ xlim: [0, 10], ylim: [0, hy], axes: false });
      const refs = S.slice(0, nref), rho = S.map((s) => Math.hypot(u[0] - s[0], u[1] - s[1]) + bias);
      const est = nref === 3 ? lsq(rho) : null, bb = solve && est ? est[2] : 0;
      const cols = ["blue", "orange", "green"];
      refs.forEach((s, j) => { const [cx, cy] = circ(s[0], s[1], Math.max(0.01, rho[j] - bb)); P.line(cx, cy, { c: cols[j], w: 2 }); P.pts([s[0]], [s[1]], { c: cols[j], r: 7 }); P.text(s[0], s[1] + 0.25, "S" + (j + 1), { c: cols[j], align: "center", base: "bottom", bold: true }); });
      let nsol = "1";
      if (nref === 2) { // two-circle intersection
        const [a, b] = S, r0 = rho[0], r1 = rho[1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), l = (r0 * r0 - r1 * r1 + d * d) / (2 * d), h2 = r0 * r0 - l * l;
        if (h2 > 0) { const h = Math.sqrt(h2), ex = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], p = [a[0] + l * ex[0], a[1] + l * ex[1]]; P.pts([p[0] + h * ex[1], p[0] - h * ex[1]], [p[1] - h * ex[0], p[1] + h * ex[0]], { c: "red", r: 6 }); nsol = "2 (ambiguity)"; } else nsol = "0";
      } else if (Math.abs(bias - bb) > 0.03) nsol = "none — circles miss";
      P.pts([u[0]], [u[1]], { c: "ink", r: 6 }); P.text(u[0] + 0.2, u[1] - 0.15, "user (drag)", { c: "ink", base: "top" });
      if (solve && est) P.pts([est[0]], [est[1]], { c: "red", r: 4 });
      k.set("n", nref); k.set("sol", nsol); k.set("b", bias.toFixed(2)); k.set("est", est ? (solve ? est[2].toFixed(2) : "press the button") : "needs 3 refs");
    }
    root._redraw = draw; draw();
  };

  /* 2 · clock accuracy → range error */
  W.clock = (root) => {
    UI.head(root, "PICK AN OSCILLATOR · HOW FAR OFF IS THE RANGE AFTER A WHILE?");
    const k = UI.kpis(root, [["dt", "time error δt"], ["r", "range error c·δt"], ["s", "time to lose 1 s"]]);
    const P = UI.canvas(root, 270);
    const c = UI.ctrls(root);
    const osc = [["1% clock", 1e-2, "red"], ["µC crystal 100 ppm", 1e-4, "orange"], ["watch crystal 20 ppm", 2e-5, "olive"], ["OCXO 1 ppb", 1e-9, "blue"], ["rubidium 10⁻¹²", 1e-12, "purple"], ["cesium 10⁻¹³", 1e-13, "green"]];
    let sel = 3, lt = Math.log10(86400);
    UI.select(c, { label: "oscillator", options: osc.map((o, i) => [String(i), o[0]]), value: "3", on: (v) => { sel = +v; draw(); } });
    UI.legend(root, osc.map((o) => [o[2], o[0]]));
    UI.slider(c, { label: "elapsed time", min: 0, max: 7.5, step: 0.01, value: lt, fmt: (v) => M.human(Math.pow(10, v)), on: (v) => { lt = v; draw(); } });
    const dist = (m) => m >= 1e3 ? M.fmt(m / 1e3, 3) + " km" : m >= 1 ? m.toFixed(2) + " m" : (m * 100).toFixed(2) + " cm";
    function draw() {
      const t = M.logspace(0, 7.5, 120);
      P.begin({ xlim: [1, 10 ** 7.5], ylim: [1e-6, 1e13], xlog: true, ylog: true, xlabel: "elapsed time (s)", ylabel: "range error c·δt (m)" });
      osc.forEach((o, i) => P.line(t, t.map((s) => 299792458 * o[1] * s), { c: o[2], w: i === sel ? 3.2 : 1.2, a: i === sel ? 1 : 0.5 }));
      P.hline(1, { c: "muted", label: "1 m" }); P.vline(86400, { c: "muted", label: "1 day" });
      const T = 10 ** lt, dt = osc[sel][1] * T; P.pts([T], [299792458 * dt], { c: osc[sel][2], r: 7 });
      k.set("dt", M.human(dt).replace("0 µs", (dt * 1e9).toPrecision(3) + " ns")); k.set("r", dist(299792458 * dt)); k.set("s", M.human(1 / osc[sel][1]));
    }
    root._redraw = draw; draw();
  };

  /* 3 · Kepler: mean, eccentric and true anomaly */
  W.kepler = (root) => {
    UI.head(root, "PLAY · ONLY THE MEAN ANOMALY M MOVES UNIFORMLY");
    const k = UI.kpis(root, [["M", "mean anomaly M"], ["E", "eccentric anomaly E"], ["nu", "true anomaly"], ["r", "r / a"]]);
    const P = UI.canvas(root, (w) => Math.min(320, w * 0.6), { pad: [6, 6, 6, 6] });
    const c = UI.ctrls(root); let e = 0.5;
    UI.slider(c, { label: "eccentricity e (GPS ≈ 0.01)", min: 0, max: 0.85, step: 0.01, value: e, fmt: (v) => v.toFixed(2), on: (v) => { e = v; anim.render(); } });
    UI.legend(root, [["slate", "fictitious uniform point (M)"], ["purple", "auxiliary-circle point (E)"], ["orange", "satellite (ν)"]]);
    const anim = UI.player(root, { duration: 10, loop: true, label: (t) => `t = ${(t / 10).toFixed(2)} T`, on: (t) => draw(t) });
    function draw(t) {
      const Mv = 2 * Math.PI * t / 10; let E = Mv; for (let i = 0; i < 30; i++) E = E - (E - e * Math.sin(E) - Mv) / (1 - e * Math.cos(E));
      const b = Math.sqrt(1 - e * e), nu = Math.atan2(b * Math.sin(E), Math.cos(E) - e), f = [e, 0];
      const asp = boxAsp(P), hy = 1.25, hx = Math.max(1.4, hy * asp);
      P.begin({ xlim: [-hx, hx], ylim: [-hy, hy], axes: false });
      const [ax, ay] = circ(0, 0, 1); P.line(ax, ay, { c: "faint", w: 1, dash: [4, 4] });
      const u = M.linspace(0, 2 * Math.PI, 200); P.line(u.map(Math.cos), u.map((v) => b * Math.sin(v)), { c: "ink", w: 1.8 });
      P.pts([0], [0], { c: "muted", r: 2.5 }); P.pts([f[0]], [0], { c: "blue", r: 9 }); P.text(f[0], -0.13, "Earth (focus)", { c: "blue", align: "center", base: "top", size: 10.5 });
      P.seg(-1, 0, 1, 0, { c: "line", w: 1 }); P.text(1.02, 0.03, "perigee", { c: "muted", base: "bottom", size: 10.5 });
      const sat = [Math.cos(E), b * Math.sin(E)], ec = [Math.cos(E), Math.sin(E)], mp = [Math.cos(Mv), Math.sin(Mv)];
      P.seg(0, 0, mp[0], mp[1], { c: "slate", w: 1 }); P.pts([mp[0]], [mp[1]], { c: "slate", r: 5 });
      P.seg(0, 0, ec[0], ec[1], { c: "purple", w: 1 }); P.seg(ec[0], ec[1], sat[0], sat[1], { c: "purple", w: 1, dash: [3, 3] }); P.pts([ec[0]], [ec[1]], { c: "purple", r: 5 });
      P.seg(f[0], 0, sat[0], sat[1], { c: "orange", w: 2 }); P.pts([sat[0]], [sat[1]], { c: "orange", r: 8 });
      const deg = (x) => ((x * 180 / Math.PI) % 360 + 360) % 360;
      k.set("M", deg(Mv).toFixed(1) + "°"); k.set("E", deg(E).toFixed(1) + "°"); k.set("nu", deg(nu).toFixed(1) + "°"); k.set("r", (1 - e * Math.cos(E)).toFixed(3));
    }
    root._redraw = () => anim.render();
  };

  /* 4 · shift register → maximum-length sequence → autocorrelation */
  W.mls = (root) => {
    UI.head(root, "STEP THE SHIFT REGISTER · IS IT A MAXIMUM-LENGTH SEQUENCE?");
    const k = UI.kpis(root, [["L", "period found"], ["max", "2ᵐ − 1"], ["is", "MLS?"]]);
    const P = UI.canvas(root, 170, { pad: [6, 6, 6, 6] });
    const Q = UI.canvas(root, 200);
    const c = UI.ctrls(root);
    const presets = [["1,0,1", "m=3 · h=(1,0,1)"], ["1,1,1", "m=3 · h=(1,1,1)"], ["1,0,0,1", "m=4 · h=(1,0,0,1)"], ["1,1,1,1", "m=4 · h=(1,1,1,1)"], ["0,1,0,0,1", "m=5 · h=(0,1,0,0,1)"]];
    let h = [1, 0, 1], states = [], out = [], period = 0, anim;
    UI.select(c, { label: "taps", options: presets, value: "1,0,1", on: (v) => { h = v.split(",").map(Number); build(); anim.seek(0); anim.render(); } });
    function build() {
      const m = h.length; let s = [1, ...Array(m - 1).fill(0)]; const s0 = s.join(""); states = [s.slice()]; out = []; period = 0;
      for (let i = 0; i < 2 ** m + 1; i++) { let x0 = 0; for (let j = 0; j < m; j++) x0 ^= h[j] & s[j]; out.push(s[m - 1]); s = [x0, ...s.slice(0, m - 1)]; states.push(s.slice()); if (!period && s.join("") === s0) period = i + 1; }
    }
    build();
    anim = UI.player(root, { steps: 33, stepTime: 0.7, loop: false, label: (i) => `clock ${Math.min(i, out.length)}`, on: (i) => draw(Math.min(i, out.length - 1)) });
    function draw(i) {
      const m = h.length, L = 2 ** m - 1, s = states[i];
      const asp = boxAsp(P), W2 = Math.max(10, 4 * asp);
      P.begin({ xlim: [0, W2], ylim: [0, 4], axes: false });
      const bw = Math.min(1.1, (W2 - 2) / (m + 2)), x0 = 0.8;
      for (let j = 0; j < m; j++) { const x = x0 + (j + 0.5) * bw * 1.25; P.rect(x, 2.2, x + bw, 3.4, { c: s[j] ? "blue" : "paper", a: s[j] ? 0.35 : 1, stroke: "ink", w: 1.5 }); P.text(x + bw / 2, 2.8, String(s[j]), { c: "ink", align: "center", base: "middle", bold: true, size: 15 }); P.text(x + bw / 2, 3.55, "x" + (j + 1) + (h[j] ? " ●" : ""), { c: h[j] ? "orange" : "muted", align: "center", base: "bottom", size: 10.5 }); }
      const xe = x0 + (m - 0.5) * bw * 1.25 + bw;
      P.text(xe + 0.2, 2.8, "→ out", { c: "muted", base: "middle" });
      P.text(x0, 1.55, "feedback x₀ = ⊕ of taps ● (orange)", { c: "orange", size: 10.5 });
      const seq = out.slice(0, i + 1).map((b, q) => (q && q % L === 0 ? "|" : "") + b).join("");
      P.text(x0, 0.6, "output: " + seq.slice(-Math.floor(W2 * 3.4)), { c: "ink", size: 12, base: "middle" });
      // periodic autocorrelation of one period (±1)
      const per = period || L, v = out.slice(0, per).map((b) => 1 - 2 * b), lags = [], R = [];
      for (let n = -per; n <= per; n++) { let r = 0; for (let q = 0; q < per; q++) r += v[q] * v[((q + n) % per + per) % per]; lags.push(n); R.push(r); }
      Q.begin({ xlim: [-per - 1, per + 1], ylim: [-3, per + 2], xlabel: "shift n (chips)", ylabel: "R(n)" });
      lags.forEach((n, q) => Q.seg(n, 0, n, R[q], { c: period === L ? "green" : "red", w: 2 })); Q.pts(lags, R, { c: period === L ? "green" : "red", r: 3 });
      Q.hline(-1, { c: "muted", label: "−1" });
      k.set("L", period || "> 2ᵐ"); k.set("max", L); k.set("is", period === L ? "yes ✓" : "no ✗");
    }
    root._redraw = () => anim.render();
  };

  /* 5 · early-late delay lock loop */
  W.dll = (root) => {
    UI.head(root, "SET THE REPLICA ERROR · PLAY TO CLOSE THE LOOP");
    const k = UI.kpis(root, [["e", "replica error"], ["m", "in metres (C/A)"], ["E", "early"], ["L", "late"], ["D", "E − L"]]);
    const P = UI.canvas(root, 250);
    const c = UI.ctrls(root); let e0 = 0.6, d = 0.5, gain = 0.5, traj = [];
    UI.slider(c, { label: "initial error (chips, + = replica late)", min: -1.2, max: 1.2, step: 0.01, value: e0, fmt: (v) => v.toFixed(2), on: (v) => { e0 = v; run(); anim.seek(0); anim.render(); } });
    UI.slider(c, { label: "early/late spacing ± d (chips)", min: 0.1, max: 0.5, step: 0.05, value: d, fmt: (v) => "±" + v.toFixed(2), on: (v) => { d = v; run(); anim.render(); } });
    UI.slider(c, { label: "loop gain", min: 0.1, max: 1, step: 0.05, value: gain, fmt: (v) => v.toFixed(2), on: (v) => { gain = v; run(); anim.render(); } });
    const R = (t) => Math.max(0, 1 - Math.abs(t));
    function run() { traj = [e0]; let e = e0; for (let i = 0; i < 20; i++) { e = e - gain * (R(e - d) - R(e + d)); traj.push(e); } }
    run();
    const anim = UI.player(root, { steps: 20, stepTime: 0.6, loop: false, label: (i) => `iteration ${i}`, on: (i) => draw(i) });
    function draw(i) {
      const e = traj[i], E = R(e - d), L = R(e + d), x = M.linspace(-1.6, 1.6, 321);
      P.begin({ xlim: [-1.6, 1.6], ylim: [-1.1, 1.15], xlabel: "replica error τ (chips)", ylabel: "correlation" });
      P.line(x, x.map(R), { c: "blue", w: 2.5 }); P.line(x, x.map((t) => R(t - d) - R(t + d)), { c: "purple", w: 1.8, dash: [6, 4] });
      P.hline(0, { c: "muted" });
      P.seg(e - d, 0, e - d, E, { c: "green", w: 2 }); P.pts([e - d], [E], { c: "green", r: 6 });
      P.seg(e + d, 0, e + d, L, { c: "red", w: 2 }); P.pts([e + d], [L], { c: "red", r: 6 });
      P.vline(e, { c: "orange", label: "prompt" });
      P.legendBox([["blue", "R(τ) = 1 − |τ|"], ["purple", "discriminator E − L", [6, 4]], ["green", "early"], ["red", "late"]], { bottom: true });
      k.set("e", e.toFixed(3) + " chip"); k.set("m", (e * 293.05).toFixed(1) + " m"); k.set("E", E.toFixed(2)); k.set("L", L.toFixed(2)); k.set("D", (E - L).toFixed(2) + (Math.abs(E - L) < 0.01 ? " · locked" : E > L ? " → speed up" : " → slow down"));
    }
    root._redraw = () => anim.render();
  };
})();
