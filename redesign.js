/* ==========================================================================
   Fortune Reef Zona — Redesign runtime
   Libraries: GSAP + ScrollTrigger, Lenis (global, loaded via <script>),
   Three.js (ES module import).
   ========================================================================== */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const Lenis = window.Lenis;
if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = window.matchMedia("(max-width: 860px)").matches;
const isDesktop = window.matchMedia("(min-width: 861px)").matches;

document.documentElement.classList.toggle("reduced", reduceMotion);

/* ---------- Shared chrome (nav + footer) ---------- */
const NAV = [
  { href: "index.html", label: "Home" },
  { href: "about.html", label: "About" },
  { href: "categories.html", label: "Categories" },
  { href: "products.html", label: "Products" },
  { href: "programs.html", label: "Programs" },
  { href: "flipbook.html", label: "Flipbook" },
];

function currentPage() {
  const p = window.location.pathname.split("/").pop();
  return p === "" ? "index.html" : p;
}

function renderChrome() {
  const here = currentPage();
  const navHost = document.getElementById("site-nav");
  if (navHost) {
    navHost.outerHTML = `
    <a class="skip-link" href="#main">Lewati ke konten</a>
    <nav class="nav" id="nav" aria-label="Utama">
      <a class="brand" href="index.html">
        <img src="image/Logo.png" alt="Logo Fortune Reef Zona" />
        <span class="brand-text">Fortune Reef Zona</span>
      </a>
      <button class="nav-toggle" id="nav-toggle" aria-label="Buka menu" aria-expanded="false" aria-controls="nav-links">
        <i class="fas fa-bars"></i>
      </button>
      <ul class="nav-links" id="nav-links">
        ${NAV.map(
          (n) =>
            `<li><a href="${n.href}" ${n.href === here ? 'aria-current="page"' : ""}>${n.label}</a></li>`
        ).join("")}
      </ul>
    </nav>`;
  }

  const footHost = document.getElementById("site-footer");
  if (footHost) {
    footHost.outerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <h3>Fortune Reef Zona</h3>
            <p>Citra Grand Cibubur CBD Ruko Marquette AR1 No. 27, Jatirangga Village, Jatisampurna District, Bekasi City, West Java 17434</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul>
              <li><a href="index.html">Home</a></li>
              <li><a href="about.html">About Us</a></li>
              <li><a href="categories.html">Categories</a></li>
              <li><a href="products.html">Products</a></li>
              <li><a href="programs.html">Programs</a></li>
              <li><a href="flipbook.html">Flipbook Catalog</a></li>
            </ul>
          </div>
          <div>
            <h4>Connect With Us</h4>
            <div class="socials">
              <a href="https://instagram.com" target="_blank" rel="noopener" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
              <a href="https://www.linkedin.com/in/fortune-reef-zona-921902372/" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fab fa-linkedin"></i></a>
              <a href="https://mail.google.com/mail/?view=cm&fs=1&to=fortunereefzona@gmail.com" target="_blank" rel="noopener" aria-label="Email"><i class="fas fa-envelope"></i></a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">&copy; 2026 Fortune Reef Zona. All Rights Reserved.</div>
      </div>
    </footer>`;
  }
}

function initNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  if (document.body.dataset.nav === "dark") nav.classList.add("is-dark");

  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.innerHTML = open ? '<i class="fas fa-xmark"></i>' : '<i class="fas fa-bars"></i>';
  });
}

/* ---------- Smooth scroll ---------- */
let lenis = null;
function initSmoothScroll() {
  if (reduceMotion || !Lenis || !gsap) return;
  lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.4 });
  if (ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- 3D scene factory ----------
   Shapes morph between three forms as the user scrolls.
   The scene pauses when offscreen and renders once when reduced motion is on. */
const SHAPES = {
  reef: () => new THREE.IcosahedronGeometry(1.6, 1),
  wave: () => new THREE.TorusKnotGeometry(1.05, 0.32, 180, 24, 2, 3),
  drop: () => new THREE.OctahedronGeometry(1.75, 0),
};

function createScene(canvas, { particles = 900, shape = "reef", color = 0x00b3a4, rotate = true } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    canvas.classList.add("is-hidden");
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.z = 6.4;

  const group = new THREE.Group();
  scene.add(group);

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x008cff, wireframe: true, transparent: true, opacity: 0.5 });
  const core = new THREE.Mesh(SHAPES[shape](), wireMat);
  group.add(core);

  const innerMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 });
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 2), innerMat);
  group.add(inner);

  // Particle halo
  const positions = new Float32Array(particles * 3);
  for (let i = 0; i < particles; i++) {
    const r = 2.7 + Math.random() * 1.9;
    const u = Math.random() * 2 - 1;
    const t = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    positions[i * 3] = r * s * Math.cos(t);
    positions[i * 3 + 1] = r * u;
    positions[i * 3 + 2] = r * s * Math.sin(t);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ size: 0.022, color: 0x7fd8ff, transparent: true, opacity: 0.85, depthWrite: false })
  );
  scene.add(points);

  const state = { progress: 0, targetShape: shape, pointerX: 0, pointerY: 0, visible: true, raf: 0 };
  let currentShape = shape;

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }

  function setShape(name) {
    if (name === currentShape || !SHAPES[name]) return;
    currentShape = name;
    core.geometry.dispose();
    core.geometry = SHAPES[name]();
  }

  function render(time) {
    const p = state.progress;
    if (rotate) {
      group.rotation.y = time * 0.00012 + p * Math.PI * 1.6;
      group.rotation.x = p * 0.9 + state.pointerY * 0.15;
    }
    group.rotation.z = state.pointerX * 0.12;
    const s = 1 + Math.sin(time * 0.0006) * 0.03;
    core.scale.setScalar(s);
    inner.rotation.y = -time * 0.0002;
    points.rotation.y = time * 0.00006 + p * 0.6;
    renderer.render(scene, camera);
  }

  function loop(time) {
    if (!state.visible) {
      state.raf = 0;
      return;
    }
    render(time);
    state.raf = requestAnimationFrame(loop);
  }

  function start() {
    if (reduceMotion) {
      render(0);
      return;
    }
    if (!state.raf && state.visible) state.raf = requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver(
    ([entry]) => {
      state.visible = entry.isIntersecting;
      if (state.visible) start();
    },
    { threshold: 0.01 }
  );
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  start();

  return {
    setProgress(p) {
      state.progress = Math.min(Math.max(p, 0), 1);
      if (reduceMotion) render(0);
    },
    setShape(name) {
      setShape(name);
      if (reduceMotion) render(0);
    },
    setPointer(x, y) {
      state.pointerX = x;
      state.pointerY = y;
    },
    dispose() {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(state.raf);
      renderer.dispose();
      core.geometry.dispose();
      pGeo.dispose();
    },
  };
}

/* Pointer parallax for a canvas */
function bindPointer(canvas, scene) {
  if (!scene || reduceMotion || isMobile) return;
  const host = canvas.parentElement;
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    scene.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  });
  host.addEventListener("pointerleave", () => scene.setPointer(0, 0));
}

/* ---------- Hero: photo collage with scroll-driven 3D motion ---------- */
function initHero() {
  const stage = document.getElementById("collage");
  if (!stage) return;
  const panels = stage.querySelectorAll(".panel");

  if (gsap && !reduceMotion) {
    // Intro: panels rise in one after another, title lines slide up
    gsap.from(panels, {
      opacity: 0, y: 80, rotateX: -18, transformPerspective: 1200, transformOrigin: "50% 100%",
      duration: 1.3, ease: "power4.out", stagger: 0.14, delay: 0.1,
    });
    gsap.from(".title-left .small, .title-left .big, .title-right, .kicker-top", {
      opacity: 0, y: 40, duration: 1.1, ease: "power3.out", stagger: 0.1, delay: 0.5,
    });
    gsap.from(".logo-card, .hero-cta", { opacity: 0, y: -20, duration: 1, ease: "power3.out", delay: 0.2 });
  }

  if (ScrollTrigger && !reduceMotion) {
    // Each panel drifts at its own depth and tilts in 3D as the hero scrolls away
    panels.forEach((el) => {
      const depth = Number(el.dataset.depth || 1);
      gsap.to(el, {
        yPercent: -10 * depth,
        rotateY: depth > 1 ? -8 : 6,
        rotateX: 4,
        transformPerspective: 1400,
        ease: "none",
        scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true },
      });
    });
    gsap.to(".title-left, .title-right", {
      yPercent: -25, opacity: 0.15, ease: "none",
      scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true },
    });
  }

  // Pointer parallax on desktop: panels lean toward the cursor
  if (!reduceMotion && !isMobile) {
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      panels.forEach((el) => {
        const d = Number(el.dataset.depth || 1) * 10;
        el.style.translate = `${x * d}px ${y * d}px`;
      });
    });
    stage.addEventListener("pointerleave", () => panels.forEach((el) => (el.style.translate = "")));
  }
}

/* ---------- Inner-page banners: light ambient 3D ---------- */
function initPageCanvases() {
  document.querySelectorAll(".page-hero .canvas-bg").forEach((canvas) => {
    const scene = createScene(canvas, { particles: isMobile ? 260 : 600, shape: "wave", color: 0x00b3a4 });
    if (!scene) return;
    bindPointer(canvas, scene);
    if (ScrollTrigger && !reduceMotion) {
      ScrollTrigger.create({
        trigger: canvas.parentElement,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => scene.setProgress(self.progress),
      });
    }
  });
}

/* ---------- Pinned 3D story (desktop) / stacked (mobile) ---------- */
function initStory() {
  const section = document.querySelector(".story");
  if (!section) return;
  const canvas = section.querySelector(".story-canvas");
  const steps = [...section.querySelectorAll(".story-step")];
  const bars = [...section.querySelectorAll(".progress i")];
  const scene = canvas ? createScene(canvas, { particles: isMobile ? 300 : 700, shape: "wave", color: 0x5ccf7a }) : null;
  if (scene) bindPointer(canvas, scene);

  const shapeFor = ["reef", "wave", "drop"];
  function setActive(index) {
    steps.forEach((s, i) => s.classList.toggle("is-active", i === index));
    if (scene) scene.setShape(shapeFor[index]);
  }
  setActive(0);

  if (!ScrollTrigger || reduceMotion) {
    // Static fallback: show first step only
    steps.forEach((s, i) => s.classList.toggle("is-active", i === 0));
    return;
  }

  ScrollTrigger.matchMedia({
    "(min-width: 861px)": function () {
      const wrap = section.querySelector(".story-wrap");
      ScrollTrigger.create({
        trigger: wrap,
        start: "top top",
        end: "+=240%",
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          const idx = Math.min(steps.length - 1, Math.floor(p * steps.length));
          setActive(idx);
          bars.forEach((b, i) => {
            const local = Math.min(Math.max(p * steps.length - i, 0), 1);
            b.style.setProperty("--p", local.toFixed(3));
          });
          if (scene) scene.setProgress(p);
        },
      });
    },
    "(max-width: 860px)": function () {
      // Mobile: each step reveals as the user scrolls past it
      steps.forEach((s, i) => {
        ScrollTrigger.create({
          trigger: s,
          start: "top 70%",
          end: "bottom 30%",
          onToggle: (self) => { if (self.isActive) setActive(i); },
        });
      });
    },
  });
}

/* ---------- Reveal on scroll ---------- */
function initReveals() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (!gsap || !ScrollTrigger || reduceMotion) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }
  // Content stays visible without JS; JS only animates it in from below.
  items.forEach((el) => {
    gsap.from(el, {
      opacity: 0, y: 40, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    });
  });
}

function initStagger() {
  if (!gsap || !ScrollTrigger || reduceMotion) return;
  gsap.utils.toArray(".stagger-group").forEach((group) => {
    gsap.from(group.children, {
      opacity: 0, y: 50, rotateX: -12, transformOrigin: "50% 100%", duration: 1, ease: "power3.out", stagger: 0.12,
      scrollTrigger: { trigger: group, start: "top 82%", once: true },
    });
  });
}

/* ---------- Tilt cards (pointer based, 3D) ---------- */
function bindTilt(el, max = 10) {
  if (reduceMotion || isMobile) return;
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)`;
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  });
  el.addEventListener("pointerleave", () => {
    el.style.transform = "";
  });
}
function initTilt() {
  document.querySelectorAll("[data-tilt]").forEach((el) => bindTilt(el, 9));
}

