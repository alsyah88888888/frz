/* Fortune Reef Zona runtime. GSAP, ScrollTrigger and Lenis are globals; Three.js loads only where used. */
const { gsap, ScrollTrigger, Lenis } = window;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const motion = !!(gsap && ScrollTrigger) && !reduce;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const BASE = document.documentElement.dataset.base || "";

/* ===== CENTRALIZED BUSINESS & TRACKING CONFIG ===== */
const CONFIG = {
  WA: "6285774444805",
  WA_DISPLAY: "+62 857-7444-4805",
  MAIL: "fortunereefzona@gmail.com",
  LINKEDIN: "https://www.linkedin.com/company/pt-fortune-reef-zona/",
  INSTAGRAM: "", // Optional: fill with official Instagram URL when ready
  LEAD_ENDPOINT: "", // Optional: Google Apps Script / Formspree / Supabase webhook URL
  CATALOGUE_PDF: "assets/FRZ-Product-Catalogue-2026.pdf",
  PORT_OF_LOADING: "Tanjung Priok, Jakarta, Indonesia",
};

const wa = (t) => `https://wa.me/${CONFIG.WA}?text=${encodeURIComponent(t)}`;
const mail = (s, b = "") => `mailto:${CONFIG.MAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
const HELLO = "Hello PT Fortune Reef Zona, I would like to request a wholesale export quotation.";
const asset = (path) => (/^https?:\/\//i.test(path) ? path : BASE + path);
const imgSrc = (path) => esc(encodeURI(asset(path)).replace(/#/g, "%23"));

/* ===== PHASE 1: GA4 CUSTOM EVENT TRACKING ===== */
function trackEvent(eventName, params = {}) {
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, {
        page_path: location.pathname,
        ...params,
      });
    }
  } catch {}
}

function getButtonLocation(el) {
  if (el.dataset.loc) return el.dataset.loc;
  if (el.closest(".nav")) return "navbar";
  if (el.closest(".site-footer")) return "footer";
  if (el.closest("dialog.rfq-dialog")) return "rfq_modal";
  if (el.closest("dialog")) return "product_modal";
  if (el.closest(".card")) return "product_card";
  if (el.closest(".cta")) return "bottom_cta";
  if (el.closest(".split")) return "partner_split";
  if (el.closest(".load")) return "container_section";
  return "page_content";
}

function initAnalyticsDelegation() {
  document.addEventListener("click", (e) => {
    const waLink = e.target.closest('a[href*="wa.me"], [data-wa]');
    if (waLink) {
      trackEvent("click_whatsapp", {
        button_location: getButtonLocation(waLink),
        link_text: (waLink.textContent || "").trim().slice(0, 60),
      });
    }
    const mailLink = e.target.closest('a[href^="mailto:"], [data-mail]');
    if (mailLink) {
      trackEvent("click_email", {
        button_location: getButtonLocation(mailLink),
        link_text: (mailLink.textContent || "").trim().slice(0, 60),
      });
    }
  });
}

/* ===== SHARED LEAD SUBMISSION HELPER ===== */
async function sendLeadPayload(payload) {
  // Always persist locally for resilience / debugging
  try {
    const key = "frz_submitted_leads";
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    list.unshift({ ...payload, submittedAt: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(list.slice(0, 20)));
  } catch {}

  if (!CONFIG.LEAD_ENDPOINT) {
    return { sentToEndpoint: false };
  }

  try {
    const res = await fetch(CONFIG.LEAD_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    return { sentToEndpoint: res.ok };
  } catch {
    return { sentToEndpoint: false };
  }
}

/* ===== NAVIGATION & FOOTER CHROME ===== */
function chrome() {
  const here = location.pathname.split("/").pop() || "index.html";
  const isCategorySubpage = Boolean(BASE);
  const pages = [
    ["index.html", "Home"],
    ["about.html", "About"],
    ["categories.html", "Categories"],
    ["products.html", "Products"],
    ["programs.html", "Programs"],
    ["flipbook.html", "Catalogue"],
  ];
  const li = pages
    .map(([h, t]) => {
      const active = !isCategorySubpage && h === here;
      return `<li><a href="${BASE + h}"${active ? ' aria-current="page"' : ""}>${t}</a></li>`;
    })
    .join("");

  const igItem = CONFIG.INSTAGRAM
    ? `<li><a href="${esc(CONFIG.INSTAGRAM)}" target="_blank" rel="noopener"><i class="fab fa-instagram"></i>Instagram</a></li>`
    : "";

  const navHost = $("#site-nav");
  if (navHost) {
    navHost.outerHTML = `<a class="skip-link" href="#main">Skip to content</a><nav class="nav" aria-label="Main"><a class="brand" href="${BASE}index.html"><img src="${BASE}image/Logo.png" alt="Fortune Reef Zona, home"></a><button class="nav-toggle" aria-label="Menu" aria-expanded="false" aria-controls="menu"><i class="fas fa-bars"></i></button><ul class="nav-links" id="menu">${li}<li><button type="button" class="btn btn-primary" data-open-rfq="navbar">Request a quote</button></li></ul></nav>`;
  }

  const footerHost = $("#site-footer");
  if (footerHost) {
    footerHost.outerHTML = `<footer class="site-footer"><div class="container"><div class="g"><div><h3>PT Fortune Reef Zona</h3><p>Citra Grand Cibubur CBD Ruko Marquette AR1 No. 27, Jatirangga Village, Jatisampurna District, Bekasi City, West Java 17434</p><p style="margin-top:10px;font-size:.85rem;color:#8fb4ee">Port of Loading: ${CONFIG.PORT_OF_LOADING}</p></div><div><h3>Company</h3><ul>${li}</ul></div><div><h3>Products</h3><ul>${["Beverages", "Cooking & Food", "Snacks", "Personal Care", "Household Care", "Health Care", "Baby Care"].map((c) => `<li><a href="${BASE}products.html?category=${encodeURIComponent(c)}">${esc(c)}</a></li>`).join("")}</ul></div><div><h3>Contact</h3><ul><li><a href="${wa(HELLO)}" target="_blank" rel="noopener" data-loc="footer"><i class="fab fa-whatsapp"></i>${CONFIG.WA_DISPLAY}</a></li><li><a href="mailto:${CONFIG.MAIL}" data-loc="footer"><i class="fas fa-envelope"></i>${CONFIG.MAIL}</a></li><li><a href="${CONFIG.LINKEDIN}" target="_blank" rel="noopener"><i class="fab fa-linkedin"></i>LinkedIn</a></li>${igItem}<li><a href="${BASE + CONFIG.CATALOGUE_PDF}" data-pdf-gate="footer"><i class="fas fa-file-pdf"></i>Catalogue 2026 (PDF)</a></li></ul></div></div><p class="legal">&copy; 2026 PT Fortune Reef Zona. All rights reserved.</p></div></footer>`;
  }

  const nav = $(".nav"), btn = $(".nav-toggle"), menu = $("#menu");
  if (nav) {
    const onScroll = () => nav.classList.toggle("solid", scrollY > 60);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
  }
  if (btn && menu) {
    btn.onclick = () => btn.setAttribute("aria-expanded", menu.classList.toggle("open"));
  }
  $$("[data-wa]").forEach((a) => {
    a.href = wa(a.dataset.wa || HELLO);
    a.target = "_blank";
    a.rel = "noopener";
  });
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
    const move = (e) => {
      stage.style.setProperty("--px", e.clientX / innerWidth - 0.5);
      stage.style.setProperty("--py", e.clientY / innerHeight - 0.5);
    };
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
    const tilt = () =>
      slides.forEach((s) => {
        const r = s.getBoundingClientRect(), off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
        s.style.transform = `perspective(1600px) rotateY(${Math.max(-1, Math.min(1, off)) * -16}deg)`;
      });
    gsap.to(track, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: ".gallery",
        start: "top top",
        end: () => "+=" + dist(),
        pin: true,
        scrub: 0.5,
        invalidateOnRefresh: true,
        onUpdate: tilt,
        onRefresh: tilt,
      },
    });
    const focus = (e) => {
      const i = slides.indexOf(e.target.closest(".slide"));
      const st = ScrollTrigger.getAll().find((t) => t.trigger === $(".gallery") && t.pin);
      if (i >= 0 && st) scrollTo(0, st.start + (st.end - st.start) * (i / (slides.length - 1)));
    };
    track.addEventListener("focusin", focus);
    return () => {
      track.removeEventListener("focusin", focus);
      slides.forEach((s) => (s.style.transform = ""));
    };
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
  } catch {
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100), root = new T.Group();
  scene.add(root, new T.HemisphereLight(0xffffff, 0x9aa4c8, 2.1));
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 8, 6);
  scene.add(sun);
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
      o.updateMatrix();
      box.setMatrixAt(i, o.matrix);
    }
    box.instanceMatrix.needsUpdate = true;
    frame.scale.set(len, hei, WID);
    floor.scale.set(len, 0.08, WID); floor.position.y = -hei / 2 - 0.04;
    back.scale.set(len, hei, 0.04); back.position.z = -WID / 2 - 0.02;
    end.scale.set(0.04, hei, WID); end.position.x = -len / 2 - 0.02;
    for (let i = 0; i < 40; i++) {
      o.position.set(-len / 2 + (len / 40) * (i + 0.5), 0, -WID / 2 - 0.06);
      o.scale.set((len / 40) * 0.5, hei, 0.06);
      o.updateMatrix();
      ribs.setMatrixAt(i, o.matrix);
    }
    ribs.instanceMatrix.needsUpdate = true;
    root.rotation.y = mix(-0.75, -0.3, p);
    const dist = mix(6.6, 12.6, Math.min(Math.max((len - 5.9) / 6.1, 0), 1)) * Math.max(1.75, 2.5 / cam.aspect) * 0.95;
    cam.position.set(0, dist * 0.3, dist);
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  const tick = () => {
    cur += (want - cur) * 0.12;
    draw(cur);
    raf = seen && Math.abs(want - cur) > 0.0004 ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf && seen) raf = requestAnimationFrame(tick); };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    draw(cur);
  };
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }).observe(canvas);
  if (!motion) return;
  const set = (s) => { want = s.progress; kick(); };
  loader.set = set;
  if (loader.last) set(loader.last);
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

/* ===== PRODUCT DATA & OPTIONAL B2B SPECS ===== */
const data = () => (data.p ??= fetch(BASE + "products.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const ask = (p) => wa(`Hello PT Fortune Reef Zona, I am interested in ${p.name} (No. ${p.id}). Could you share the wholesale export price?`);

/* ===== PHASE 3: RFQ QUOTE CART (localStorage) ===== */
const RFQ_KEY = "frz_rfq_cart";
function getCart() {
  try { return JSON.parse(localStorage.getItem(RFQ_KEY) || "[]"); } catch { return []; }
}
function saveCart(items) {
  try { localStorage.setItem(RFQ_KEY, JSON.stringify(items)); } catch {}
  syncQuoteUI();
}
function isInCart(id) {
  return getCart().some((x) => String(x.id) === String(id));
}
function toggleCartItem(p) {
  const cart = getCart();
  const idx = cart.findIndex((x) => String(x.id) === String(p.id));
  if (idx >= 0) {
    cart.splice(idx, 1);
  } else {
    cart.push({ id: p.id, name: p.name, category: p.category, image: p.image, qty: 10 });
    trackEvent("add_to_quote", {
      item_id: String(p.id),
      item_name: p.name,
      item_category: p.category,
    });
  }
  saveCart(cart);
}

function syncQuoteUI() {
  const cart = getCart();
  const count = cart.length;

  // Update floating FAB
  let fab = $("#rfq-fab");
  if (!fab) {
    fab = document.createElement("button");
    fab.id = "rfq-fab";
    fab.type = "button";
    fab.className = "rfq-fab";
    fab.innerHTML = `<i class="fas fa-clipboard-list"></i><span>Quote List</span><span class="rfq-badge">0</span>`;
    fab.onclick = () => openRFQModal("floating_fab");
    document.body.append(fab);
  }
  const badge = $(".rfq-badge", fab);
  if (badge) badge.textContent = String(count);
  fab.hidden = count === 0;

  // Update toolbar quote counter if present on products.html
  const toolBtn = $("#open-rfq-btn");
  if (toolBtn) {
    toolBtn.innerHTML = `<i class="fas fa-clipboard-list"></i>Quote List${count ? ` (${count})` : ""}`;
  }

  // Update all Add-to-Quote buttons across cards & open modals
  $$("[data-quote-id]").forEach((btn) => {
    const added = isInCart(btn.dataset.quoteId);
    btn.classList.toggle("added", added);
    btn.setAttribute("aria-pressed", String(added));
    btn.innerHTML = added
      ? `<i class="fas fa-check"></i><span>In Quote</span>`
      : `<i class="fas fa-plus"></i><span>Add to Quote</span>`;
  });
}

function renderCardSpecs(p) {
  const tags = [];
  if (p.packSize) tags.push(esc(p.packSize));
  if (p.cartonQty) tags.push(esc(p.cartonQty));
  if (p.cbm) tags.push(`${esc(p.cbm)} CBM`);
  if (p.hsCode) tags.push(`HS ${esc(p.hsCode)}`);
  return tags.length ? `<span class="card-specs">${tags.map((t) => `<span>${t}</span>`).join("")}</span>` : "";
}

function renderModalSpecs(p) {
  const rows = [
    ["HS Code", p.hsCode],
    ["Pack Size", p.packSize],
    ["Carton Qty", p.cartonQty],
    ["Shelf Life", p.shelfLife],
    ["Volume (CBM)", p.cbm],
  ].filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "");
  if (!rows.length) return "";
  return `<dl class="pd-specs">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
}

