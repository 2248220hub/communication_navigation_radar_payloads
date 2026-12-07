/* Navigation solution, accuracy & augmentation — symbols and widgets (Prof. P. Lombardo, Satellite Payloads, Part 2). */
window.SYMBOLS = {
  dS: { n: "ΔS — extra path", t: "m", s: "Measured minus true path length; becomes a pseudorange error when the delay is multiplied by c." },
  n: { n: "n — refractive index", t: "—", s: "Ratio c/v. In vacuum n = 1; any n > 1 lengthens the optical path." },
  f: { n: "f — carrier frequency", t: "Hz", s: "The ionospheric delay goes as 1/f²: L2 (1227.60 MHz) is delayed (f₁/f₂)² = 1.65 times more than L1 (1575.42 MHz)." },
  STEC: { n: "STEC — slant total electron content", t: "TECU = 10¹⁶ el/m²", s: "Electrons in a 1 m² column along the line of sight. 1 TECU ≈ 0.16 m of delay at L1." },
  Fo: { n: "F — obliquity factor", t: "—", s: "Ratio slant/vertical path through the ionospheric shell: 1 at zenith, ≈ 3 at the horizon (h_I = 350 km)." },
  El: { n: "E — satellite elevation", t: "°", s: "Angle of the satellite above the horizon. Low elevation = longer path in the atmosphere." },
  H: { n: "H — geometry matrix", t: "N × 4", s: "Rows [aₓ a_y a_z 1]: direction cosines to each satellite and 1 for the clock. Used both to solve the position and to get the DOP." },
  sU: { n: "σ_UERE — user equivalent range error", t: "m", s: "1σ of the pseudorange error, the RSS of all sources (clock, ephemeris, atmosphere, multipath, noise…)." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const boxAsp = (P) => { P.begin({ xlim: [0, 1], ylim: [0, 1], axes: false }); return (P.x1 - P.x0) / Math.max(1, P.y0 - P.y1); };
  const f1 = 1575.42e6, f2 = 1227.6e6, Re = 6378, D2R = Math.PI / 180;
  const inv = (A) => { // Gauss-Jordan inverse of a small square matrix
    const n = A.length, m = A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j; [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i]; if (Math.abs(d) < 1e-12) return null; for (let q = 0; q < 2 * n; q++) m[i][q] /= d; for (let j = 0; j < n; j++) if (j !== i) { const f = m[j][i]; for (let q = 0; q < 2 * n; q++) m[j][q] -= f * m[i][q]; } }
    return m.map((r) => r.slice(n));
  };
  const AtA = (H) => H[0].map((_, i) => H[0].map((_, j) => H.reduce((s, r) => s + r[i] * r[j], 0)));
  const Atb = (H, b) => H[0].map((_, i) => H.reduce((s, r, k) => s + r[i] * b[k], 0));
  const mv = (A, x) => A.map((r) => r.reduce((s, v, j) => s + v * x[j], 0));

  /* 1 · ionospheric delay vs elevation */
  W.iono = (root) => {
    UI.head(root, "SET TEC AND ELEVATION · COMPARE L1 AND L2");
    const k = UI.kpis(root, [["F", "obliquity F"], ["S", "STEC"], ["d1", "L1 delay"], ["d2", "L2 delay"], ["r", "L2 / L1"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let V = 10, El = 30, h = 350;
    UI.slider(c, { label: "vertical TEC (TECU)", min: 1, max: 100, step: 1, value: V, fmt: (v) => v + " TECU", on: (v) => { V = v; draw(); } });
    UI.slider(c, { label: "elevation E", min: 0, max: 90, step: 1, value: El, fmt: (v) => v + "°", on: (v) => { El = v; draw(); } });
    UI.select(c, { label: "layer height h_I", options: [["350", "350 km (single layer)"], ["400", "400 km (WAAS)"]], value: "350", on: (v) => { h = +v; draw(); } });
    UI.legend(root, [["blue", "L1 code delay"], ["orange", "L2 code delay"], ["green", "iono-free residual"]]);
    const F = (e) => 1 / Math.sqrt(1 - (Re * Math.cos(e * D2R) / (Re + h)) ** 2);
    const d = (e, f) => 40.3 * F(e) * V * 1e16 / f ** 2;
    function draw() {
      const e = M.linspace(0, 90, 181), top = d(0, f2) * 1.1;
      P.begin({ xlim: [0, 90], ylim: [0, top], xlabel: "elevation (°)", ylabel: "delay (m)" });
      P.line(e, e.map((x) => d(x, f1)), { c: "blue", w: 2.5 }); P.line(e, e.map((x) => d(x, f2)), { c: "orange", w: 2.5 });
      P.line(e, e.map(() => 0), { c: "green", w: 2, dash: [6, 4] });
      P.vline(El, { c: "muted" }); P.pts([El, El], [d(El, f1), d(El, f2)], { c: "ink", r: 5 });
      k.set("F", F(El).toFixed(2)); k.set("S", (F(El) * V).toFixed(1) + " TECU"); k.set("d1", d(El, f1).toFixed(2) + " m"); k.set("d2", d(El, f2).toFixed(2) + " m"); k.set("r", (f1 ** 2 / f2 ** 2).toFixed(3));
    }
    root._redraw = draw; draw();
  };

  /* 2 · Gauss-Newton navigation solution (2-D + clock) */
  W.lsq = (root) => {
    UI.head(root, "STEP THE ITERATIONS · START FROM THE CENTRE OF THE EARTH");
    const k = UI.kpis(root, [["it", "iteration"], ["dx", "‖Δx‖"], ["err", "position error"], ["b", "clock bias est. / true"]]);
    const P = UI.canvas(root, (w) => Math.min(340, w * 0.62), { pad: [6, 6, 6, 6] });
    const c = UI.ctrls(root); let sig = 5, bias = 300, nsat = 5, seed = 7, iters = [];
    const U = [0.12 * Re, 0.993 * Re], R = 26560;
    const S = [-62, -30, -5, 25, 55].map((a) => [R * Math.sin(a * D2R), R * Math.cos(a * D2R)]);
    UI.slider(c, { label: "pseudorange noise σ (km)", min: 0, max: 40, step: 1, value: sig, fmt: (v) => v + " km", on: (v) => { sig = v; solve(); anim.render(); } });
    UI.slider(c, { label: "true clock bias c·δt (km)", min: -3000, max: 3000, step: 50, value: bias, fmt: (v) => v + " km", on: (v) => { bias = v; solve(); anim.render(); } });
    UI.select(c, { label: "satellites used", options: [["3", "3 (exactly determined in 2-D)"], ["5", "5 (least squares)"]], value: "5", on: (v) => { nsat = +v; solve(); anim.render(); } });
    UI.button(UI.btns(c), "new noise draw", () => { seed++; solve(); anim.render(); });
    function solve() {
      const r = M.rng(seed), sats = nsat === 5 ? S : [S[0], S[2], S[4]];
      const rho = sats.map((s) => Math.hypot(s[0] - U[0], s[1] - U[1]) + bias + sig * r.normal());
      let x = [0, 0, 0]; iters = [{ x: x.slice(), dx: NaN }];
      for (let i = 0; i < 7; i++) {
        const H = [], dr = [];
        sats.forEach((s, j) => { const d = Math.hypot(s[0] - x[0], s[1] - x[1]); H.push([-(s[0] - x[0]) / d, -(s[1] - x[1]) / d, 1]); dr.push(rho[j] - (d + x[2])); });
        const dx = mv(inv(AtA(H)), Atb(H, dr)); x = x.map((v, q) => v + dx[q]); iters.push({ x: x.slice(), dx: Math.hypot(...dx) });
      }
    }
    solve();
    const anim = UI.player(root, { steps: 7, stepTime: 1.1, loop: false, label: (i) => `iteration ${i}`, on: (i) => draw(i) });
    function draw(i) {
      const asp = boxAsp(P), y0 = -1.15 * Re, y1 = 1.08 * R, hx = Math.max(1.1 * R, (y1 - y0) * asp / 2);
      P.begin({ xlim: [-hx, hx], ylim: [y0, y1], axes: false });
      const t = M.linspace(0, 2 * Math.PI, 200); P.fill(t.map((u) => Re * Math.cos(u)), 0, t.map((u) => Re * Math.sin(u)), { c: "blue", a: 0.12 }); P.line(t.map((u) => Re * Math.cos(u)), t.map((u) => Re * Math.sin(u)), { c: "blue", w: 1.2 });
      const used = nsat === 5 ? [0, 1, 2, 3, 4] : [0, 2, 4];
      S.forEach((s, j) => { const on = used.includes(j); P.seg(s[0], s[1], U[0], U[1], { c: on ? "line" : "faint", w: 1, dash: [3, 4] }); P.pts([s[0]], [s[1]], { c: on ? "orange" : "faint", r: 6 }); });
      const path = iters.slice(0, i + 1).map((s) => s.x); P.line(path.map((p) => p[0]), path.map((p) => p[1]), { c: "purple", w: 2 }); P.pts(path.map((p) => p[0]), path.map((p) => p[1]), { c: "purple", r: 4 });
      P.pts([U[0]], [U[1]], { c: "red", r: 5 }); P.text(U[0] + 600, U[1] + 600, "true user", { c: "red", base: "bottom" });
      P.text(-hx + 400, y0 + 600, "purple: guesses · orange: satellites", { c: "muted", size: 10.5, base: "bottom" });
      const x = iters[i].x; k.set("it", i); k.set("dx", i ? M.fmt(iters[i].dx, 3) + " km" : "—"); k.set("err", M.fmt(Math.hypot(x[0] - U[0], x[1] - U[1]), 3) + " km"); k.set("b", x[2].toFixed(0) + " / " + bias + " km");
    }
    root._redraw = () => anim.render();
  };

  /* 3 · sky plot → DOP */
  W.skyplot = (root) => {
    UI.head(root, "DRAG SATELLITES ON THE SKY PLOT · WATCH THE DOP");
    const k = UI.kpis(root, [["n", "satellites used"], ["G", "GDOP"], ["P", "PDOP"], ["HV", "HDOP · VDOP"], ["e3", "PDOP·UERE"], ["v95", "95% vert. 2·VDOP·UERE"]]);
    const P = UI.canvas(root, (w) => Math.min(340, w * 0.7), { pad: [6, 6, 6, 6] });
    const c = UI.ctrls(root);
    const good = [[0, 75], [60, 20], [130, 30], [200, 25], [270, 35], [330, 15]], bad = [[30, 55], [45, 60], [60, 50], [40, 70], [55, 45], [35, 40]];
    let sk = good.map((s) => s.slice()), mask = 5, ue = 8, dragI = -1;
    UI.slider(c, { label: "mask angle", min: 0, max: 40, step: 1, value: mask, fmt: (v) => v + "°", on: (v) => { mask = v; draw(); } });
    UI.slider(c, { label: "σ_UERE (m)", min: 1, max: 35, step: 0.5, value: ue, fmt: (v) => v + " m", on: (v) => { ue = v; draw(); } });
    const bt = UI.btns(c); UI.button(bt, "spread out", () => { sk = good.map((s) => s.slice()); draw(); }); UI.button(bt, "clustered", () => { sk = bad.map((s) => s.slice()); draw(); });
    const toXY = (az, el) => { const r = (90 - el) / 90; return [r * Math.sin(az * D2R), r * Math.cos(az * D2R)]; };
    const pos = (e) => { const b = P.c.getBoundingClientRect(); return P.inv(e.clientX - b.left, e.clientY - b.top); };
    P.c.style.touchAction = "none";
    P.c.addEventListener("pointerdown", (e) => { const [x, y] = pos(e); let best = 0.15; sk.forEach((s, i) => { const [sx, sy] = toXY(...s), d = Math.hypot(sx - x, sy - y); if (d < best) { best = d; dragI = i; } }); if (dragI >= 0) P.c.setPointerCapture(e.pointerId); });
    P.c.addEventListener("pointermove", (e) => { if (dragI < 0) return; const [x, y] = pos(e), r = Math.min(1, Math.hypot(x, y)); sk[dragI] = [((Math.atan2(x, y) / D2R) + 360) % 360, 90 - 90 * r]; draw(); });
    P.c.addEventListener("pointerup", () => { dragI = -1; });
    function draw() {
      const asp = boxAsp(P), hy = 1.12, hx = hy * asp;
      P.begin({ xlim: [-hx, hx], ylim: [-hy, hy], axes: false });
      const t = M.linspace(0, 2 * Math.PI, 160);
      [1, 2 / 3, 1 / 3].forEach((r) => P.line(t.map((u) => r * Math.cos(u)), t.map((u) => r * Math.sin(u)), { c: "line", w: 1 }));
      const mr = (90 - mask) / 90; P.fill(t.map((u) => Math.cos(u)), 0, t.map((u) => Math.sin(u)), { c: "slate", a: 0.0 });
      P.line(t.map((u) => mr * Math.cos(u)), t.map((u) => mr * Math.sin(u)), { c: "red", w: 1.5, dash: [5, 4] });
      P.seg(-1, 0, 1, 0, { c: "line", w: 1 }); P.seg(0, -1, 0, 1, { c: "line", w: 1 });
      [["N", 0, 1.04], ["E", 1.06, 0], ["S", 0, -1.1], ["W", -1.08, 0]].forEach(([s, x, y]) => P.text(x, y, s, { c: "muted", align: "center", base: "bottom", bold: true }));
      const use = sk.filter((s) => s[1] >= mask);
      sk.forEach((s, i) => { const [x, y] = toXY(...s), on = s[1] >= mask; P.pts([x], [y], { c: on ? "purple" : "faint", r: 9, stroke: "ink" }); P.text(x, y - 0.075, "G" + (i + 1), { c: on ? "ink" : "muted", align: "center", base: "top", size: 10 }); });
      P.text(-hx + 0.05, hy - 0.04, "zenith · horizon · red = mask", { c: "muted", size: 10, base: "top" });
      const H = use.map(([az, el]) => [-Math.cos(el * D2R) * Math.sin(az * D2R), -Math.cos(el * D2R) * Math.cos(az * D2R), -Math.sin(el * D2R), 1]);
      const D = H.length >= 4 ? inv(AtA(H)) : null;
      k.set("n", use.length);
      if (!D) { ["G", "P", "HV", "e3", "v95"].forEach((q) => k.set(q, "need ≥ 4")); return; }
      const G = Math.sqrt(D[0][0] + D[1][1] + D[2][2] + D[3][3]), PD = Math.sqrt(D[0][0] + D[1][1] + D[2][2]), HD = Math.sqrt(D[0][0] + D[1][1]), VD = Math.sqrt(D[2][2]);
      k.set("G", G.toFixed(2)); k.set("P", PD.toFixed(2) + (PD < 6 ? " ✓ < 6" : " ✗ ≥ 6")); k.set("HV", HD.toFixed(2) + " · " + VD.toFixed(2)); k.set("e3", (PD * ue).toFixed(1) + " m"); k.set("v95", (2 * VD * ue).toFixed(1) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 4 · error budget bars */
  W.budget = (root) => {
    UI.head(root, "PICK A SERVICE · WHICH TERM DOMINATES THE UERE?");
    const k = UI.kpis(root, [["u", "UERE (RSS)"], ["s", "slide total"], ["p", "3-D ≈ PDOP·UERE"], ["dom", "dominant term"]]);
    const EB = [["clock stability", 3.0, 3.0, 3.0, 0], ["perturbation predict.", 1.0, 1.0, 1.0, 0], ["selective availability", 0, 32.3, 0, 0], ["space: other", 0.5, 0.5, 0.5, 0], ["ephemeris prediction", 4.2, 4.2, 4.2, 0], ["control: other", 0.9, 0.9, 0.9, 0], ["ionosphere", 2.3, 5.0, 5.0, 0], ["troposphere", 2.0, 1.5, 1.5, 0], ["receiver noise", 1.5, 1.5, 1.5, 1.5], ["multipath", 1.2, 2.5, 2.5, 2.5], ["interchannel", 0.5, 0.5, 0.5, 0.5]];
    const seg = ["blue", "blue", "blue", "blue", "teal", "teal", "orange", "orange", "orange", "orange", "orange"], slide = [6.6, 33.3, 8.0, 3.3];
    const P = UI.canvas(root, 300);
    const c = UI.ctrls(root); let sc = 2, pd = 2;
    UI.select(c, { label: "scenario", options: [["0", "PPS (P(Y), dual freq.)"], ["1", "SPS with SA"], ["2", "SPS without SA"], ["3", "SPS with SA + LADGPS"]], value: "2", on: (v) => { sc = +v; draw(); } });
    UI.slider(c, { label: "PDOP", min: 1, max: 8, step: 0.1, value: pd, fmt: (v) => v.toFixed(1), on: (v) => { pd = v; draw(); } });
    UI.legend(root, [["blue", "space segment"], ["teal", "control segment"], ["orange", "user"]]);
    function draw() {
      const vals = EB.map((r) => r[sc + 1]), xmax = sc === 1 ? 34 : 6, n = EB.length;
      P.begin({ xlim: [-xmax * 0.9, xmax], ylim: [-0.5, n - 0.3], xlabel: "1σ (m)", axes: false });
      P.seg(0, -0.4, 0, n - 0.4, { c: "ink", w: 1 });
      EB.forEach((r, i) => { const y = n - 1 - i; P.text(-0.02 * xmax, y, r[0], { c: "ink", align: "right", base: "middle", size: 11 }); if (vals[i] > 0) P.rect(0, y - 0.32, vals[i], y + 0.32, { c: seg[i], a: 0.75 }); P.text(vals[i] + 0.015 * xmax, y, vals[i].toFixed(1), { c: "muted", base: "middle", size: 10.5 }); });
      const rss = Math.sqrt(vals.reduce((s, v) => s + v * v, 0)), mx = vals.indexOf(Math.max(...vals));
      k.set("u", rss.toFixed(2) + " m"); k.set("s", slide[sc].toFixed(1) + " m"); k.set("p", (pd * rss).toFixed(1) + " m"); k.set("dom", EB[mx][0]);
    }
    root._redraw = draw; draw();
  };
})();
