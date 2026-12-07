/* Home dashboard: facts, one large orbit animation, and the bookshelf of modules (one case per Part). */
(function () {
  const C = window.COURSE, KEY = (C.key || "classbook") + ".";
  const CHECKS = 91, CARDS = 90; // checked exercises + quick checks across the modules; exam flashcards (module 16)
  const get = (k, d) => { try { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const enc = (f) => f.split("/").map(encodeURIComponent).join("/");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  function facts() {
    const ready = C.units.filter((u) => u.status === "ready"), seen = get("seen", {});
    const nL = ready.reduce((s, u) => s + u.subs.length, 0), nS = ready.reduce((s, u) => s + (seen[u.id] || []).length, 0);
    const f = document.getElementById("bk-facts"), p = document.getElementById("bk-prog");
    if (f) f.innerHTML = [[ready.length, "books"], [nL, "lessons"], [CHECKS, "checks"], [CARDS, "flashcards"]].map(([n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join("");
    if (p) p.innerHTML = `read <span class="bar"><i style="width:${nL ? (100 * nS) / nL : 0}%"></i></span> ${nS} / ${nL}`;
  }

  /* ---------------------------------------------------------------- bookshelf */
  function shelf() {
    const box = document.getElementById("bk-shelf"); if (!box) return;
    const seen = get("seen", {}), parts = [];
    C.units.filter((u) => u.status === "ready").forEach((u) => { let p = parts.find((x) => x.name === u.part); if (!p) parts.push((p = { name: u.part, books: [] })); p.books.push(u); });
    parts.forEach((p) => p.books.sort((a, b) => (a.kind === "lab") - (b.kind === "lab"))); // theory first, then labs
    box.innerHTML = parts.map((p) => `<div class="bk-case" style="--n:${Math.max(2, p.books.length)}"><div class="bk-lamp"></div><div class="bk-glow"></div><div class="bk-box">${p.books.map((u) => {
      const n = u.subs.length, s = (seen[u.id] || []).length, h = 62 + ((n * 7 + parseInt(u.id, 10) * 13) % 33);
      return `<a class="bk-book" href="${enc(u.folder)}/index.html" data-n="${n}" style="background:${u.color};height:${h}%" aria-label="${esc(u.id + ". " + u.name)}">
        <span class="num">${esc(u.label || u.id)}</span><span class="sp">${esc(u.name)}</span><span class="band"></span>
        <span class="bk-cover"><span class="cv" style="background:${u.color}">${esc(u.label || u.id)}</span><h4>${esc(u.name)}</h4><p>${esc(u.blurb || "")}</p><small>${n} lessons · read ${s}/${n} · open →</small></span></a>`;
    }).join("")}</div><div class="bk-plate" data-full="${esc(p.name)}">${esc(p.name)}</div></div>`).join("");
    box.querySelectorAll(".bk-book").forEach((b) => b.addEventListener("pointerenter", () => place(b)));
    box.querySelectorAll(".bk-book").forEach((b) => b.addEventListener("focus", () => place(b)));
    fit();
  }
  function place(b) { // keep the cover card inside the window
    const c = b.querySelector(".bk-cover"); c.style.left = "50%"; c.style.transform = "translateX(-50%)";
    const r = c.getBoundingClientRect(), pad = 8;
    if (r.left < pad) c.style.transform = `translateX(calc(-50% + ${pad - r.left}px))`;
    else if (r.right > innerWidth - pad) c.style.transform = `translateX(calc(-50% - ${r.right - innerWidth + pad}px))`;
  }
  function fit() { // squeeze spine widths so every book stays visible in its case
    document.querySelectorAll(".bk-box").forEach((bx) => {
      const books = [...bx.querySelectorAll(".bk-book")], gap = 4, inner = bx.clientWidth - 20;
      const want = books.map((b) => 30 + 4 * Math.min(6, +b.dataset.n));
      const total = want.reduce((a, w) => a + w, 0) + gap * (books.length - 1), k = Math.min(1.35, inner / total);
      books.forEach((b, i) => { const w = Math.max(12, Math.floor(want[i] * k)); b.style.width = w + "px"; b.classList.toggle("thin", w < 22); });
    });
    document.querySelectorAll(".bk-plate").forEach((pl) => { // part label: shrink, then drop the "Part n ·" prefix if still too long
      pl.textContent = pl.dataset.full; let f = 11; pl.style.fontSize = f + "px";
      while (f > 8.5 && pl.scrollWidth > pl.clientWidth + 1) { f -= 0.5; pl.style.fontSize = f + "px"; }
      if (pl.scrollWidth > pl.clientWidth + 1) pl.textContent = pl.dataset.full.split("·").pop().trim();
    });
    document.querySelectorAll(".bk-book:not(.thin) .sp").forEach((sp) => { // full title on the spine: shrink the font, at most 2 columns
      let f = 12.5; sp.style.fontSize = f + "px";
      while (f > 8 && (sp.scrollWidth > sp.clientWidth + 1 || sp.scrollHeight > sp.clientHeight + 1)) { f -= 0.5; sp.style.fontSize = f + "px"; }
    });
  }

  /* ---------------------------------------------------------------- orbit animation */
  function anim() {
    const cv = document.getElementById("bk-canvas"); if (!cv) return;
    const g = cv.getContext("2d"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, t0 = performance.now(), raf = 0, visible = true;
    const size = () => { const d = devicePixelRatio || 1, r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); };
    function frame(now) {
      const t = reduce ? 4 : Math.max(0, (now - t0) / 1000), ink = css("--ink"), mute = css("--muted"), line = css("--line");
      g.clearRect(0, 0, W, H);
      if (W < 40 || H < 40) { if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame); return; }
      const cx = W * 0.5, cy = H * 0.54, R = Math.min(W, H) * 0.13;
      const orb = [
        { r: R * 1.45, c: css("--c-red"), w: 0.9, n: 1, lab: "RADAR · LEO", a: -2.25, la: 2.45 },
        { r: R * 2.45, c: css("--c-blue"), w: 0.28, n: 3, lab: "GNSS · MEO", a: -0.62, la: 0.3 },
        { r: R * 3.35, c: css("--c-teal"), w: 0.12, n: 1, lab: "COMMS · GEO", a: -1.0, la: -2.55 },
      ];
      const gx = cx + R * Math.cos(-1.2 + t * 0.12), gy = cy + R * Math.sin(-1.2 + t * 0.12); // ground user rotates with the Earth
      orb.forEach((o) => { g.strokeStyle = line; g.setLineDash([4, 5]); g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, o.r, 0, 7); g.stroke(); g.setLineDash([]); });
      // Earth
      g.fillStyle = css("--c-teal") + "30"; g.strokeStyle = css("--c-teal"); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = css("--c-teal") + "60"; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, R, R * 0.35, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(cx, cy, R * 0.45, R, 0, 0, 7); g.stroke();
      orb.forEach((o, k) => {
        for (let i = 0; i < o.n; i++) {
          const a = (k === 2 ? -1.2 + t * 0.12 - 0.55 : o.a + t * o.w + (i * 2 * Math.PI) / o.n), x = cx + o.r * Math.cos(a), y = cy + o.r * Math.sin(a);
          if (k === 0) { // radar: echo rings toward the ground
            const ph = (t * 1.6) % 1;
            g.strokeStyle = o.c; g.globalAlpha = 1 - ph; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, ph * (o.r - R), a + Math.PI - 0.35, a + Math.PI + 0.35); g.stroke(); g.globalAlpha = 1;
            g.fillStyle = o.c + "22"; g.beginPath(); g.moveTo(x, y); g.lineTo(cx + R * Math.cos(a - 0.22), cy + R * Math.sin(a - 0.22)); g.lineTo(cx + R * Math.cos(a + 0.22), cy + R * Math.sin(a + 0.22)); g.closePath(); g.fill();
          } else if (k === 1) { // GNSS: ranging lines to the user
            g.strokeStyle = o.c; g.globalAlpha = 0.35 + 0.25 * Math.sin(t * 3 + i); g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(x, y); g.lineTo(gx, gy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
          } else { // GEO: fixed above the user, beam cone
            g.fillStyle = o.c + "1f"; g.beginPath(); g.moveTo(x, y); g.lineTo(cx + R * Math.cos(a + 0.5), cy + R * Math.sin(a + 0.5)); g.lineTo(cx + R * Math.cos(a - 0.5), cy + R * Math.sin(a - 0.5)); g.closePath(); g.fill();
          }
          g.fillStyle = o.c; g.strokeStyle = ink; g.lineWidth = 1.2; g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-5, -5, 10, 10); g.strokeRect(-5, -5, 10, 10); g.fillRect(-15, -2, 8, 4); g.fillRect(7, -2, 8, 4); g.restore();
        }
        const lx = cx + (o.r + 10) * Math.cos(o.la), ly = cy + (o.r + 10) * Math.sin(o.la), right = Math.cos(o.la) >= 0;
        g.fillStyle = o.c; g.font = "700 11px JBM, monospace"; g.textAlign = right ? "left" : "right"; g.fillText(o.lab, Math.max(right ? 4 : 90, Math.min(lx, W - (right ? 90 : 4))), Math.max(14, Math.min(H - 24, ly)));
      });
      g.fillStyle = ink; g.beginPath(); g.arc(gx, gy, 3.5, 0, 7); g.fill();
      g.fillStyle = mute; g.font = "500 10.5px JBM, monospace"; g.textAlign = "left"; g.fillText("not to scale", 12, H - 12);
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
    size(); start();
    new ResizeObserver(() => { size(); if (reduce) start(); }).observe(cv);
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }).observe(cv);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  }

  const init = () => { facts(); shelf(); anim(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  addEventListener("resize", () => fit());
})();