const card = (p) => {
  const added = isInCart(p.id);
  return `<article class="card">${p.isBestSeller ? '<span class="tag">Best seller</span>' : ""}<button class="card-open" data-id="${p.id}"><img src="${imgSrc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="300" height="300"><span class="card-t"><small>${esc(p.category)}</small><b>${esc(p.name)}</b>${renderCardSpecs(p)}</span></button><div class="card-actions"><a href="${esc(ask(p))}" target="_blank" rel="noopener" data-loc="product_card" aria-label="Ask price for ${esc(p.name)}"><i class="fab fa-whatsapp"></i><span>Ask price</span></a><button type="button" class="${added ? "added" : ""}" data-quote-id="${p.id}" aria-pressed="${added}"><i class="fas fa-${added ? "check" : "plus"}"></i><span>${added ? "In Quote" : "Add to Quote"}</span></button></div></article>`;
};

/* ===== PRODUCT DETAIL MODAL & QUOTE BUTTON DELEGATION ===== */
function modal() {
  document.addEventListener("click", async (e) => {
    const rfqTrigger = e.target.closest("[data-open-rfq]");
    if (rfqTrigger) {
      e.preventDefault();
      openRFQModal(rfqTrigger.dataset.openRfq || "button");
      return;
    }

    const qBtn = e.target.closest("[data-quote-id]");
    if (qBtn) {
      e.preventDefault();
      const all = await data();
      const p = all.find((x) => String(x.id) === String(qBtn.dataset.quoteId));
      if (p) toggleCartItem(p);
      return;
    }

    const b = e.target.closest(".card-open");
    if (!b) return;
    const p = (await data()).find((x) => String(x.id) === String(b.dataset.id));
    if (!p) return;
    const added = isInCart(p.id);
    const d = document.createElement("dialog");
    d.setAttribute("aria-label", p.name);
    d.innerHTML = `<button class="x" aria-label="Close"><i class="fas fa-times"></i></button><div class="pd"><img src="${imgSrc(p.image)}" alt="${esc(p.name)}"><div><small>${esc(p.category)} &bull; Product No. ${p.id}</small><h3>${esc(p.name)}</h3><p>Available for B2B wholesale &amp; international export (FCL or LCL mixed-container consolidation from ${CONFIG.PORT_OF_LOADING}). Prices on request.</p>${renderModalSpecs(p)}<div class="btns"><button type="button" class="btn btn-orange${added ? " added" : ""}" data-quote-id="${p.id}" aria-pressed="${added}"><i class="fas fa-${added ? "check" : "plus"}"></i><span>${added ? "In Quote" : "Add to Quote"}</span></button><a class="btn btn-primary" href="${esc(ask(p))}" target="_blank" rel="noopener" data-loc="product_modal"><i class="fab fa-whatsapp"></i>WhatsApp</a><a class="btn btn-line" href="${esc(mail("Inquiry: " + p.name, `Hello PT Fortune Reef Zona,\n\nI would like a wholesale export quotation for ${p.name} (No. ${p.id}).\n\nThank you.`))}" data-loc="product_modal"><i class="fas fa-envelope"></i>Email</a></div></div></div>`;
    document.body.append(d);
    d.showModal();
    document.body.classList.add("locked");
    d.addEventListener("click", (ev) => { if (ev.target === d || ev.target.closest(".x")) d.close(); });
    d.addEventListener("close", () => { d.remove(); document.body.classList.remove("locked"); b.focus(); });
  });
}

