/* Radar equation & detection — symbols and widgets (Prof. P. Lombardo, Satellite Payloads, Part 3). */
window.SYMBOLS = {
  Pr: { n: "P_r — received echo power", t: "W", s: "What comes back to the radar. Falls as 1/R⁴: −12 dBW at 100 m, −156 dBW at 400 km in the slide example." },
  Pt: { n: "P_t — transmitted peak power", t: "W", s: "Slide example: 32 kW (45 dBW)." },
  Gt: { n: "G_t — transmit antenna gain", t: "—", s: "Concentrates the power toward the target (35 dB in the example)." },
  rcs: { n: "σ — radar cross section", t: "m² (dBsm)", s: "How much power a target intercepts and re-radiates back toward the radar, as if it were an isotropic scatterer of that area." },
  R: { n: "R — range to the target", t: "m", s: "Appears to the 4th power: the signal spreads on the way out and again on the way back." },
  Aer: { n: "A_er — effective receive aperture", t: "m²", s: "Collects the echo power density; A_er = Gλ²/4π." },
  L: { n: "L — losses", t: "—", s: "System and propagation losses (10 dB in the example)." },
  Pn: { n: "P_N — noise power", t: "W", s: "kT₀BF: −139 dBW for 1 MHz and F = 5 dB." },
  kB: { n: "k — Boltzmann constant", t: "1.38×10⁻²³ J/K", s: "kT₀ = −204 dBW/Hz at 290 K." },
  T0: { n: "T₀ — reference temperature", t: "290 K", s: "Standard temperature used with the noise figure." },
  B: { n: "B — receiver bandwidth", t: "Hz", s: "≈ 1/τ_P for a rectangular pulse. More bandwidth = finer range resolution but more noise." },
  F: { n: "F — noise figure", t: "dB", s: "Extra noise added by the receiver relative to an ideal one at T₀." },
  Pfa: { n: "P_FA — false-alarm probability", t: "0…1", s: "Probability that noise alone crosses the threshold in a cell. Fixed by design (Neyman–Pearson), e.g. 10⁻⁶." },
  Th: { n: "T — detection threshold", t: "amplitude", s: "Set from the noise level only, so it is constant with range." },
  fd: { n: "f_d — Doppler frequency", t: "Hz", s: "2v_r/λ: two-way, so twice the one-way shift." },
  vr: { n: "v_r — radial velocity", t: "m/s", s: "Component of the target velocity along the line of sight." },
  lam: { n: "λ — wavelength", t: "m", s: "c/f. 0.2 m at 1.5 GHz." },
  To: { n: "T_obs — observation time", t: "s", s: "Sets the Doppler resolution 1/T_obs." },
  Rna: { n: "R_na — unambiguous range", t: "m", s: "Farthest range whose echo arrives before the next pulse: c·PRT/2." },
  PRT: { n: "PRT — pulse repetition time", t: "s", s: "1/PRF. Longer PRT = farther unambiguous range but coarser Doppler sampling." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const C0 = 299792458, db = (x) => 10 * Math.log10(x);

  /* 1 · R⁴ law with compression and integration */
  W.r4 = (root) => {
    UI.head(root, "MOVE THE TARGET · WIN BACK THE FAR RANGE WITH K AND N");
    const k = UI.kpis(root, [["s", "single-pulse SNR"], ["g", "gain 10logK + 10logN"], ["t", "total SNR"], ["rb", "blind range (τ = 1 µs × K)"]]);
    const P = UI.canvas(root, 270);
    const c = UI.ctrls(root); let lr = Math.log10(400), K = 60, N = 18;
    UI.slider(c, { label: "target range", min: -1, max: 3, step: 0.001, value: lr, fmt: (v) => { const R = 10 ** v; return R < 1 ? (R * 1000).toFixed(0) + " m" : R.toFixed(R < 10 ? 2 : 0) + " km"; }, on: (v) => { lr = v; draw(); } });
    UI.slider(c, { label: "compression ratio K", min: 1, max: 1000, step: 1, value: K, fmt: (v) => v, on: (v) => { K = v; draw(); } });
    UI.slider(c, { label: "integrated pulses N", min: 1, max: 64, step: 1, value: N, fmt: (v) => v, on: (v) => { N = v; draw(); } });
    UI.legend(root, [["slate", "single pulse (slide table)"], ["purple", "with K and N"], ["faint", "if it fell like R² (one-way)"], ["green", "13.3 dB: P_D 0.9 at P_FA 10⁻⁶"]]);
    const S = (R) => 127 - 40 * Math.log10(R / 0.1);
    function draw() {
      const g = db(K) + db(N), R = 10 ** lr, x = M.logspace(-1, 3, 200);
      P.begin({ xlim: [0.1, 1000], ylim: [-40, 140], xlog: true, xlabel: "range (km)", ylabel: "SNR (dB)" });
      P.line(x, x.map((r) => 127 - 20 * Math.log10(r / 0.1)), { c: "faint", w: 1.5, dash: [4, 4] });
      P.line(x, x.map(S), { c: "slate", w: 2 }); P.line(x, x.map((r) => S(r) + g), { c: "purple", w: 2.5 });
      P.hline(13.3, { c: "green" }); P.vline(R, { c: "orange" }); P.pts([R], [Math.max(-40, Math.min(140, S(R) + g))], { c: "orange", r: 6 });
      const tot = S(R) + g;
      k.set("s", S(R).toFixed(1) + " dB"); k.set("g", "+" + g.toFixed(1) + " dB"); k.set("t", tot.toFixed(1) + " dB " + (tot >= 13.3 ? "✓" : tot >= 13.2 ? "≈ threshold" : "✗")); k.set("rb", (C0 * 1e-6 * K / 2 / 1000).toFixed(2) + " km");
    }
    root._redraw = draw; draw();
  };

  /* 2 · threshold vs noise in range cells */
  W.detect = (root) => {
    UI.head(root, "RAISE THE THRESHOLD · WATCH FALSE ALARMS VS DETECTIONS");
    const k = UI.kpis(root, [["pfa", "P_FA = exp(−T²/2σ²)"], ["fa", "false alarms in trace"], ["hit", "target detected here?"], ["pd", "P_D (4000 trials)"]]);
    const P = UI.canvas(root, 250);
    const c = UI.ctrls(root); let th = 11.4, snr = 13.3, seed = 3;
    UI.slider(c, { label: "threshold T²/2σ² (dB above noise power)", min: 0, max: 16, step: 0.1, value: th, fmt: (v) => v.toFixed(1) + " dB", on: (v) => { th = v; draw(); } });
    UI.slider(c, { label: "target SNR", min: -5, max: 25, step: 0.1, value: snr, fmt: (v) => v.toFixed(1) + " dB", on: (v) => { snr = v; draw(); } });
    UI.button(UI.btns(c), "new noise realisation", () => { seed++; draw(); });
    const NC = 300, TG = 200;
    function draw() {
      const r = M.rng(seed), A = Math.sqrt(2 * 10 ** (snr / 10)), T2 = 10 ** (th / 10); let fa = 0;
      const ys = []; for (let i = 0; i < NC; i++) { const re = r.normal() + (i === TG ? A : 0), im = r.normal(), p = (re * re + im * im) / 2; if (i !== TG && p > T2) fa++; ys.push(db(Math.max(p, 1e-4))); }
      const q = M.rng(99); let det = 0; for (let t = 0; t < 4000; t++) { const re = q.normal() + A, im = q.normal(); if ((re * re + im * im) / 2 > T2) det++; }
      P.begin({ xlim: [0, NC], ylim: [-25, Math.max(30, snr + 8)], xlabel: "range cell", ylabel: "|r|²/2σ² (dB)" });
      P.line(M.linspace(0, NC - 1, NC), ys, { c: "slate", w: 1 });
      P.hline(th, { c: "red", label: "threshold" }); P.pts([TG], [ys[TG]], { c: "purple", r: 6 }); P.text(TG - 6, ys[TG] + 1, "target", { c: "purple", base: "bottom", align: "right" });
      k.set("pfa", M.fmt(Math.exp(-T2), 3)); k.set("fa", fa + " / " + (NC - 1)); k.set("hit", ys[TG] > th ? "yes ✓" : "no ✗"); k.set("pd", (det / 4000).toFixed(3));
    }
    root._redraw = draw; draw();
  };

  /* 3 · monopulse Σ/Δ + Doppler */
  W.monopulse = (root) => {
    UI.head(root, "MOVE THE TARGET OFF BORESIGHT · READ THE ANGLE FROM Δ/Σ");
    const k = UI.kpis(root, [["r", "Δ/Σ at target"], ["fd", "Doppler f_d = 2v_r/λ"], ["df", "Doppler resolution 1/T_obs"], ["dv", "velocity resolution λ/2T_obs"]]);
    const P = UI.canvas(root, 250);
    const c = UI.ctrls(root); let a = 0.2, v = 200, f = 1.5, To = 2.5;
    UI.slider(c, { label: "angle off boresight (beamwidths)", min: -0.8, max: 0.8, step: 0.01, value: a, fmt: (x) => x.toFixed(2), on: (x) => { a = x; draw(); } });
    UI.slider(c, { label: "radial speed v_r (m/s)", min: 0, max: 1000, step: 5, value: v, fmt: (x) => x + " m/s", on: (x) => { v = x; draw(); } });
    UI.slider(c, { label: "carrier (GHz)", min: 0.5, max: 10, step: 0.1, value: f, fmt: (x) => x.toFixed(1) + " GHz", on: (x) => { f = x; draw(); } });
    UI.slider(c, { label: "T_obs (ms)", min: 0.25, max: 20, step: 0.25, value: To, fmt: (x) => x + " ms", on: (x) => { To = x; draw(); } });
    const G = (x) => Math.exp(-2.7726 * x * x), sq = 0.35, S = (x) => G(x - sq) + G(x + sq), D = (x) => G(x - sq) - G(x + sq), s0 = S(0);
    function draw() {
      const x = M.linspace(-1, 1, 241), xr = M.linspace(-0.8, 0.8, 161);
      P.begin({ xlim: [-1, 1], ylim: [-1.1, 1.15], xlabel: "angle off boresight (beamwidths)", ylabel: "normalised" });
      P.line(x, x.map((t) => S(t) / s0), { c: "purple", w: 2.5 }); P.line(x, x.map((t) => D(t) / s0), { c: "orange", w: 2.5 }); P.line(xr, xr.map((t) => D(t) / S(t)), { c: "green", w: 2, dash: [5, 4] });
      P.hline(0, { c: "muted" }); P.vline(a, { c: "ink" }); P.pts([a], [D(a) / S(a)], { c: "green", r: 6 });
      P.legendBox([["purple", "Σ sum"], ["orange", "Δ difference"], ["green", "Δ/Σ", [5, 4]]], { bottom: true });
      const lam = C0 / (f * 1e9), fd = 2 * v / lam;
      k.set("r", (D(a) / S(a)).toFixed(3) + (Math.abs(a) < 0.005 ? " (boresight)" : a > 0 ? " → right" : " → left")); k.set("fd", (fd / 1000).toFixed(3) + " kHz"); k.set("df", (1 / To).toFixed(3) + " kHz"); k.set("dv", (lam / (2 * To * 1e-3)).toFixed(2) + " m/s");
    }
    root._redraw = draw; draw();
  };

  /* 4 · PRF chooser + horizon */
  W.prf = (root) => {
    UI.head(root, "CHOOSE A PRF · WHICH AMBIGUITY DO YOU ACCEPT?");
    const k = UI.kpis(root, [["rna", "R_na = c·PRT/2"], ["amb", "2f_d,max / PRF"], ["mode", "regime"], ["hor", "radio horizon"]]);
    const P = UI.canvas(root, 230);
    const c = UI.ctrls(root); let lp = Math.log10(375), Rm = 400, vm = 200, f = 1.5, hA = 100, hT = 10000;
    UI.slider(c, { label: "PRF", min: 2, max: 5, step: 0.001, value: lp, fmt: (v) => (10 ** v).toFixed(0) + " Hz", on: (v) => { lp = v; draw(); } });
    UI.slider(c, { label: "R_max (km)", min: 10, max: 500, step: 5, value: Rm, fmt: (v) => v + " km", on: (v) => { Rm = v; draw(); } });
    UI.slider(c, { label: "v_max (m/s)", min: 10, max: 1000, step: 10, value: vm, fmt: (v) => v + " m/s", on: (v) => { vm = v; draw(); } });
    UI.slider(c, { label: "carrier (GHz)", min: 0.5, max: 10, step: 0.1, value: f, fmt: (v) => v.toFixed(1) + " GHz", on: (v) => { f = v; draw(); } });
    UI.slider(c, { label: "antenna height h_A (m)", min: 1, max: 1000, step: 1, value: hA, fmt: (v) => v + " m", on: (v) => { hA = v; draw(); } });
    UI.slider(c, { label: "target height h_T (m)", min: 0, max: 12000, step: 50, value: hT, fmt: (v) => v + " m", on: (v) => { hT = v; draw(); } });
    function draw() {
      const PRF = 10 ** lp, lam = C0 / (f * 1e9), Rna = C0 / (2 * PRF) / 1000, fdm = 2 * vm / lam, rOK = Rna >= Rm, dOK = PRF >= 2 * fdm;
      P.begin({ xlim: [100, 100000], ylim: [0, 2], xlog: true, axes: false });
      P.seg(100, 0.22, 100000, 0.22, { c: "muted", w: 1 });
      [100, 1000, 10000, 100000].forEach((v) => { P.seg(v, 0.22, v, 0.17, { c: "muted", w: 1 }); P.text(v, 0.15, v >= 1000 ? v / 1000 + " kHz" : v + " Hz", { c: "muted", align: v === 100 ? "left" : v === 100000 ? "right" : "center", base: "top", size: 10.5 }); });
      const lo = C0 / (2 * Rm * 1000), hi = 2 * fdm;
      P.rect(100, 1.05, Math.min(lo, 1e5), 1.85, { c: "green", a: 0.25 }); P.text(Math.sqrt(100 * Math.min(lo, 1e5)), 1.45, "range OK", { c: "green", align: "center", base: "middle", size: 10.5 });
      P.rect(Math.max(hi, 100), 0.27, 1e5, 0.95, { c: "blue", a: 0.22 }); P.text(Math.sqrt(Math.max(hi, 100) * 1e5), 0.61, "Doppler OK", { c: "blue", align: "center", base: "middle", size: 10.5 });
      P.vline(PRF, { c: "orange", label: "PRF" });
      k.set("rna", Rna.toFixed(1) + " km " + (rOK ? "✓" : "✗")); k.set("amb", (2 * fdm / PRF).toFixed(2) + (dOK ? " ✓" : " ✗"));
      k.set("mode", rOK && dOK ? "unambiguous" : rOK ? "LOW PRF" : dOK ? "HIGH PRF" : "MEDIUM PRF");
      k.set("hor", (4.122 * (Math.sqrt(hA) + Math.sqrt(hT))).toFixed(0) + " km (surface " + (4.122 * Math.sqrt(hA)).toFixed(1) + ")");
    }
    root._redraw = draw; draw();
  };
})();
