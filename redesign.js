/* Fortune Reef Zona runtime. GSAP, ScrollTrigger and Lenis are globals; Three.js loads only where used. */
const { gsap, ScrollTrigger, Lenis } = window;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const motion = !!(gsap && ScrollTrigger) && !reduce;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Number and mailbox used by the existing flipbook / footer.
const WA = "6285774444805", MAIL = "fortunereefzona@gmail.com";
const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const mail = (s, b = "") => `mailto:${MAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
const HELLO = "Hello PT Fortune Reef Zona, I would like to request a quotation.";

function chrome() {
  const here = location.pathname.split("/").pop() || "index.html";
  const pages = [["index.html", "Home"], ["about.html", "About"], ["categories.html", "Categories"], ["products.html", "Products"], ["programs.html", "Programs"], ["flipbook.html", "Catalogue"]];
  const li = pages.map(([h, t]) => `<li><a href="${h}"${h === here ? ' aria-current="page"' : ""}>${t}</a></li>`).join("");
  $("#site-nav").outerHTML = `<a class="skip-link" href="#main">Skip to content</a><nav class="nav" aria-label="Main"><a class="brand" href="index.html"><img src="image/Logo.png" alt="Fortune Reef Zona, home"></a><button class="nav-toggle" aria-label="Menu" aria-expanded="false" aria-controls="menu"><i class="fas fa-bars"></i></button><ul class="nav-links" id="menu">${li}<li><a class="btn btn-primary" href="${wa(HELLO)}" target="_blank" rel="noopener">Request a quote</a></li></ul></nav>`;
  $("#site-footer").outerHTML = `<footer class="site-footer"><div class="container"><div class="g"><div><h3>PT Fortune Reef Zona</h3><p>Citra Grand Cibubur CBD Ruko Marquette AR1 No. 27, Jatirangga Village, Jatisampurna District, Bekasi City, West Java 17434</p></div><div><h3>Company</h3><ul>${li}</ul></div><div><h3>Products</h3><ul>${["Beverages", "Cooking & Food", "Snacks", "Personal Care", "Household Care", "Health Care", "Baby Care"].map((c) => `<li><a href="products.html?category=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join("")}</ul></div><div><h3>Contact</h3><ul><li><a href="${wa(HELLO)}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i>+62 857-7444-4805</a></li><li><a href="mailto:${MAIL}"><i class="fas fa-envelope"></i>${MAIL}</a></li><li><a href="https://www.linkedin.com/in/fortune-reef-zona-921902372/" target="_blank" rel="noopener"><i class="fab fa-linkedin"></i>LinkedIn</a></li><li><a href="assets/FRZ-Product-Catalogue-2026.pdf"><i class="fas fa-file-pdf"></i>Catalogue 2026 (PDF)</a></li></ul></div></div><p class="legal">&copy; 2026 Fortune Reef Zona. All rights reserved.</p></div></footer>`;
  const nav = $(".nav"), btn = $(".nav-toggle"), menu = $("#menu");
  const onScroll = () => nav.classList.toggle("solid", scrollY > 60);
  onScroll(); addEventListener("scroll", onScroll, { passive: true });
  btn.onclick = () => btn.setAttribute("aria-expanded", menu.classList.toggle("open"));
  $$("[data-wa]").forEach((a) => { a.href = wa(a.dataset.wa || HELLO); a.target = "_blank"; a.rel = "noopener"; });
  $$("[data-mail]").forEach((a) => (a.href = mail(a.dataset.mail)));
}

function smooth() {
  if (!motion || !Lenis) return;
  const l = new Lenis({ duration: 1.1 });
  l.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => l.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* Hero: intro animates the images, scroll animates the layers, the pointer uses CSS translate. No shared properties. */
function hero() {
  const stage = $(".stage");
  if (!stage || !motion) return;
  gsap.from(".panel img", { scale: 1.25, opacity: 0, duration: 1.3, ease: "power3.out", stagger: 0.12 });
  gsap.from(".l-cont img", { y: -160, opacity: 0, duration: 1.2, ease: "power3.out", delay: 0.25 });
  gsap.from(".l-truck img", { scale: 0.72, opacity: 0, transformOrigin: "60% 60%", duration: 1.4, ease: "power3.out", delay: 0.4 });
  gsap.from(".l-ship img", { x: 220, opacity: 0, duration: 1.5, ease: "power3.out", delay: 0.4 });
  gsap.from(".poster span", { yPercent: 40, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12, delay: 0.7 });
  gsap.matchMedia().add("(min-width:801px)", () => {
    gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "+=110%", pin: true, scrub: 0.6 } })
      .to(".l-truck", { z: 420, yPercent: 8, ease: "power1.in" }, 0)
      .to(".l-cont", { xPercent: -32, rotateY: 24, z: 120, ease: "none" }, 0)
      .to(".l-ship", { xPercent: 26, z: 160, ease: "none" }, 0)
      .to(".p-sky", { rotateY: 22, xPercent: -14, ease: "none" }, 0)
      .to(".p-road", { z: -160, ease: "none" }, 0)
      .to(".p-sea", { rotateY: -22, xPercent: 14, ease: "none" }, 0)
      .to(".t-left", { xPercent: -30, ease: "none" }, 0)
      .to(".t-right", { xPercent: 30, ease: "none" }, 0);
    const move = (e) => { stage.style.setProperty("--px", e.clientX / innerWidth - 0.5); stage.style.setProperty("--py", e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  });
}

function gallery() {
  const track = $(".track");
  if (!track || !motion) return;
  gsap.matchMedia().add("(min-width:801px)", () => {
    const dist = () => track.scrollWidth - innerWidth;
    const slides = $$(".slide", track);
    const tilt = () => slides.forEach((s) => {
      const r = s.getBoundingClientRect(), off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
      s.style.transform = `perspective(1600px) rotateY(${Math.max(-1, Math.min(1, off)) * -16}deg)`;
    });
    gsap.to(track, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: ".gallery", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.5, invalidateOnRefresh: true, onUpdate: tilt, onRefresh: tilt } });
    // Keyboard users: bring the focused slide into view.
    const focus = (e) => { const i = slides.indexOf(e.target.closest(".slide")); const st = ScrollTrigger.getAll().find((t) => t.trigger === $(".gallery") && t.pin); if (i >= 0 && st) scrollTo(0, st.start + (st.end - st.start) * (i / (slides.length - 1))); };
    track.addEventListener("focusin", focus);
    return () => { track.removeEventListener("focusin", focus); slides.forEach((s) => (s.style.transform = "")); };
  });
}

