/* SAR & spaceborne radar — symbols and widgets (Prof. P. Lombardo, Satellite Payloads, Part 3). */
window.SYMBOLS = {
  fd: { n: "f_d — Doppler frequency", t: "Hz", s: "For SAR it encodes the along-track position of a ground point: f_d ≈ 2Vx/(λR_y)." },
  lam: { n: "λ — wavelength", t: "m", s: "5.67 cm for ERS-1 (C band), ≈ 3 cm for X-band small SARs." },
  Ry: { n: "R_y — slant range at closest approach", t: "m", s: "Distance from the radar track to the target at zero Doppler." },
  da: { n: "d_a — antenna length along track", t: "m", s: "Sets the real beam λ/d_a, the Doppler bandwidth 2V/d_a and the focused resolution d_a/2." },
  eta: { n: "η — local incidence angle", t: "°", s: "Angle between the beam and the local vertical at the ground. Larger than the off-nadir angle because the Earth is curved." },
  alpha: { n: "α — off-nadir (look) angle", t: "°", s: "Angle of the beam from nadir, measured at the satellite." },
  eps: { n: "ε_sub — relative permittivity of the subsurface", t: "—", s: "Slows the wave by √ε: finer vertical resolution for a given bandwidth (ice ≈ 3.15)." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const C0 = 299792458, D2R = Math.PI / 180;

  /* 1 · real vs unfocused vs focused SAR */
  W.sar = (root) => {
    UI.head(root, "PICK A PLATFORM · COMPARE REAL, UNFOCUSED AND FOCUSED RESOLUTION");
    const k = UI.kpis(root, [["re", "real λR/d_a"], ["un", "unfocused √(λR/2)"], ["fo", "focused d_a/2"], ["bd", "PRF_min = 2V/d_a"], ["L", "synthetic aperture"], ["rcm", "migration λ²R/8d_a²"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let lam = 5.67, da = 10, V = 7450, R = 845;
    const sL = UI.slider(c, { label: "wavelength λ (cm)", min: 1, max: 25, step: 0.01, value: lam, fmt: (v) => v.toFixed(2) + " cm", on: (v) => { lam = v; draw(); } });
    const sD = UI.slider(c, { label: "antenna length d_a (m)", min: 0.5, max: 15, step: 0.1, value: da, fmt: (v) => v.toFixed(1) + " m", on: (v) => { da = v; draw(); } });
    const sV = UI.slider(c, { label: "platform speed V (m/s)", min: 50, max: 7800, step: 10, value: V, fmt: (v) => v + " m/s", on: (v) => { V = v; draw(); } });
    const sR = UI.slider(c, { label: "slant range R_y (km)", min: 5, max: 1200, step: 1, value: R, fmt: (v) => v + " km", on: (v) => { R = v; draw(); } });
    const set = (s, v) => { s.value = v; s.dispatchEvent(new Event("input")); };
    const bt = UI.btns(c);
    UI.button(bt, "airborne X-band", () => { set(sL, 3.1); set(sD, 1.8); set(sV, 100); set(sR, 20); });
    UI.button(bt, "ERS-1 C-band", () => { set(sL, 5.67); set(sD, 10); set(sV, 7450); set(sR, 845); });
    UI.legend(root, [["slate", "real aperture"], ["orange", "unfocused"], ["purple", "focused"]]);
    function draw() {
      const l = lam / 100, Rm = R * 1000, Rmax = Math.max(2 * Rm, 50e3), r = M.linspace(Rmax / 200, Rmax, 200);
      P.begin({ xlim: [0, Rmax / 1000], ylim: [0.1, 1e5], ylog: true, xlabel: "slant range (km)", ylabel: "along-track resolution (m)" });
      P.line(r.map((v) => v / 1000), r.map((v) => l * v / da), { c: "slate", w: 2 });
      P.line(r.map((v) => v / 1000), r.map((v) => Math.sqrt(l * v / 2)), { c: "orange", w: 2 });
      P.line(r.map((v) => v / 1000), r.map(() => da / 2), { c: "purple", w: 2.5 });
      P.vline(R, { c: "ink" });
      k.set("re", M.fmt(l * Rm / da, 3) + " m"); k.set("un", M.fmt(Math.sqrt(l * Rm / 2), 3) + " m"); k.set("fo", (da / 2).toFixed(2) + " m");
      k.set("bd", (2 * V / da).toFixed(0) + " Hz"); k.set("L", M.fmt(l * Rm / da / 1000, 3) + " km · " + M.fmt(l * Rm / da / V, 3) + " s"); k.set("rcm", M.fmt(l * l * Rm / (8 * da * da), 3) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 2 · spaceborne geometry + PRF windows */
  W.geom = (root) => {
    UI.head(root, "SET THE ORBIT AND ANTENNA · FIND THE SWATH AND THE ALLOWED PRFs");
    const k = UI.kpis(root, [["al", "α near / far"], ["et", "η near / far"], ["sr", "slant range near / far"], ["sw", "swath ground · slant"], ["gr", "ground res. near / far"], ["pm", "PRF_min 2V/d_a"]]);
    const P = UI.canvas(root, 170);
    const c = UI.ctrls(root); let h = 785, a0 = 20.22, de = 1, da = 10, B = 15, xk = 0.95;
    UI.slider(c, { label: "altitude h (km)", min: 300, max: 1200, step: 5, value: h, fmt: (v) => v + " km", on: (v) => { h = v; draw(); } });
    UI.slider(c, { label: "off-nadir α₀ (°)", min: 10, max: 50, step: 0.01, value: a0, fmt: (v) => v.toFixed(2) + "°", on: (v) => { a0 = v; draw(); } });
    UI.slider(c, { label: "elevation antenna d_e (m)", min: 0.5, max: 3, step: 0.05, value: de, fmt: (v) => v.toFixed(2) + " m", on: (v) => { de = v; draw(); } });
    UI.slider(c, { label: "azimuth antenna d_a (m)", min: 2, max: 15, step: 0.5, value: da, fmt: (v) => v.toFixed(1) + " m", on: (v) => { da = v; draw(); } });
    UI.slider(c, { label: "pulse bandwidth B (MHz)", min: 5, max: 300, step: 1, value: B, fmt: (v) => v + " MHz", on: (v) => { B = v; draw(); } });
    UI.select(c, { label: "beam edges for the swath", options: [["0.95", "α₀ ± 0.95 θ_e (slide ERS example)"], ["0.5", "α₀ ± θ_e/2 (−3 dB beam)"]], value: "0.95", on: (v) => { xk = +v; draw(); } });
    const lam = 0.0567, Re = 6378.137, V = 7450, d2 = (x) => (x / D2R).toFixed(2) + "°";
    function draw() {
      const th = lam / de, aN = a0 * D2R - xk * th, aF = a0 * D2R + xk * th, eta = (a) => Math.asin((Re + h) / Re * Math.sin(a)), nN = eta(aN), nF = eta(aF);
      P.begin({ xlim: [500, 5000], ylim: [0, 1], axes: false });
      if (isNaN(nF)) { P.text(2750, 0.5, "beam misses the Earth — reduce α₀", { c: "red", align: "center", base: "middle" }); return; }
      const bN = nN - aN, bF = nF - aF, RN = (Re + h) * Math.sin(bN) / Math.sin(nN), RF = (Re + h) * Math.sin(bF) / Math.sin(nF), Bh = B * 1e6, pm = 2 * V / da;
      P.text(500, 0.98, "green = allowed PRFs (range-ambiguity windows)", { c: "muted", size: 10.5 });
      for (let n = 1; n < 40; n++) { const lo = n * C0 / (2 * RN * 1000), hi = (n + 1) * C0 / (2 * RF * 1000); if (hi > lo && hi > 500 && lo < 5000) P.rect(Math.max(lo, 500), 0.35, Math.min(hi, 5000), 0.7, { c: "green", a: 0.3, stroke: "green", w: 0.6 }); }
      P.seg(500, 0.3, 5000, 0.3, { c: "line", w: 1 });
      [1000, 2000, 3000, 4000, 5000].forEach((p) => { P.seg(p, 0.3, p, 0.25, { c: "muted", w: 1 }); P.text(p, 0.22, p + " Hz", { c: "muted", align: "center", size: 10 }); });
      if (pm > 500 && pm < 5000) { P.seg(pm, 0.28, pm, 0.76, { c: "red", w: 2 }); P.text(pm + 30, 0.77, "2V/d_a", { c: "red", base: "bottom", size: 10.5 }); }
      k.set("al", d2(aN) + " / " + d2(aF)); k.set("et", d2(nN) + " / " + d2(nF)); k.set("sr", RN.toFixed(1) + " / " + RF.toFixed(1) + " km");
      k.set("sw", (Re * (bF - bN)).toFixed(1) + " · " + (RF - RN).toFixed(1) + " km"); k.set("gr", (C0 / (2 * Bh * Math.sin(nN))).toFixed(1) + " / " + (C0 / (2 * Bh * Math.sin(nF))).toFixed(1) + " m"); k.set("pm", pm.toFixed(0) + " Hz");
    }
    root._redraw = draw; draw();
  };
})();
