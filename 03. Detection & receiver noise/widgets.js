/* Unit 01 · Links, antennas & noise — symbols and widgets */
window.SYMBOLS = {
  A: { n: "A% — coverage", t: "% of Earth", s: "Fraction of the Earth's surface inside the satellite's visibility cone (a spherical cap). Never above 50%." },
  R: { n: "R, r — Earth radius", t: "6371 km", s: "Mean Earth radius used in the coverage and geometry formulas." },
  d: { n: "d — altitude", t: "km", s: "Height of the satellite above the surface. GEO 35 786 km, GNSS ≈ 20 000 km, LEO 300–2000 km." },
  Om: { n: "Ω — solid angle", t: "sr", s: "Solid angle of the beam or of the Earth seen from the satellite. A full sphere is 4π sr." },
  D: { n: "D — directivity", t: "linear (dBi)", s: "Peak radiation intensity over the average: how much the antenna concentrates power. ≈ 4π/Ω." },
  Pr: { n: "P<sub>r</sub> — received power", t: "W", s: "Power delivered by the receiving antenna." },
  Pt: { n: "P<sub>t</sub> — transmitted power", t: "W", s: "Power fed into the transmitting antenna." },
  Gt: { n: "G<sub>t</sub> — transmit gain", t: "linear", s: "Directivity times efficiency of the transmitting antenna." },
  Ae: { n: "A<sub>e</sub> — effective area", t: "m²", s: "The area that collects the incident power density. A<sub>e</sub> = Gλ²/4π." },
  Rr: { n: "R — range", t: "m", s: "Distance between transmitter and receiver." },
  L: { n: "L — losses", t: "≥ 1", s: "All extra losses in the link (atmosphere, cables, pointing…)." },
  EIRP: { n: "EIRP", t: "W or dBW", s: "Equivalent isotropic radiated power = P<sub>t</sub>G<sub>t</sub>: the power an isotropic antenna would need to give the same power density." },
  th: { n: "θ<sub>3dB</sub> — beamwidth", t: "rad", s: "Angular width where the gain is above half of its peak." },
  lam: { n: "λ — wavelength", t: "m", s: "c/f. Beamwidths and phases scale with it." },
  La: { n: "L — aperture length", t: "m", s: "Size of the antenna along the plane of the beam. The beam is ≈ λ/L wide." },
  AF: { n: "E<sub>a</sub> — array factor", t: "pattern", s: "Pattern of N isotropic elements; multiply by the element pattern to get the full array pattern." },
  th0: { n: "θ, θ₀ — angle / steering angle", t: "rad", s: "Direction from broadside; θ₀ is where the beam is steered." },
  Nel: { n: "N — number of elements", t: "count", s: "More elements → narrower beam (≈ λ/Nd) and lower random sidelobe floor." },
  dsp: { n: "d — element spacing", t: "m", s: "Distance between array elements. Too large (≥ λ at broadside) gives grating lobes." },
  H: { n: "H(f) — filter frequency response", t: "complex", s: "The receiving filter. The matched filter has |H| = |S| and opposite phase." },
  S: { n: "S(f) — signal spectrum", t: "complex", s: "Fourier transform of the expected signal s(t)." },
  E: { n: "E — signal energy", t: "J", s: "∫|s(t)|²dt. The matched-filter peak SNR is 2E/N₀." },
  N0: { n: "N₀ — noise spectral density", t: "W/Hz", s: "kT for thermal noise (one-sided)." },
  Pn: { n: "P<sub>N</sub> — noise power", t: "W", s: "Noise power in the bandwidth B." },
  kB: { n: "k — Boltzmann constant", t: "1.38×10⁻²³ J/K", s: "Converts temperature into noise power per hertz (−228.6 dBW/K/Hz)." },
  Tk: { n: "T — noise temperature", t: "K", s: "Temperature of a matched resistor that would produce the same noise." },
  Bn: { n: "B — bandwidth", t: "Hz", s: "Noise bandwidth of the receiver." },
  F: { n: "F — noise figure", t: "≥ 1 (dB)", s: "Degradation of SNR through a device with a 290 K source." },
  TE: { n: "T<sub>E</sub> — equivalent noise temperature", t: "K", s: "(F − 1)·290 K: the extra input noise temperature that represents the device's own noise." },
  T0: { n: "T₀ — reference temperature", t: "290 K", s: "Standard temperature at which F is defined." },
  Ts: { n: "T<sub>s</sub> — system noise temperature", t: "K", s: "Antenna temperature + receiver T<sub>E</sub>. N₀ = kT<sub>s</sub>." },
  G: { n: "G — stage gain", t: "linear", s: "Gain of a stage in the receiving chain; it divides the noise of all stages after it." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const boxAsp = (P) => { P.begin({ xlim: [0, 1], ylim: [0, 1], axes: false }); return (P.x1 - P.x0) / Math.max(1, P.y0 - P.y1); };
  const r = 6371;

  W.orbit = (root) => {
    UI.head(root, "DRAG THE ALTITUDE · HOW MUCH OF THE EARTH CAN YOU SEE?");
    const k = UI.kpis(root, [["A", "coverage"], ["D", "D = (1+d/r)²"], ["rt", "round trip 2d/c"], ["v", "velocity"], ["T", "period"], ["dt", "max time in view"]]);
    const P = UI.canvas(root, (w) => Math.min(300, w * 0.55), { pad: [6, 6, 6, 6] });
    const c = UI.ctrls(root); let d = 35786, inc = 0;
    UI.slider(c, { label: "altitude d (km)", min: 300, max: 40000, step: 1, value: d, fmt: (v) => v.toFixed(0), on: (v) => { d = v; draw(); } });
    UI.slider(c, { label: "inclination (°)", min: 0, max: 180, step: 1, value: inc, fmt: (v) => v + "°", on: (v) => { inc = v; draw(); } });
    function draw() {
      const x = d / r, A = 50 / (1 + r / d), th = Math.acos(1 / (1 + x)), den = 2.2354 * Math.pow(1 + x, -1.5) - 0.1309 * Math.cos(inc * Math.PI / 180);
      const asp = boxAsp(P), hy = Math.max(1.6, 7.5 / asp / 2); P.begin({ xlim: [-1.3, 6.2], ylim: [-hy, hy], axes: false });
      const ex = M.linspace(0, 2 * Math.PI, 200);
      P.fill(ex.map(Math.cos), 0, ex.map(Math.sin), { c: "teal", a: 0.15 });
      P.line(ex.map(Math.cos), ex.map(Math.sin), { c: "teal", w: 1.5 });
      const a = M.linspace(-th, th, 80); P.line(a.map(Math.cos), a.map(Math.sin), { c: "teal", w: 6 });
      const sx = 1 + 3.9 * Math.log(1 + x) / Math.log(1 + 40000 / r);
      P.seg(sx, 0, Math.cos(th), Math.sin(th), { c: "teal", dash: [5, 4], w: 1.5 }); P.seg(sx, 0, Math.cos(th), -Math.sin(th), { c: "teal", dash: [5, 4], w: 1.5 });
      P.seg(0, 0, Math.cos(th), Math.sin(th), { c: "muted", w: 1 }); P.seg(0, 0, sx, 0, { c: "muted", w: 1 });
      P.pts([sx], [0], { c: "orange", r: 7 }); P.text(sx, 0.18, "satellite", { c: "orange", align: "center", base: "bottom" });
      P.text(0.15, 0.12, "θ = " + (th * 180 / Math.PI).toFixed(1) + "°", { c: "muted" });
      P.text(-1.2, -hy + 0.1, "teal arc = visible cap · distance on a log scale", { c: "muted", size: 10.5 });
      k.set("A", A.toFixed(2) + " %"); k.set("D", ((1 + x) ** 2).toFixed(2) + " (" + (10 * Math.log10((1 + x) ** 2)).toFixed(1) + " dBi)");
      k.set("rt", (2 * d / 299792.458 * 1000).toFixed(1) + " ms"); k.set("v", (7.914 / Math.sqrt(1 + x)).toFixed(3) + " km/s");
      k.set("T", (1.405 * (1 + x) ** 1.5).toFixed(2) + " h"); k.set("dt", den <= 2e-3 ? "∞ (geosync.)" : (th / den).toFixed(2) + " h");
    }
    root._redraw = draw; draw();
  };

  W.aperture = (root) => {
    UI.head(root, "DRAG L/λ · WATCH THE BEAM NARROW");
    const k = UI.kpis(root, [["hp", "measured −3 dB width"], ["r", "rule 0.88 λ/L"], ["sl", "first sidelobe"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let L = 8, w = "u";
    UI.slider(c, { label: "aperture length L/λ", min: 1, max: 40, step: 0.5, value: L, fmt: (v) => v + " λ", on: (v) => { L = v; draw(); } });
    UI.select(c, { label: "illumination", options: [["u", "uniform (sinc)"], ["c", "cosine taper"]], value: w, on: (v) => { w = v; draw(); } });
    const F = (u) => { if (w === "u") { const x = Math.PI * L * u; return Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x; } const a = 2 * L * u; if (Math.abs(Math.abs(a) - 1) < 1e-9) return Math.PI / 4; return Math.cos(Math.PI * L * u) / (1 - a * a); };
    function draw() {
      const span = Math.min(90, Math.max(8, 6 * 57.3 / L)), th = M.linspace(-span, span, 900);
      const g = th.map((t) => Math.max(20 * Math.log10(Math.abs(F(Math.sin(t * Math.PI / 180))) + 1e-6), -50));
      let hp = 0; for (let t = 0; t < span; t += 0.001) if (20 * Math.log10(Math.abs(F(Math.sin(t * Math.PI / 180)))) < -3) { hp = 2 * t; break; }
      P.begin({ xlim: [-span, span], ylim: [-50, 2], xlabel: "angle θ (deg)", ylabel: "gain (dB)" });
      P.hline(-3, { c: "red", label: "−3 dB" }); P.line(th, g, { c: "teal", w: 2.2 });
      k.set("hp", hp.toFixed(2) + "°"); k.set("r", (0.88 / L * 57.2958).toFixed(2) + "°"); k.set("sl", w === "u" ? "−13.3 dB" : "≈ −23 dB");
    }
    root._redraw = draw; draw();
  };

  W.array = (root) => {
    UI.head(root, "CHANGE SPACING AND STEERING · WHEN DO GRATING LOBES APPEAR?");
    const k = UI.kpis(root, [["bw", "beamwidth"], ["gl", "grating lobes"], ["lim", "limit 1/(1+|sinθ₀|)"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let N = 16, d = 0.5, t0 = 0;
    UI.slider(c, { label: "elements N", min: 2, max: 32, step: 1, value: N, on: (v) => { N = v; draw(); } });
    UI.slider(c, { label: "spacing d/λ", min: 0.25, max: 2, step: 0.05, value: d, fmt: (v) => v.toFixed(2), on: (v) => { d = v; draw(); } });
    UI.slider(c, { label: "steering θ₀", min: -60, max: 60, step: 1, value: t0, fmt: (v) => v + "°", on: (v) => { t0 = v; draw(); } });
    function draw() {
      const s0 = Math.sin(t0 * Math.PI / 180), th = M.linspace(-90, 90, 1400);
      const g = th.map((t) => { const p = Math.PI * d * (Math.sin(t * Math.PI / 180) - s0), dn = Math.sin(p); const v = Math.abs(dn) < 1e-9 ? 1 : Math.abs(Math.sin(N * p) / (N * dn)); return Math.max(20 * Math.log10(v + 1e-6), -40); });
      const gl = []; for (let q = -6; q <= 6; q++) { if (!q) continue; const s = s0 + q / d; if (Math.abs(s) <= 1) gl.push(Math.asin(s) * 180 / Math.PI); }
      P.begin({ xlim: [-90, 90], ylim: [-40, 2], xlabel: "angle θ (deg)", ylabel: "|E_a| (dB)" });
      P.vline(t0, { c: "teal", label: "θ₀" }); gl.forEach((x) => P.vline(x, { c: "red", label: "grating" }));
      P.line(th, g, { c: "teal", w: 2 });
      const lim = 1 / (1 + Math.abs(s0));
      k.set("bw", (0.886 / (N * d * Math.cos(t0 * Math.PI / 180)) * 57.2958).toFixed(2) + "°"); k.set("gl", gl.length ? gl.length + " ✗" : "none ✓"); k.set("lim", lim.toFixed(3) + (d < lim ? " (ok)" : " (exceeded)"));
    }
    root._redraw = draw; draw();
  };

  W.matched = (root) => {
    UI.head(root, "LENGTHEN THE PULSE · THE FILTERED PEAK RISES ABOVE THE NOISE");
    const k = UI.kpis(root, [["E", "energy (A²τ)"], ["snr", "peak SNR = 2E/N₀"]]);
    const split = UI.el("div", "split"); root.append(split);
    const P1 = UI.canvas(split, 200), P2 = UI.canvas(split, 200);
    const c = UI.ctrls(root); let tau = 40, A = 0.8;
    UI.slider(c, { label: "pulse length τ (samples)", min: 2, max: 80, step: 1, value: tau, on: (v) => { tau = v; draw(); } });
    UI.slider(c, { label: "amplitude A (noise σ = 1)", min: 0.2, max: 2, step: 0.05, value: A, fmt: (v) => v.toFixed(2), on: (v) => { A = v; draw(); } });
    const n = 300, rnd = M.rng(7), noise = Array.from({ length: n }, () => rnd.normal());
    function draw() {
      const t0 = 110, x = M.linspace(0, n - 1, n), s = x.map((i) => (i >= t0 && i < t0 + tau ? A : 0)), rx = s.map((v, i) => v + noise[i]);
      const y = x.map((i) => { let a = 0; for (let j = 0; j < tau; j++) { const m = i - tau + 1 + j; if (m >= 0) a += rx[m] * A; } return a; });
      const sd = A * Math.sqrt(tau);
      P1.begin({ xlim: [0, n], ylim: [-4, 4.5], xlabel: "time (samples)", ylabel: "received", title: "pulse + noise" });
      P1.line(x, rx, { c: "muted", w: 1 }); P1.line(x, s, { c: "teal", w: 2.5 });
      P2.begin({ xlim: [0, n], ylim: [-4, Math.max(8, A * A * tau / sd + 3)], xlabel: "time (samples)", ylabel: "output / σ_out" });
      P2.line(x, y.map((v) => v / sd), { c: "orange", w: 1.8 }); P2.vline(t0 + tau - 1, { c: "teal", label: "t₀" });
      k.set("E", (A * A * tau).toFixed(1)); k.set("snr", (2 * A * A * tau / 2).toFixed(1) + " → " + (10 * Math.log10(A * A * tau)).toFixed(1) + " dB");
    }
    root._redraw = draw; draw();
  };

  W.noise = (root) => {
    UI.head(root, "MOVE THE STAGES · WHO DOMINATES THE SYSTEM TEMPERATURE?");
    const k = UI.kpis(root, [["ts", "T_s"], ["te", "receiver T_E"], ["f", "receiver F"]]);
    const P = UI.canvas(root, 190);
    const c = UI.ctrls(root); const v = { tin: 50, t1: 50, g1: 23, t2: 500, g2: -10, t3: 1000 };
    [["tin", "antenna T_in (K)", 5, 300, 1], ["t1", "stage 1 T_E1 (K)", 5, 600, 5], ["g1", "stage 1 gain G₁ (dB)", -10, 40, 1], ["t2", "stage 2 T_E2 (K)", 50, 3000, 10], ["g2", "stage 2 gain G₂ (dB)", -15, 30, 1], ["t3", "stage 3 T_E3 (K)", 50, 5000, 10]]
      .forEach(([key, label, a, b, s]) => UI.slider(c, { label, min: a, max: b, step: s, value: v[key], on: (x) => { v[key] = x; draw(); } }));
    function draw() {
      const G1 = 10 ** (v.g1 / 10), G2 = 10 ** (v.g2 / 10), parts = [v.tin, v.t1, v.t2 / G1, v.t3 / (G1 * G2)], Ts = parts.reduce((a, b) => a + b, 0), TE = Ts - v.tin;
      const mx = Math.max(...parts) * 1.25, lab = ["T_in", "T_E1", "T_E2/G1", "T_E3/(G1G2)"], col = ["olive", "teal", "orange", "red"];
      P.begin({ xlim: [0, mx], ylim: [-0.5, 3.6], axes: false });
      parts.forEach((p, i) => { const y = 3 - i; P.rect(mx * 0.22, y - 0.32, mx * 0.22 + p * 0.74, y + 0.32, { c: col[i], a: 0.75 }); P.text(0, y, lab[i], { c: "ink", base: "middle" }); P.text(mx * 0.22 + p * 0.74 + mx * 0.01, y, p.toFixed(1) + " K", { c: "muted", base: "middle" }); });
      k.set("ts", Ts.toFixed(1) + " K"); k.set("te", TE.toFixed(1) + " K"); k.set("f", (10 * Math.log10(1 + TE / 290)).toFixed(2) + " dB");
    }
    root._redraw = draw; draw();
  };
})();