/* 3D container that fills with cartons while the section is pinned. */
async function loader() {
  const canvas = $(".load canvas");
  if (!canvas) return;
  const items = $$(".specs li");
  let T, renderer;
  try {
    T = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch { canvas.remove(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100), root = new T.Group();
  scene.add(root, new T.HemisphereLight(0xffffff, 0x9aa4c8, 2.1));
  const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(4, 8, 6); scene.add(sun);
  // length, height in metres (internal dimensions, approximate); width is 2.35 for all three
  const SPEC = [[5.9, 2.39], [12.03, 2.39], [12.03, 2.69]], WID = 2.35;
  const NX = 24, NY = 5, NZ = 4, N = NX * NY * NZ;
  const box = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.85 }), N);
  const cols = ["#c99a63", "#b98750", "#d6ab77", "#2f62b0", "#f08020"].map((c) => new T.Color(c));
  for (let i = 0; i < N; i++) box.setColorAt(i, cols[(i * 7 + (i >> 2)) % 11 < 8 ? i % 3 : 3 + (i % 2)]);
  root.add(box);
  const unit = new T.BoxGeometry(1, 1, 1);
  const frame = new T.LineSegments(new T.EdgesGeometry(unit), new T.LineBasicMaterial({ color: 0x1c2760 }));
  const steel = new T.MeshStandardMaterial({ color: 0x2f62b0, roughness: 0.6, side: T.DoubleSide });
  const floor = new T.Mesh(unit, steel), back = new T.Mesh(unit, steel), end = new T.Mesh(unit, steel), ribs = new T.InstancedMesh(unit, steel, 40);
  root.add(frame, floor, back, end, ribs);
  const o = new T.Object3D(), mix = (a, b, t) => a + (b - a) * t;
  let want = motion ? 0 : 0.3, cur = want, raf = 0, seen = false;
  function draw(p) {
    const f = Math.min(p * 3, 2.9999), k = Math.floor(f), t = f - k;
    items.forEach((el, i) => el.classList.toggle("on", i === k));
    const prev = SPEC[Math.max(k - 1, 0)], g = k ? Math.min(t / 0.18, 1) : 1;
    const len = mix(prev[0], SPEC[k][0], g), hei = mix(prev[1], SPEC[k][1], g);
    const nx = k ? NX : NX / 2, total = nx * NY * NZ, fill = Math.min(Math.max((t - (k ? 0.15 : 0.02)) / 0.7, 0), 1) * total;
    const dx = (SPEC[k][0] - 0.2) / nx, dy = (SPEC[k][1] - 0.2) / NY, dz = (WID - 0.2) / NZ;
    for (let i = 0; i < N; i++) {
      const x = Math.floor(i / (NY * NZ)), y = Math.floor(i / NZ) % NY, z = i % NZ, e = Math.min(Math.max(fill - i, 0) / 14, 1), s = 1 - (1 - e) ** 3;
      const on = i < total && e > 0;
      o.position.set(-SPEC[k][0] / 2 + 0.1 + dx * (x + 0.5) + (1 - s) * 2.5, -hei / 2 + 0.1 + dy * (y + 0.5) + (1 - s) * 0.6, -WID / 2 + 0.1 + dz * (z + 0.5));
      on ? o.scale.set(dx * 0.95, dy * 0.95, dz * 0.95) : o.scale.setScalar(0);
      o.updateMatrix(); box.setMatrixAt(i, o.matrix);
    }
    box.instanceMatrix.needsUpdate = true;
    frame.scale.set(len, hei, WID);
    floor.scale.set(len, 0.08, WID); floor.position.y = -hei / 2 - 0.04;
    back.scale.set(len, hei, 0.04); back.position.z = -WID / 2 - 0.02;
    end.scale.set(0.04, hei, WID); end.position.x = -len / 2 - 0.02;
    for (let i = 0; i < 40; i++) { o.position.set(-len / 2 + (len / 40) * (i + 0.5), 0, -WID / 2 - 0.06); o.scale.set((len / 40) * 0.5, hei, 0.06); o.updateMatrix(); ribs.setMatrixAt(i, o.matrix); }
    ribs.instanceMatrix.needsUpdate = true;
    root.rotation.y = mix(-0.75, -0.3, p);
    const dist = mix(6.6, 12.6, Math.min(Math.max((len - 5.9) / 6.1, 0), 1)) * Math.max(1.75, 2.5 / cam.aspect) * 0.95;
    cam.position.set(0, dist * 0.3, dist); cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  const tick = () => { cur += (want - cur) * 0.12; draw(cur); raf = seen && Math.abs(want - cur) > 0.0004 ? requestAnimationFrame(tick) : 0; };
  const kick = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(cur); };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(canvas);
  if (!motion) return;
  const set = (s) => { want = s.progress; kick(); };
  loader.set = set; if (loader.last) set(loader.last);
}
function loaderScroll() {
  if (!$(".load") || !motion) return;
  const onUpdate = (s) => { loader.last = s; loader.set?.(s); };
  const mm = gsap.matchMedia();
  mm.add("(min-width:801px)", () => { ScrollTrigger.create({ trigger: ".load", start: "top top", end: "+=220%", pin: true, onUpdate }); });
  mm.add("(max-width:800px)", () => { ScrollTrigger.create({ trigger: ".load canvas", start: "top 85%", end: "bottom 10%", onUpdate }); });
}

