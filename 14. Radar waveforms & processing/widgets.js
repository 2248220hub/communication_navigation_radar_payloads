/* Radar waveforms & processing — symbols and widgets (Prof. P. Lombardo, Satellite Payloads, Part 3). */
window.SYMBOLS = {
  tau: { n: "τ — pulse duration", t: "s", s: "Longer pulses carry more energy (better detection) but, unmodulated, worse range resolution and a longer blind range." },
  E: { n: "E — received echo energy", t: "J", s: "P_R·τ. Detection depends on E/N₀, not on peak power alone." },
  N0: { n: "N₀ — noise spectral density", t: "W/Hz", s: "FkT: noise power per hertz of bandwidth." },
  B: { n: "B — signal bandwidth", t: "Hz", s: "Sets the range resolution c/2B after compression, independently of the pulse length." },
  muc: { n: "μ — chirp rate", t: "Hz/s", s: "B/τ: how fast the instantaneous frequency sweeps. A Doppler shift moves the compressed peak by f_d/μ." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const C0 = 299792458, db = (x) => 10 * Math.log10(x);
  const win = (n, N, t) => (t === "hm" ? 0.54 - 0.46 * Math.cos(2 * Math.PI * n / (N - 1)) : t === "hn" ? 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1)) : 1);

  /* 1 · pulse designer: short vs long vs compressed */
  W.pulsedes = (root) => {
    UI.head(root, "LENGTHEN THE PULSE · PLAIN OR COMPRESSED?");
    const k = UI.kpis(root, [["dr0", "ΔR short τ"], ["dr1", "ΔR long, plain"], ["dr2", "ΔR long, compressed"], ["rb", "blind range cKτ/2"], ["snr", "SNR at target"]]);
    const P = UI.canvas(root, 250);
    const c = UI.ctrls(root); let t = 1, K = 60, s = -17;
    UI.slider(c, { label: "base pulse τ (µs)", min: 0.1, max: 10, step: 0.1, value: t, fmt: (v) => v.toFixed(1) + " µs", on: (v) => { t = v; draw(); } });
    UI.slider(c, { label: "lengthening factor K", min: 1, max: 1000, step: 1, value: K, fmt: (v) => v, on: (v) => { K = v; draw(); } });
    UI.slider(c, { label: "base SNR at the target (dB)", min: -30, max: 30, step: 0.5, value: s, fmt: (v) => v + " dB", on: (v) => { s = v; draw(); } });
    UI.legend(root, [["slate", "short pulse τ"], ["orange", "long plain pulse Kτ"], ["purple", "long compressed pulse (B kept)"]]);
    const fr = (m) => (m < 1000 ? m.toFixed(0) + " m" : (m / 1000).toFixed(2) + " km");
    function draw() {
      const dr0 = C0 * t * 1e-6 / 2, dr1 = dr0 * K, span = Math.max(dr1 * 1.3, dr0 * 6), x = M.linspace(-span, span, 801), g = db(K);
      const tri = (w) => (u) => Math.max(1e-6, 1 - Math.abs(u) / w), sinc = (u) => { const a = Math.PI * u / dr0; return Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a; };
      const toDb = (lin, peak) => Math.max(-30, peak + 20 * Math.log10(Math.max(lin, 1e-6)));
      const top = Math.max(s + g, s) + 8;
      P.begin({ xlim: [-span / 1000, span / 1000], ylim: [-30, Math.max(20, top)], xlabel: "range offset (km)", ylabel: "MF output (dB rel. noise)" });
      P.line(x.map((v) => v / 1000), x.map((v) => toDb(tri(dr0 * 2)(v), s)), { c: "slate", w: 2 });
      P.line(x.map((v) => v / 1000), x.map((v) => toDb(tri(dr1 * 2)(v), s + g)), { c: "orange", w: 2 });
      P.line(x.map((v) => v / 1000), x.map((v) => toDb(Math.abs(sinc(v)) * tri(dr1 * 2)(v), s + g)), { c: "purple", w: 2 });
      P.hline(13.3, { c: "green", label: "13.3 dB" });
      k.set("dr0", fr(dr0)); k.set("dr1", fr(dr1)); k.set("dr2", fr(dr0)); k.set("rb", fr(dr1)); k.set("snr", (s + g).toFixed(1) + " dB (+" + g.toFixed(1) + ")");
    }
    root._redraw = draw; draw();
  };

  /* 2 · Barker autocorrelation with Doppler */
  W.barker = (root) => {
    UI.head(root, "PICK A BARKER CODE · ADD DOPPLER AND WATCH THE PEAK SPLIT");
    const k = UI.kpis(root, [["pk", "peak"], ["sl", "highest sidelobe"], ["psr", "PSR"], ["loss", "peak loss vs no Doppler"]]);
    const P = UI.canvas(root, 250);
    const c = UI.ctrls(root);
    const codes = { 2: "+-", 3: "++-", 4: "++-+", 5: "+++-+", 7: "+++--+-", 11: "+++---+--+-", 13: "+++++--++-+-+" };
    let code = codes[13], dd = 0;
    UI.select(c, { label: "code", options: Object.keys(codes).map((n) => [codes[n], "N = " + n + "  " + codes[n].replace(/-/g, "−")]), value: codes[13], on: (v) => { code = v; draw(); } });
    UI.slider(c, { label: "Doppler rotation over the code f_d·τ (cycles)", min: 0, max: 1, step: 0.01, value: dd, fmt: (v) => v.toFixed(2), on: (v) => { dd = v; draw(); } });
    function draw() {
      const cd = [...code].map((ch) => (ch === "+" ? 1 : -1)), N = cd.length, rr = cd.map((v, n) => [v * Math.cos(2 * Math.PI * dd * n / N), v * Math.sin(2 * Math.PI * dd * n / N)]);
      const lags = [], mag = [];
      for (let q = -(N - 1); q <= N - 1; q++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const m = n - q; if (m < 0 || m >= N) continue; re += rr[n][0] * cd[m]; im += rr[n][1] * cd[m]; } lags.push(q); mag.push(Math.hypot(re, im)); }
      const pk = Math.max(...mag), ip = mag.indexOf(pk), sl = Math.max(1e-9, ...mag.filter((_, i) => i !== ip));
      P.begin({ xlim: [-N, N], ylim: [0, N + 1], xlabel: "lag (chips)", ylabel: "|matched-filter output|" });
      lags.forEach((q, i) => P.seg(q, 0, q, mag[i], { c: "purple", w: 2.5 })); P.pts(lags, mag, { c: "purple", r: 3.5 });
      P.hline(1, { c: "red", label: "sidelobe level 1" });
      k.set("pk", pk.toFixed(2)); k.set("sl", sl.toFixed(2)); k.set("psr", (20 * Math.log10(pk / sl)).toFixed(1) + " dB"); k.set("loss", (20 * Math.log10(N / pk)).toFixed(1) + " dB");
    }
    root._redraw = draw; draw();
  };

  /* 3 · chirp matched filter with tapering and Doppler */
  W.chirp = (root) => {
    UI.head(root, "COMPRESS A CHIRP · TAPER IT · ADD DOPPLER");
    const k = UI.kpis(root, [["psl", "peak sidelobe"], ["w", "−3 dB width"], ["eta", "SNR efficiency η"], ["sh", "peak shift (theory f_d/μ)"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let BT = 50, w = "u", fd = 0;
    UI.slider(c, { label: "time-bandwidth product Bτ", min: 10, max: 120, step: 1, value: BT, fmt: (v) => v, on: (v) => { BT = v; draw(); } });
    UI.select(c, { label: "receive weighting", options: [["u", "uniform (matched)"], ["hm", "Hamming"], ["hn", "Hanning"]], value: "u", on: (v) => { w = v; draw(); } });
    UI.slider(c, { label: "Doppler f_d (units of 1/τ)", min: 0, max: 10, step: 0.5, value: fd, fmt: (v) => v.toFixed(1), on: (v) => { fd = v; draw(); } });
    UI.legend(root, [["olive", "−13.3 dB (uniform sinc)"], ["red", "measured peak sidelobe"]]);
    function draw() {
      const os = 4, N = Math.round(os * BT), s = [], r = [], ww = [];
      for (let n = 0; n < N; n++) { const t = (n - (N - 1) / 2) / N, ph = Math.PI * BT * t * t; s.push([Math.cos(ph), Math.sin(ph)]); const p2 = ph + 2 * Math.PI * fd * t; r.push([Math.cos(p2), Math.sin(p2)]); ww.push(win(n, N, w)); }
      const L = Math.round(os * Math.max(25, fd + 15)), y = []; let pk = 0, ip = 0;
      for (let q = -L; q <= L; q++) { let re = 0, im = 0; for (let n = 0; n < N; n++) { const m = n + q; if (m < 0 || m >= N) continue; const a = r[m], b = s[n], cw = ww[n]; re += (a[0] * b[0] + a[1] * b[1]) * cw; im += (a[1] * b[0] - a[0] * b[1]) * cw; } const v = Math.hypot(re, im); y.push(v); if (v > pk) { pk = v; ip = y.length - 1; } }
      const xs = y.map((_, i) => (i - L) / os), yd = y.map((v) => Math.max(20 * Math.log10(v / pk + 1e-9), -60));
      let a = ip, b = ip; while (a > 0 && y[a - 1] < y[a]) a--; while (b < y.length - 1 && y[b + 1] < y[b]) b++;
      let psl = -99; y.forEach((v, i) => { if (i < a || i > b) psl = Math.max(psl, 20 * Math.log10(v / pk)); });
      let l = ip, h = ip; while (l > 0 && y[l] > pk / Math.SQRT2) l--; while (h < y.length - 1 && y[h] > pk / Math.SQRT2) h++;
      const sw = ww.reduce((p, q) => p + q, 0), s2 = ww.reduce((p, q) => p + q * q, 0), eta = sw * sw / (N * s2);
      P.begin({ xlim: [-L / os, L / os], ylim: [-60, 3], xlabel: "delay (units of 1/B)", ylabel: "MF output (dB)" });
      P.line(xs, yd, { c: "purple", w: 1.8 }); P.hline(-13.3, { c: "olive" }); P.hline(psl, { c: "red" });
      k.set("psl", psl.toFixed(1) + " dB"); k.set("w", ((h - l) / os).toFixed(2) + " / B"); k.set("eta", eta.toFixed(2) + " (" + db(eta).toFixed(2) + " dB)"); k.set("sh", ((ip - L) / os).toFixed(1) + " / B (" + fd + ")");
    }
    root._redraw = draw; draw();
  };

  /* 4 · Doppler filter bank */
  W.fbank = (root) => {
    UI.head(root, "MOVE THE TARGET DOPPLER · WHICH FILTER WINS?");
    const k = UI.kpis(root, [["bk", "winning filter k"], ["res", "resolution 1/NT"], ["st", "straddle loss"], ["g", "gain 10log(Nη)"]]);
    const P = UI.canvas(root, 260);
    const c = UI.ctrls(root); let N = 8, f0 = 0.3, w = "u";
    UI.slider(c, { label: "pulses N", min: 4, max: 32, step: 1, value: N, fmt: (v) => v, on: (v) => { N = v; draw(); } });
    UI.slider(c, { label: "target Doppler f_d / PRF", min: 0, max: 1, step: 0.005, value: f0, fmt: (v) => v.toFixed(3), on: (v) => { f0 = v; draw(); } });
    UI.select(c, { label: "taper", options: [["u", "uniform"], ["h", "Hamming"]], value: "u", on: (v) => { w = v; draw(); } });
    function draw() {
      const Wt = Array.from({ length: N }, (_, n) => (w === "h" ? 0.54 - 0.46 * Math.cos(2 * Math.PI * n / (N - 1)) : 1)), sw = Wt.reduce((a, b) => a + b, 0);
      const H = (f, q) => { let re = 0, im = 0; for (let n = 0; n < N; n++) { const p = 2 * Math.PI * (f - q / N) * n; re += Wt[n] * Math.cos(p); im += Wt[n] * Math.sin(p); } return Math.hypot(re, im) / sw; };
      let best = 0, bk = 0; for (let q = 0; q < N; q++) { const v = H(f0, q); if (v > best) { best = v; bk = q; } }
      const fx = M.linspace(0, 1, 401);
      P.begin({ xlim: [0, 1], ylim: [-50, 3], xlabel: "Doppler frequency / PRF", ylabel: "filter gain (dB)" });
      for (let q = 0; q < N; q++) if (q !== bk) P.line(fx, fx.map((f) => Math.max(20 * Math.log10(H(f, q) + 1e-9), -50)), { c: "faint", w: 1 });
      P.line(fx, fx.map((f) => Math.max(20 * Math.log10(H(f, bk) + 1e-9), -50)), { c: "purple", w: 2.4 });
      P.vline(f0, { c: "orange", label: "target" }); P.hline(-13.3, { c: "olive" });
      const eta = sw * sw / (N * Wt.reduce((a, b) => a + b * b, 0));
      k.set("bk", bk + " (centre " + (bk / N).toFixed(3) + "·PRF)"); k.set("res", (1 / N).toFixed(3) + "·PRF"); k.set("st", (-20 * Math.log10(best)).toFixed(2) + " dB"); k.set("g", db(N * eta).toFixed(1) + " dB (η " + eta.toFixed(2) + ")");
    }
    root._redraw = draw; draw();
  };
})();