/* ---------- Counters ---------- */
function initCounters() {
  const nums = document.querySelectorAll("[data-count]");
  if (!nums.length) return;
  nums.forEach((el) => {
    const target = Number(el.dataset.count);
    const fmt = (v) => Math.round(v).toLocaleString("id-ID");
    if (!gsap || !ScrollTrigger || reduceMotion) {
      el.textContent = fmt(target);
      return;
    }
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 2, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      onUpdate: () => (el.textContent = fmt(obj.v)),
    });
  });
}

/* ---------- About: word-by-word reveal tied to scroll ---------- */
function initAboutWords() {
  const wrap = document.querySelector("[data-words]");
  if (!wrap) return;
  const text = wrap.textContent.trim();
  wrap.setAttribute("aria-label", text);
  wrap.innerHTML = text
    .split(/\s+/)
    .map((w) => `<span class="word" aria-hidden="true">${w}</span>`)
    .join(" ");
  if (!gsap || !ScrollTrigger || reduceMotion) {
    wrap.querySelectorAll(".word").forEach((w) => (w.style.opacity = 1));
    return;
  }
  gsap.to(wrap.querySelectorAll(".word"), {
    opacity: 1, stagger: 0.08, ease: "none",
    scrollTrigger: { trigger: wrap, start: "top 80%", end: "bottom 45%", scrub: true },
  });
}

