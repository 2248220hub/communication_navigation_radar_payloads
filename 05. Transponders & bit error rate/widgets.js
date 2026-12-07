/* Unit 02 · Signals, transponders & coding — symbols and widgets */
window.SYMBOLS = {
  B: { n: "B — bandwidth", t: "Hz", s: "Occupied (or noise) bandwidth of the signal." },
  alpha: { n: "α — roll-off factor", t: "0 … 1", s: "Excess bandwidth of the raised cosine over the Nyquist minimum. DVB-S: 0.35." },
  Ts: { n: "T — symbol period", t: "s", s: "Time between symbols; R<sub>s</sub> = 1/T." },
  Rs: { n: "R<sub>s</sub> — symbol rate", t: "symbols/s", s: "Symbols per second; bit rate = R<sub>s</sub>·log₂M·R<sub>c</sub>." },
  Pb: { n: "P<sub>b</sub> — bit error probability", t: "0 … 1", s: "Probability that a decoded bit is wrong (the BER)." },
  Pe: { n: "P<sub>e</sub> — symbol error probability", t: "0 … 1", s: "Probability of a wrong symbol decision. With Gray coding P<sub>b</sub> ≈ P<sub>e</sub>/log₂M." },
  Eb: { n: "E<sub>b</sub> — energy per bit", t: "J", s: "Received signal energy per information bit." },
  N0: { n: "N₀ — noise spectral density", t: "W/Hz", s: "kT<sub>s</sub>. E<sub>b</sub>/N₀ is the SNR per bit." },
  M: { n: "M — constellation size", t: "count", s: "Number of symbols; each carries log₂M bits." },
  C: { n: "C — channel capacity", t: "bit/s", s: "The maximum rate that can be carried with arbitrarily small error." },
  Ps: { n: "P — signal power", t: "W", s: "Average received signal power." },
  Pn: { n: "N — noise power", t: "W", s: "N₀B: noise power in the bandwidth." },
};