function reveals() {
  if (!motion) return;
  $$("[data-in]").forEach((el) => gsap.from(el, { y: 36, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
  $$(".process li img").forEach((el, i) => gsap.from(el, { rotateY: -35, rotateX: 8, z: -120, opacity: 0, transformOrigin: "0 50%", ease: "none", scrollTrigger: { trigger: ".process", start: `top ${92 - i * 5}%`, end: `top ${48 - i * 5}%`, scrub: true } }));
  $$(".alt img,.intro figure img").forEach((el) => gsap.from(el, { rotateY: 14, rotateX: 6, transformPerspective: 1000, scale: 0.94, ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 35%", scrub: true } }));
  const m = $(".miles");
  if (m) gsap.fromTo(m, { "--p": 0 }, { "--p": 1, ease: "none", scrollTrigger: { trigger: m, start: "top 85%", end: "bottom 50%", scrub: true } });
}

const data = () => (data.p ??= fetch("products.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const ask = (p) => wa(`Hello PT Fortune Reef Zona, I am interested in ${p.name} (No. ${p.id}). Could you share the wholesale price?`);
const card = (p) => `<article class="card">${p.isBestSeller ? '<span class="tag">Best seller</span>' : ""}<button class="card-open" data-id="${p.id}"><img src="${esc(encodeURI(p.image).replace(/#/g, "%23"))}" alt="" loading="lazy" width="300" height="300"><span class="card-t"><small>${esc(p.category)}</small><b>${esc(p.name)}</b></span></button><a href="${esc(ask(p))}" target="_blank" rel="noopener" aria-label="Ask price for ${esc(p.name)}"><i class="fab fa-whatsapp"></i><span>Ask price</span></a></article>`;

function modal() {
  document.addEventListener("click", async (e) => {
    const b = e.target.closest(".card-open");
    if (!b) return;
    const p = (await data()).find((x) => x.id == b.dataset.id);
    const d = document.createElement("dialog");
    d.setAttribute("aria-label", p.name);
    d.innerHTML = `<button class="x" aria-label="Close"><i class="fas fa-times"></i></button><div class="pd"><img src="${esc(encodeURI(p.image).replace(/#/g, "%23"))}" alt="${esc(p.name)}"><div><small>${esc(p.category)}, product No. ${p.id}</small><h3>${esc(p.name)}</h3><p>Available for wholesale and export with no minimum order. Prices on request; please quote the product number when ordering.</p><div class="btns"><a class="btn btn-primary" href="${esc(ask(p))}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i>Ask on WhatsApp</a><a class="btn btn-line" href="${esc(mail("Inquiry: " + p.name, `Hello Fortune Reef Zona,\n\nI would like a wholesale quotation for ${p.name} (No. ${p.id}).\n\nThank you.`))}"><i class="fas fa-envelope"></i>Email inquiry</a></div></div></div>`;
    document.body.append(d); d.showModal(); document.body.classList.add("locked");
    d.addEventListener("click", (ev) => { if (ev.target === d || ev.target.closest(".x")) d.close(); });
    d.addEventListener("close", () => { d.remove(); document.body.classList.remove("locked"); b.focus(); });
  });
}

async function dataBits() {
  const best = $("#best"), counts = $$("[data-n]");
  if (!best && !counts.length) return;
  const all = await data();
  counts.forEach((el) => { const c = el.dataset.n.split("|"); el.textContent = `${el.dataset.n === "*" ? all.length : all.filter((p) => c.includes(p.category)).length} products`; });
  if (best) { best.innerHTML = all.filter((p) => p.isBestSeller).slice(3, 11).map(card).join(""); ScrollTrigger?.refresh(); }
}

async function catalogue() {
  const grid = $("#grid");
  if (!grid) return;
  const count = $("#count"), more = $("#more"), chips = $("#chips"), input = $("#search");
  let all;
  try { all = await data(); } catch { count.textContent = "Products could not be loaded. Please reload the page."; return; }
  const cats = [...new Set(all.map((p) => p.category))].sort();
  const want = new URLSearchParams(location.search).get("category");
  let cat = cats.includes(want) ? want : "All", list = [], n = 0;
  const num = (c) => (c === "All" ? all.length : c === "Best sellers" ? all.filter((p) => p.isBestSeller).length : all.filter((p) => p.category === c).length);
  chips.innerHTML = ["All", "Best sellers", ...cats].map((c) => `<button class="chip" data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c)} (${num(c)})</button>`).join("");
  const add = () => { grid.insertAdjacentHTML("beforeend", list.slice(n, n + 24).map(card).join("")); n = Math.min(n + 24, list.length); more.hidden = n >= list.length; count.textContent = list.length ? `Showing ${n} of ${list.length} products` : "No products match. Try another keyword or category."; ScrollTrigger?.refresh(); };
  const run = () => { const q = input.value.trim().toLowerCase(); list = all.filter((p) => (cat === "All" || (cat === "Best sellers" ? p.isBestSeller : p.category === cat)) && (!q || (p.name + " " + p.category).toLowerCase().includes(q))); grid.innerHTML = ""; n = 0; add(); };
  chips.onclick = (e) => { const b = e.target.closest(".chip"); if (!b) return; cat = b.dataset.c; $$(".chip", chips).forEach((x) => x.setAttribute("aria-pressed", x === b)); run(); };
  let t; input.oninput = () => { clearTimeout(t); t = setTimeout(run, 150); };
  more.onclick = add;
  $("#view").onclick = (e) => { const on = grid.classList.toggle("list"); e.currentTarget.setAttribute("aria-pressed", on); ScrollTrigger?.refresh(); };
  $("#print").onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    const out = $(".print-only");
    out.innerHTML = `<h1>Fortune Reef Zona: Product List</h1><p>${list.length} products. ${MAIL}, +62 857-7444-4805</p>` + cats.map((c) => [c, list.filter((p) => p.category === c)]).filter(([, l]) => l.length).map(([c, l]) => `<h2>${esc(c)} (${l.length})</h2><div class="pg">${l.map((p) => `<div><img src="${esc(encodeURI(p.image).replace(/#/g, "%23"))}" alt="">No. ${p.id}<br>${esc(p.name)}</div>`).join("")}</div>`).join("");
    await Promise.race([Promise.all($$("img", out).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 8000))]);
    btn.disabled = false; print();
  };
  run();
}

chrome(); smooth(); hero(); gallery(); loaderScroll(); reveals(); modal();
loader(); dataBits().catch(console.error); catalogue();
addEventListener("load", () => ScrollTrigger?.refresh());
document.fonts?.ready.then(() => ScrollTrigger?.refresh());