/* ---------- Programs: timeline fill ---------- */
function initTimeline() {
  const tl = document.querySelector(".timeline");
  if (!tl || !gsap || !ScrollTrigger || reduceMotion) return;
  const fill = tl.querySelector(".timeline-fill");
  ScrollTrigger.create({
    trigger: tl, start: "top 70%", end: "bottom 60%", scrub: true,
    onUpdate: (self) => fill && fill.style.setProperty("--p", self.progress.toFixed(3)),
  });
  tl.querySelectorAll(".tl-item").forEach((item) => {
    ScrollTrigger.create({
      trigger: item, start: "top 65%",
      onEnter: () => item.classList.add("is-in"),
      onLeaveBack: () => item.classList.remove("is-in"),
    });
  });
}

/* ---------- Categories: image zoom-in when card enters ---------- */
function initCategoryCards() {
  document.querySelectorAll(".cat-card").forEach((card) => {
    if (!ScrollTrigger || reduceMotion) { card.classList.add("in"); return; }
    ScrollTrigger.create({ trigger: card, start: "top 75%", once: true, onEnter: () => card.classList.add("in") });
  });
}

/* ---------- Products ---------- */
const PAGE_SIZE = 24;
const imgPath = (p) => encodeURI(p.image);

async function loadProducts() {
  const res = await fetch("products.json");
  if (!res.ok) throw new Error("products.json tidak bisa dimuat");
  return res.json();
}