(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const erfc = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.5 * z); const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }; // accurate tail (rel. err < 1.2e-7)

  W.rcos = (root) => {
    UI.head(root, "DRAG THE ROLL-OFF · BANDWIDTH vs RINGING");
    const k = UI.kpis(root, [["b", "baseband (1+α)Rs/2"], ["rf", "RF (1+α)Rs"], ["t", "Rs in 36 MHz"]]);
    const split = UI.el("div", "split"); root.append(split);
    const P1 = UI.canvas(split, 210), P2 = UI.canvas(split, 210);
    const c = UI.ctrls(root); let a = 0.35, Rs = 26.67;
    UI.slider(c, { label: "roll-off α", min: 0, max: 1, step: 0.05, value: a, fmt: (v) => v.toFixed(2), on: (v) => { a = v; draw(); } });
    UI.slider(c, { label: "symbol rate Rs (Msym/s)", min: 1, max: 60, step: 0.01, value: Rs, fmt: (v) => v.toFixed(2), on: (v) => { Rs = v; draw(); } });
    const sinc = (x) => (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
    function draw() {
      const h = (t) => (a > 0 && Math.abs(Math.abs(2 * a * t) - 1) < 1e-6 ? (Math.PI / 4) * sinc(1 / (2 * a)) : sinc(t) * Math.cos(Math.PI * a * t) / (1 - (2 * a * t) ** 2));
      const H = (f) => { f = Math.abs(f); const f1 = (1 - a) / 2, f2 = (1 + a) / 2; return f <= f1 ? 1 : f > f2 ? 0 : 0.5 * (1 + Math.cos((Math.PI / a) * (f - f1))); };
      const t = M.linspace(-6, 6, 600), f = M.linspace(-1, 1, 600), ks = M.linspace(-6, 6, 13);
      P1.begin({ xlim: [-6, 6], ylim: [-0.3, 1.05], xlabel: "t / T", ylabel: "h(t)", title: "impulse response" });
      P1.hline(0, { c: "faint", dash: [] }); P1.line(t, t.map(h), { c: "green", w: 2.2 }); P1.pts(ks, ks.map((x) => (x === 0 ? 1 : 0)), { c: "red", r: 3.5 });
      P2.begin({ xlim: [-1, 1], ylim: [0, 1.1], xlabel: "f · T", ylabel: "H(f)", title: "spectrum" });
      P2.fill(f, 0, f.map(H), { c: "orange", a: 0.2 }); P2.line(f, f.map(H), { c: "orange", w: 2.2 }); P2.vline((1 + a) / 2, { c: "red" }); P2.vline(-(1 + a) / 2, { c: "red" });
      k.set("b", ((1 + a) * Rs / 2).toFixed(2) + " MHz"); k.set("rf", ((1 + a) * Rs).toFixed(2) + " MHz"); k.set("t", (36 / (1 + a)).toFixed(2) + " Msym/s");
    }
    root._redraw = draw; draw();
  };

  W.imd = (root) => {
    UI.head(root, "MOVE THE TONES AND THE DRIVE · WHERE DO THE PRODUCTS LAND?");
    const k = UI.kpis(root, [["a", "2f₁ − f₂"], ["b", "2f₂ − f₁"], ["c", "carrier / IM3"]]);
    const P = UI.canvas(root, 240);
    const c = UI.ctrls(root); let f1 = 7.224, f2 = 7.227, p = -20;
    UI.slider(c, { label: "f₁ (MHz)", min: 7.2, max: 7.24, step: 0.001, value: f1, fmt: (v) => v.toFixed(3), on: (v) => { f1 = v; draw(); } });
    UI.slider(c, { label: "f₂ (MHz)", min: 7.2, max: 7.25, step: 0.001, value: f2, fmt: (v) => v.toFixed(3), on: (v) => { f2 = v; draw(); } });
    UI.slider(c, { label: "drive (dB below IP3)", min: -40, max: -5, step: 1, value: p, fmt: (v) => v + " dB", on: (v) => { p = v; draw(); } });
    function draw() {
      const lo = Math.min(f1, f2), hi = Math.max(f1, f2), df = hi - lo || 0.001, fl = -110;
      const pr = [[f1, p, "green", "f₁"], [f2, p, "green", "f₂"], [2 * f1 - f2, 3 * p, "red", "2f₁−f₂"], [2 * f2 - f1, 3 * p, "red", "2f₂−f₁"], [3 * f1 - 2 * f2, 5 * p + 10, "olive", "5th"], [3 * f2 - 2 * f1, 5 * p + 10, "olive", "5th"]];
      P.begin({ xlim: [lo - 3.5 * df, hi + 3.5 * df], ylim: [fl, 5], xlabel: "frequency (MHz)", ylabel: "level (dB rel. IP3)" });
      pr.forEach(([f, l, col, lab]) => { const L = Math.max(l, fl); P.seg(f, fl, f, L, { c: col, w: 3 }); P.pts([f], [L], { c: col, r: 4 }); P.text(f, L + 2, lab, { c: col, align: "center", base: "bottom", size: 10.5 }); });
      k.set("a", (2 * f1 - f2).toFixed(3) + " MHz"); k.set("b", (2 * f2 - f1).toFixed(3) + " MHz"); k.set("c", (-2 * p).toFixed(0) + " dB");
    }
    root._redraw = draw; draw();
  };

  W.ber = (root) => {
    UI.head(root, "PICK A TARGET BER · HOW MUCH Eb/N0 DOES EACH SCHEME NEED?");
    const S = [
      ["BPSK/QPSK", "green", (g) => 0.5 * erfc(Math.sqrt(g))],
      ["8PSK", "orange", (g) => erfc(Math.sqrt(3 * g) * Math.sin(Math.PI / 8)) / 3],
      ["16PSK", "red", (g) => erfc(Math.sqrt(4 * g) * Math.sin(Math.PI / 16)) / 4],
      ["16QAM", "blue", (g) => (2 * (1 - 1 / 4) * erfc(Math.sqrt((3 * 4 * g) / (2 * 15)))) / 4],
      ["64QAM", "purple", (g) => (2 * (1 - 1 / 8) * erfc(Math.sqrt((3 * 6 * g) / (2 * 63)))) / 6],
    ];
    const k = UI.kpis(root, S.map((s, i) => ["k" + i, s[0]]));
    const P = UI.canvas(root, 290);
    UI.legend(root, S.map((s) => [s[1], s[0]]));
    const c = UI.ctrls(root); let tb = -6;
    UI.slider(c, { label: "target BER", min: -9, max: -2, step: 1, value: tb, fmt: (v) => "1e" + v, on: (v) => { tb = v; draw(); } });
    function draw() {
      const x = M.linspace(-2, 24, 261), T = 10 ** tb;
      P.begin({ xlim: [-2, 24], ylim: [1e-10, 1], ylog: true, xlabel: "Eb/N0 (dB)", ylabel: "bit error probability" });
      P.hline(T, { c: "muted", label: "target" }); P.vline(-1.6, { c: "ink", label: "−1.6 dB" });
      S.forEach(([n, col, f], i) => {
        P.line(x, x.map((d) => Math.min(Math.max(f(10 ** (d / 10)), 1e-12), 0.5)), { c: col, w: 2 });
        let a = -5, b = 40; for (let j = 0; j < 60; j++) { const m = (a + b) / 2; f(10 ** (m / 10)) > T ? (a = m) : (b = m); }
        k.set("k" + i, b.toFixed(1) + " dB");
      });
    }
    root._redraw = draw; draw();
  };

  W.hamming = (root) => {
    UI.head(root, "TAP DATA BITS TO ENCODE · TAP A RECEIVED BIT TO FLIP IT");
    const names = ["D7", "D6", "D5", "P4", "D3", "P2", "P1"], m = [1, 0, 1, 0], e = [0, 0, 0, 0, 0, 0, 0];
    const box = UI.el("div", "note"); root.append(box);
    const k = UI.kpis(root, [["s", "syndrome [s₄ s₂ s₁]"], ["d", "decoder says"], ["o", "decoded data"], ["n", "errors injected"]]);
    const cell = (b, sub, style, data, tag = "button") => `<${tag} ${data} style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:44px;height:46px;line-height:1.15;border:1.5px solid var(--ink,#222);border-radius:8px;background:var(--paper,#fff);color:var(--ink,#222);font:600 15px JBM,monospace;cursor:${tag === "button" ? "pointer" : "default"};${style}">${b}<small style="font-size:10px;font-weight:500;opacity:.75">${sub}</small></${tag}>`;
    const row = (html) => `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 12px">${html}</div>`;
    function draw() {
      const [d7, d6, d5, d3] = m, C = [d7, d6, d5, (d7 + d6 + d5) % 2, d3, (d7 + d6 + d3) % 2, (d7 + d5 + d3) % 2], Bw = C.map((x, i) => x ^ e[i]);
      const s4 = (Bw[0] + Bw[1] + Bw[2] + Bw[3]) % 2, s2 = (Bw[0] + Bw[1] + Bw[4] + Bw[5]) % 2, s1 = (Bw[0] + Bw[2] + Bw[4] + Bw[6]) % 2, S = 4 * s4 + 2 * s2 + s1;
      const corr = Bw.slice(); if (S) corr[7 - S] ^= 1; const dec = [corr[0], corr[1], corr[2], corr[4]], ok = dec.every((b, i) => b === m[i]), ne = e.reduce((a, b) => a + b, 0);
      box.innerHTML = `<div><b>Data M = [D7 D6 D5 D3]</b></div>${row(m.map((b, i) => cell(b, ["D7", "D6", "D5", "D3"][i], "", `data-m="${i}"`)).join(""))}
        <div><b>Codeword C = M·G</b></div>${row(C.map((b, i) => cell(b, names[i], names[i][0] === "P" ? "background:#2f84cb;color:#fff;border-color:#2f84cb" : "", "", "span")).join(""))}
        <div><b>Received B = C ⊕ E</b> (tap to flip)</div>${row(Bw.map((b, i) => cell(b, "pos " + (7 - i), e[i] ? "background:#d1495b;color:#fff;border-color:#d1495b" : "", `data-e="${i}"`)).join(""))}`;
      box.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { m[+b.dataset.m] ^= 1; draw(); }));
      box.querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => { e[+b.dataset.e] ^= 1; draw(); }));
      k.set("s", `${s4}${s2}${s1} = ${S}`); k.set("d", S ? `error at pos ${S} (${names[7 - S]})` : "no error"); k.set("o", dec.join(" ") + (ok ? " ✓" : " ✗"));
      k.set("n", ne + (ne > 1 ? " → beyond t = 1!" : ""));
    }
    root._redraw = draw; draw();
  };

  W.link = (root) => {
    UI.head(root, "SET UPLINK AND DOWNLINK · WHICH ONE LIMITS THE LINK?");
    const k = UI.kpis(root, [["t", "bent pipe (C/N₀)T"], ["eb", "Eb/N0 total"], ["bp", "BER bent pipe (QPSK)"], ["ob", "BER regenerative"]]);
    const P = UI.canvas(root, 240);
    const c = UI.ctrls(root); let u = 90, d = 84, rb = 20;
    UI.slider(c, { label: "(C/N₀)U (dB-Hz)", min: 60, max: 110, step: 0.5, value: u, on: (v) => { u = v; draw(); } });
    UI.slider(c, { label: "(C/N₀)D (dB-Hz)", min: 60, max: 110, step: 0.5, value: d, on: (v) => { d = v; draw(); } });
    UI.slider(c, { label: "bit rate (Mbps)", min: 0.1, max: 100, step: 0.1, value: rb, on: (v) => { rb = v; draw(); } });
    const db = (x) => 10 * Math.log10(x), lin = (x) => 10 ** (x / 10), ber = (e) => 0.5 * erfc(Math.sqrt(lin(e)));
    function draw() {
      const T = db(1 / (1 / lin(u) + 1 / lin(d))), R = db(rb * 1e6), eb = T - R;
      const x = M.linspace(0.02, 8, 300);
      P.begin({ xlim: [0, 8], ylim: [-3, 22], xlabel: "spectral efficiency C/B (bit/s/Hz)", ylabel: "minimum Eb/N0 (dB)", title: "Shannon limit" });
      P.fill(x, -3, x.map((e) => db((2 ** e - 1) / e)), { c: "red", a: 0.08 });
      P.line(x, x.map((e) => db((2 ** e - 1) / e)), { c: "green", w: 2.4 }); P.hline(-1.59, { c: "red", label: "ln2 = −1.6 dB" });
      P.pts([2], [Math.max(-3, Math.min(22, eb))], { c: "orange", r: 6 }); P.text(2.15, Math.max(-3, Math.min(21, eb)), "your QPSK link", { c: "orange", base: "middle" });
      k.set("t", T.toFixed(2) + " dB-Hz"); k.set("eb", eb.toFixed(2) + " dB"); k.set("bp", ber(eb).toExponential(2)); k.set("ob", (ber(u - R) + ber(d - R)).toExponential(2));
    }
    root._redraw = draw; draw();
  };
})();