/* ===== STRUCTURED B2B RFQ MODAL ===== */
function openRFQModal(source = "unknown") {
  const existing = $("dialog.rfq-dialog");
  if (existing) existing.close();

  const d = document.createElement("dialog");
  d.className = "rfq-dialog";
  d.setAttribute("aria-label", "Request for Quotation");

  function renderCartRows() {
    const cart = getCart();
    const wrap = $("#rfq-items-wrap", d);
    if (!wrap) return;
    if (!cart.length) {
      wrap.innerHTML = `<div class="rfq-empty">No specific products selected yet. You can still submit a general inquiry or browse <a href="${BASE}products.html" style="color:var(--blue);font-weight:600">Products</a> to add SKUs.</div>`;
      return;
    }
    wrap.innerHTML = cart
      .map(
        (item) => `<div class="rfq-row" data-row-id="${item.id}"><img src="${imgSrc(item.image)}" alt=""><div><b>${esc(item.name)}</b><small>No. ${item.id} &bull; ${esc(item.category)}</small></div><div class="rfq-qty"><input type="number" min="1" value="${item.qty || 10}" aria-label="Estimated cartons for ${esc(item.name)}"><span>ctns</span></div><button type="button" class="rfq-rm" aria-label="Remove ${esc(item.name)}"><i class="fas fa-trash-alt"></i></button></div>`
      )
      .join("");
  }

  d.innerHTML = `
    <div class="dlg-head">
      <div>
        <h3>Request for Quotation (RFQ)</h3>
        <p>Port of Loading: ${CONFIG.PORT_OF_LOADING} &bull; Flexible LCL Mixed Container &amp; FCL (20FT / 40FT)</p>
      </div>
      <button type="button" class="x" aria-label="Close"><i class="fas fa-times"></i></button>
    </div>
    <div class="dlg-body">
      <div class="rfq-layout">
        <div>
          <h4 style="margin:0 0 12px;font-family:var(--head);font-size:.98rem;color:var(--ink)">Selected Products</h4>
          <div class="rfq-items" id="rfq-items-wrap"></div>
        </div>
        <form id="rfq-form">
          <div class="form-grid">
            <div class="field"><label for="rfq-name">Full Name *</label><input id="rfq-name" name="name" required placeholder="e.g. Alex Tan"></div>
            <div class="field"><label for="rfq-company">Company Name *</label><input id="rfq-company" name="company" required placeholder="e.g. Pacific Imports Ltd"></div>
            <div class="field"><label for="rfq-email">Business Email *</label><input id="rfq-email" name="email" type="email" required placeholder="name@company.com"></div>
            <div class="field"><label for="rfq-dest">Destination Country &amp; Port *</label><input id="rfq-dest" name="destination" required placeholder="e.g. Hong Kong / Rotterdam"></div>
            <div class="field">
              <label for="rfq-inco">Incoterms *</label>
              <select id="rfq-inco" name="incoterms">
                <option value="FOB">FOB (Tanjung Priok)</option>
                <option value="CIF">CIF (Cost, Insurance &amp; Freight)</option>
                <option value="CNF">CNF / CFR</option>
                <option value="EXW">EXW (Ex Works)</option>
              </select>
            </div>
            <div class="field">
              <label for="rfq-container">Estimated Container *</label>
              <select id="rfq-container" name="container">
                <option value="LCL / Mixed Container">LCL / Mixed Container</option>
                <option value="20FT GP">20FT GP (Max 21t / 31 m³)</option>
                <option value="40FT GP">40FT GP (Max 24t / 63 m³)</option>
                <option value="40FT HC">40FT HC (Max 25t / 72 m³)</option>
              </select>
            </div>
            <div class="field full"><label for="rfq-notes">Additional Notes / Product Requests</label><textarea id="rfq-notes" name="notes" placeholder="Target shipment schedule, labeling requirements, or extra SKUs..."></textarea></div>
          </div>
          <div class="btns" style="margin-top:16px">
            <button type="submit" class="btn btn-primary" style="flex:1"><i class="fas fa-paper-plane"></i>Submit RFQ</button>
          </div>
          <div id="rfq-status"></div>
        </form>
      </div>
    </div>
  `;

  document.body.append(d);
  renderCartRows();
  d.showModal();
  document.body.classList.add("locked");

  // Pre-fill saved buyer profile if available
  try {
    const saved = JSON.parse(localStorage.getItem("frz_catalogue_lead") || "null");
    if (saved) {
      if (saved.name) $("#rfq-name", d).value = saved.name;
      if (saved.company) $("#rfq-company", d).value = saved.company;
      if (saved.email) $("#rfq-email", d).value = saved.email;
      if (saved.country) $("#rfq-dest", d).value = saved.country;
    }
  } catch {}

  d.addEventListener("input", (ev) => {
    const inp = ev.target.closest(".rfq-qty input");
    if (!inp) return;
    const row = inp.closest(".rfq-row");
    const cart = getCart();
    const item = cart.find((x) => String(x.id) === String(row.dataset.rowId));
    if (item) {
      item.qty = Math.max(1, parseInt(inp.value, 10) || 1);
      localStorage.setItem(RFQ_KEY, JSON.stringify(cart));
    }
  });

  d.addEventListener("click", (ev) => {
    if (ev.target === d || ev.target.closest(".x")) {
      d.close();
      return;
    }
    const rm = ev.target.closest(".rfq-rm");
    if (rm) {
      const row = rm.closest(".rfq-row");
      const cart = getCart().filter((x) => String(x.id) !== String(row.dataset.rowId));
      saveCart(cart);
      renderCartRows();
    }
  });

  $("#rfq-form", d).addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    const cart = getCart();
    const payload = {
      type: "rfq",
      source,
      name: String(fd.get("name") || "").trim(),
      company: String(fd.get("company") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      destination: String(fd.get("destination") || "").trim(),
      incoterms: String(fd.get("incoterms") || "FOB"),
      container: String(fd.get("container") || "LCL / Mixed Container"),
      notes: String(fd.get("notes") || "").trim(),
      items: cart.map((x) => ({ id: x.id, name: x.name, category: x.category, cartons: x.qty || 10 })),
    };

    const submitBtn = $('button[type="submit"]', ev.currentTarget);
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i>Preparing RFQ...`;

    const result = await sendLeadPayload(payload);
    trackEvent("submit_rfq", {
      item_count: payload.items.length,
      incoterms: payload.incoterms,
      container_type: payload.container,
      destination: payload.destination,
    });

    const lines = [
      "Hello PT Fortune Reef Zona, I would like to submit an Export RFQ:",
      "",
      `Name: ${payload.name}`,
      `Company: ${payload.company}`,
      `Email: ${payload.email}`,
      `Destination: ${payload.destination}`,
      `Incoterms: ${payload.incoterms}`,
      `Container: ${payload.container}`,
      "",
      payload.items.length
        ? "Requested Products:\n" + payload.items.map((it, i) => `${i + 1}. No. ${it.id} — ${it.name} (${it.cartons} cartons)`).join("\n")
        : "Requested Products: General Export Catalogue Quotation",
      payload.notes ? `\nNotes: ${payload.notes}` : "",
    ].join("\n");

    const waHref = wa(lines);
    const mailHref = mail(`Export RFQ — ${payload.company} (${payload.destination})`, lines);

    submitBtn.disabled = false;
    submitBtn.innerHTML = `<i class="fas fa-check"></i>RFQ Prepared`;

    $("#rfq-status", d).innerHTML = `
      <div class="rfq-result">
        <strong>${result.sentToEndpoint ? "RFQ received by our export team!" : "Your structured RFQ is ready to send!"}</strong>
        <span>${result.sentToEndpoint ? "You can also follow up directly via WhatsApp or Email below for a faster response:" : "Send this formatted quotation summary directly to our export desk via WhatsApp or Email:"}</span>
        <div class="btns">
          <a class="btn btn-orange" href="${esc(waHref)}" target="_blank" rel="noopener" data-loc="rfq_modal"><i class="fab fa-whatsapp"></i>Send via WhatsApp</a>
          <a class="btn btn-primary" href="${esc(mailHref)}" data-loc="rfq_modal"><i class="fas fa-envelope"></i>Send via Email</a>
        </div>
      </div>
    `;
  });

  d.addEventListener("close", () => {
    d.remove();
    document.body.classList.remove("locked");
  });
}

/* ===== PHASE 3: PDF CATALOGUE LEAD CAPTURE GATE ===== */
function triggerPdfDownload(url, locationLabel = "unknown") {
  trackEvent("download_catalogue", { button_location: locationLabel });
  const a = document.createElement("a");
  a.href = url;
  a.download = "PT-Fortune-Reef-Zona-Product-Catalogue-2026.pdf";
  a.target = "_blank";
  document.body.append(a);
  a.click();
  a.remove();
}

function initPdfLeadGate() {
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href*="FRZ-Product-Catalogue-2026.pdf"]');
    if (!link) return;
    const loc = link.dataset.pdfGate || getButtonLocation(link);
    const pdfHref = link.getAttribute("href");

    // If buyer already registered in this browser, download immediately
    if (localStorage.getItem("frz_catalogue_lead")) {
      trackEvent("download_catalogue", { button_location: loc, returning_lead: true });
      return;
    }

    e.preventDefault();
    const d = document.createElement("dialog");
    d.className = "lead-dialog";
    d.setAttribute("aria-label", "Download 2026 Export Catalogue");
    d.innerHTML = `
      <div class="dlg-head">
        <div>
          <h3>Download 2026 Export Catalogue (PDF)</h3>
          <p>393 FMCG products with barcodes, carton dimensions, CBM &amp; 20FT/40FT container loads.</p>
        </div>
        <button type="button" class="x" aria-label="Close"><i class="fas fa-times"></i></button>
      </div>
      <div class="dlg-body">
        <form id="pdf-lead-form">
          <div class="form-grid">
            <div class="field"><label for="lead-name">Full Name *</label><input id="lead-name" name="name" required placeholder="Your full name"></div>
            <div class="field"><label for="lead-company">Company Name *</label><input id="lead-company" name="company" required placeholder="Company / Importer name"></div>
            <div class="field"><label for="lead-email">Business Email *</label><input id="lead-email" name="email" type="email" required placeholder="name@company.com"></div>
            <div class="field"><label for="lead-country">Country *</label><input id="lead-country" name="country" required placeholder="e.g. Singapore, Hong Kong, Netherlands"></div>
          </div>
          <div class="btns" style="margin-top:18px">
            <button type="submit" class="btn btn-orange" style="flex:1"><i class="fas fa-file-pdf"></i>Unlock &amp; Download PDF</button>
          </div>
          <p style="margin-top:10px;font-size:.76rem;color:var(--body)">Fill once — future downloads open immediately on this device.</p>
        </form>
      </div>
    `;
    document.body.append(d);
    d.showModal();
    document.body.classList.add("locked");

    d.addEventListener("click", (ev) => { if (ev.target === d || ev.target.closest(".x")) d.close(); });
    $("#pdf-lead-form", d).addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.currentTarget);
      const lead = {
        type: "catalogue_download",
        location: loc,
        name: String(fd.get("name") || "").trim(),
        company: String(fd.get("company") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        country: String(fd.get("country") || "").trim(),
      };
      try { localStorage.setItem("frz_catalogue_lead", JSON.stringify(lead)); } catch {}
      await sendLeadPayload(lead);
      d.close();
      triggerPdfDownload(pdfHref, loc);
    });
    d.addEventListener("close", () => {
      d.remove();
      document.body.classList.remove("locked");
    });
  });
}

async function dataBits() {
  const best = $("#best"), counts = $$("[data-n]");
  if (!best && !counts.length) return;
  const all = await data();
  counts.forEach((el) => {
    const c = el.dataset.n.split("|");
    el.textContent = `${el.dataset.n === "*" ? all.length : all.filter((p) => c.includes(p.category)).length} products`;
  });
  if (best) {
    best.innerHTML = all.filter((p) => p.isBestSeller).slice(3, 11).map(card).join("");
    ScrollTrigger?.refresh();
  }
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
  const add = () => {
    grid.insertAdjacentHTML("beforeend", list.slice(n, n + 24).map(card).join(""));
    n = Math.min(n + 24, list.length);
    more.hidden = n >= list.length;
    count.textContent = list.length ? `Showing ${n} of ${list.length} products` : "No products match. Try another keyword or category.";
    ScrollTrigger?.refresh();
  };
  const run = () => {
    const q = input.value.trim().toLowerCase();
    list = all.filter((p) => (cat === "All" || (cat === "Best sellers" ? p.isBestSeller : p.category === cat)) && (!q || (p.name + " " + p.category + " " + (p.hsCode || "")).toLowerCase().includes(q)));
    grid.innerHTML = "";
    n = 0;
    add();
  };
  chips.onclick = (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    cat = b.dataset.c;
    $$(".chip", chips).forEach((x) => x.setAttribute("aria-pressed", x === b));
    run();
  };
  let t, gaTimer;
  input.oninput = () => {
    clearTimeout(t);
    t = setTimeout(run, 150);
    clearTimeout(gaTimer);
    gaTimer = setTimeout(() => {
      const term = input.value.trim();
      if (term.length >= 2) {
        trackEvent("search_product", { search_term: term, results_count: list.length });
      }
    }, 650);
  };
  more.onclick = add;
  $("#view").onclick = (e) => {
    const on = grid.classList.toggle("list");
    e.currentTarget.setAttribute("aria-pressed", on);
    ScrollTrigger?.refresh();
  };
  $("#print").onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const out = $(".print-only");
    out.innerHTML = `<h1>PT Fortune Reef Zona: Product List</h1><p>${list.length} products. ${CONFIG.MAIL}, ${CONFIG.WA_DISPLAY}</p>` + cats.map((c) => [c, list.filter((p) => p.category === c)]).filter(([, l]) => l.length).map(([c, l]) => `<h2>${esc(c)} (${l.length})</h2><div class="pg">${l.map((p) => `<div><img src="${imgSrc(p.image)}" alt="">No. ${p.id}<br>${esc(p.name)}</div>`).join("")}</div>`).join("");
    await Promise.race([Promise.all($$("img", out).map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 8000))]);
    btn.disabled = false;
    print();
  };
  run();
}

chrome();
initAnalyticsDelegation();
initPdfLeadGate();
syncQuoteUI();
smooth();
hero();
gallery();
loaderScroll();
reveals();
modal();
loader();
dataBits().catch(console.error);
catalogue();
addEventListener("load", () => ScrollTrigger?.refresh());
document.fonts?.ready.then(() => ScrollTrigger?.refresh());