function productCard(p) {
  const best = p.isBestSeller ? '<span class="badge-best">BEST SELLER</span>' : "";
  return `
  <article class="product-card" data-tilt>
    <div class="wrap">
      ${best}
      <div class="img-wrap"><img src="${imgPath(p)}" alt="${p.name}" loading="lazy" decoding="async" /></div>
    </div>
    <div class="cat">${p.category}</div>
    <h3>${p.name}</h3>
    <div class="meta">
      <span><i class="fas fa-star" style="color:#ffb400"></i> ${p.rating}</span>
      <span>${p.reviewCount} ulasan</span>
    </div>
  </article>`;
}

function initProducts() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  const chipsHost = document.getElementById("chips");
  const search = document.getElementById("search");
  const count = document.getElementById("product-count");
  const more = document.getElementById("load-more");
  const empty = document.getElementById("empty");

  let all = [];
  let filtered = [];
  let shown = 0;
  let category = "All";
  let q = "";

  function applyFilters() {
    const term = q.trim().toLowerCase();
    filtered = all.filter(
      (p) =>
        (category === "All" || p.category === category) &&
        (term === "" || p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term))
    );
    shown = 0;
    grid.innerHTML = "";
    count.textContent = `${filtered.length.toLocaleString("id-ID")} produk`;
    empty.classList.toggle("show", filtered.length === 0);
    renderMore();
  }

  function renderMore() {
    const next = filtered.slice(shown, shown + PAGE_SIZE);
    grid.insertAdjacentHTML("beforeend", next.map(productCard).join(""));
    shown += next.length;
    more.hidden = shown >= filtered.length;
    grid.querySelectorAll("[data-tilt]:not([data-bound])").forEach((el) => {
      el.dataset.bound = "1";
      bindTilt(el, 7);
    });
    if (gsap && !reduceMotion) {
      gsap.from(grid.querySelectorAll(".product-card:nth-last-child(-n+" + next.length + ")"), {
        opacity: 0, y: 30, duration: 0.7, ease: "power3.out", stagger: 0.03, clearProps: "transform,opacity",
      });
    }
  }

  loadProducts()
    .then((data) => {
      all = data;
      const cats = [...new Set(all.map((p) => p.category))].sort();
      chipsHost.innerHTML =
        [`<button class="chip" aria-pressed="true" data-cat="All">Semua (${all.length})</button>`]
          .concat(
            cats.map((c) => {
              const n = all.filter((p) => p.category === c).length;
              return `<button class="chip" aria-pressed="false" data-cat="${c}">${c} (${n})</button>`;
            })
          )
          .join("");
      applyFilters();
    })
    .catch((err) => {
      count.textContent = "Produk belum dapat dimuat. Coba muat ulang halaman.";
      console.error(err);
    });

  chipsHost.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    category = btn.dataset.cat;
    chipsHost.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === btn)));
    applyFilters();
  });

  let t;
  search.addEventListener("input", (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      q = e.target.value;
      applyFilters();
    }, 180);
  });

  more.addEventListener("click", renderMore);
}

/* ---------- Categories page: product counts ---------- */
function initCategoryCounts() {
  const targets = document.querySelectorAll("[data-cat-count]");
  if (!targets.length) return;
  loadProducts()
    .then((data) => {
      targets.forEach((el) => {
        const names = el.dataset.catCount.split(",").map((s) => s.trim());
        const n = data.filter((p) => names.includes(p.category)).length;
        el.textContent = `${n.toLocaleString("id-ID")} produk`;
      });
    })
    .catch(() => {});
}

/* ---------- Boot ---------- */
function boot() {
  renderChrome();
  initNav();
  initSmoothScroll();
  initHero();
  initPageCanvases();
  initStory();
  initStagger();
  initReveals();
  initTilt();
  initCounters();
  initAboutWords();
  initTimeline();
  initCategoryCards();
  initProducts();
  initCategoryCounts();

  if (ScrollTrigger) {
    window.addEventListener("load", () => ScrollTrigger.refresh());
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
