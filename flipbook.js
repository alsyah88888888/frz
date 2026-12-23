/**
 * HEYZINE-CLASS PDF FLIPBOOK ENGINE — PT FORTUNE REEF ZONA
 * 50-Page Product Catalogue 2026 (High-Res WebP + Smart Preload + Zoom/Pan + Full Search)
 */

let pageFlipInstance = null;
let catalogData = null;
let totalPagesCount = 50;
let isAudioEnabled = true;
let audioCtx = null;

// Zoom & Pan State
let zoomScale = 1;
const ZOOM_STEPS = [1, 1.5, 2.1];
let zoomIndex = 0;
let panX = 0;
let panY = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let resizeBound = false;
let currentModeMobile = window.innerWidth <= 768;

document.addEventListener("DOMContentLoaded", function () {
  // Restore light/dark theme (default: Light Studio like Heyzine)
  const savedTheme = localStorage.getItem("frz-flipbook-theme") || "light";
  const btnTheme = document.getElementById("btn-theme-toggle");
  if (savedTheme === "dark") {
    document.body.classList.add("theme-dark");
    if (btnTheme) btnTheme.innerHTML = '<i class="fas fa-sun"></i>';
  } else {
    if (btnTheme) btnTheme.innerHTML = '<i class="fas fa-moon"></i>';
  }

  initFlipbookApp();
});

async function initFlipbookApp() {
  const loader = document.getElementById("flipbook-loader");
  try {
    const res = await fetch("assets/catalogue-index.json?v=7");
    if (!res.ok) throw new Error("Failed to load catalogue index");
    catalogData = await res.json();
    totalPagesCount = catalogData.totalPages;

    // Populate UI Navigation
    buildCategoryDropdown();
    populateTOCDrawer();
    populateThumbnailsDrawer();

    // Build all 50 PDF page elements
    renderPDFPages();

    // Check URL hash (#page=13) for deep linking
    const startIdx = getInitialPageIndexFromHash();

    // Initialize StPageFlip Engine
    setupPageFlipEngine(startIdx);

    // Attach Controls, Search, Zoom/Pan & Keyboard shortcuts
    setupAllEventListeners();

    // Preload neighbors around starting page
    preloadNearbyPages(startIdx);

    // Fade out loader once cover / start page is ready
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => {
        loader.style.display = "none";
      }, 300);
    }
  } catch (err) {
    console.error("Flipbook initialization error:", err);
    if (loader) {
      loader.innerHTML = `
        <div style="color: #ef4444; font-size: 2rem;"><i class="fas fa-exclamation-triangle"></i></div>
        <p class="loader-title">Failed to load catalogue</p>
        <span class="loader-sub">${err.message}</span>
        <button onclick="location.reload()" class="topbar-pill-btn" style="margin-top: 12px;">
          <i class="fas fa-redo"></i> Reload
        </button>
      `;
    }
  }
}

function getInitialPageIndexFromHash() {
  const hash = window.location.hash || "";
  const m = hash.match(/page=(\d+)/i);
  if (m) {
    const p = parseInt(m[1], 10);
    if (p >= 1 && p <= totalPagesCount) return p - 1;
  }
  return 0;
}

/* ========================================================
   RENDER 50 PDF PAGES INTO FLIPBOOK CONTAINER
   ======================================================== */
function renderPDFPages() {
  const bookContainer = document.getElementById("flipbook");
  if (!bookContainer || !catalogData) return;

  const hotspotsByPage = {};
  if (Array.isArray(catalogData.tocHotspots)) {
    hotspotsByPage[6] = catalogData.tocHotspots;
  }

  let html = "";
  catalogData.pages.forEach((p, idx) => {
    const pnum = p.page;
    const isCover = pnum === 1 || pnum === totalPagesCount;
    const density = isCover ? "hard" : "soft";
    const sideClass = isCover
      ? "pdf-page-cover"
      : idx % 2 === 1
      ? "page-left"
      : "page-right";

    // Eager load first 4 pages so opening is instantaneous
    const loadAttr = idx < 4 ? "eager" : "lazy";

    let hotspotsHTML = "";
    if (hotspotsByPage[pnum]) {
      hotspotsByPage[pnum].forEach((h) => {
        hotspotsHTML += `
          <div
            class="pdf-hotspot-link"
            style="top:${h.top}%; left:${h.left}%; width:${h.width}%; height:${h.height}%;"
            title="Jump to ${h.label} (Page ${h.targetPage})"
            onclick="event.stopPropagation(); goToPageNumber(${h.targetPage});"
          ></div>
        `;
      });
    }

    html += `
      <div class="catalog-page ${sideClass}" data-density="${density}" data-page="${pnum}">
        <img
          class="pdf-page-img"
          src="${p.image}"
          alt="PT Fortune Reef Zona Catalogue Page ${pnum} - ${p.label}"
          loading="${loadAttr}"
          decoding="async"
          draggable="false"
        />
        ${hotspotsHTML}
      </div>
    `;
  });

  bookContainer.innerHTML = html;
}

// Preload nearby pages in background for zero-lag page flips
const preloadedSet = new Set();
function preloadNearbyPages(centerIdx) {
  if (!catalogData) return;
  for (let offset = -2; offset <= 4; offset++) {
    const idx = centerIdx + offset;
    if (idx >= 0 && idx < totalPagesCount && !preloadedSet.has(idx)) {
      preloadedSet.add(idx);
      const img = new Image();
      img.src = catalogData.pages[idx].image;
    }
  }
}

/* ========================================================
   STPAGEFLIP ENGINE SETUP (EXACT A4 ASPECT RATIO)
   ======================================================== */
function computePageDimensions() {
  const isMobile = window.innerWidth <= 768;
  const aspect = (catalogData && catalogData.aspectRatio) || 0.7074;
  const availHeight = window.innerHeight - (isMobile ? 132 : 140);
  const availWidth = window.innerWidth - (isMobile ? 28 : 150);

  let pageWidth, pageHeight;
  if (isMobile) {
    pageHeight = Math.min(availHeight, 680);
    pageWidth = Math.round(pageHeight * aspect);
    if (pageWidth > availWidth) {
      pageWidth = Math.floor(availWidth);
      pageHeight = Math.round(pageWidth / aspect);
    }
  } else {
    pageHeight = Math.min(Math.max(availHeight, 440), 860);
    pageWidth = Math.round(pageHeight * aspect);
    if (pageWidth * 2 > availWidth) {
      pageWidth = Math.floor(availWidth / 2);
      pageHeight = Math.round(pageWidth / aspect);
    }
  }

  return { isMobile, pageWidth, pageHeight };
}

function setupPageFlipEngine(startPageIdx = 0) {
  const flipContainer = document.getElementById("flipbook");
  if (!flipContainer) return;

  const { isMobile, pageWidth, pageHeight } = computePageDimensions();
  currentModeMobile = isMobile;

  flipContainer.style.width = (isMobile ? pageWidth : pageWidth * 2) + "px";
  flipContainer.style.height = pageHeight + "px";

  pageFlipInstance = new St.PageFlip(flipContainer, {
    width: pageWidth,
    height: pageHeight,
    size: "fixed",
    minWidth: 260,
    maxWidth: 1000,
    minHeight: 360,
    maxHeight: 1400,
    drawShadow: true,
    maxShadowOpacity: 0.45,
    showCover: true,
    usePortrait: isMobile,
    mobileScrollSupport: false,
    startPage: startPageIdx,
    flippingTime: 650,
    showPageCorners: true,
    clickEventForward: true,
  });

  const allPages = flipContainer.querySelectorAll(".catalog-page");
  pageFlipInstance.loadFromHTML(allPages);

  updateUIForPage(startPageIdx);

  pageFlipInstance.on("flip", (e) => {
    const curIdx = e.data;
    updateUIForPage(curIdx);
    preloadNearbyPages(curIdx);
    playPaperFlipSound();

    const hint = document.getElementById("reader-hint");
    if (hint) hint.classList.add("hide");
  });

  if (!resizeBound) {
    resizeBound = true;
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!pageFlipInstance) return;
        const nowMobile = window.innerWidth <= 768;
        if (nowMobile !== currentModeMobile) {
          // Reload cleanly at current page when switching mobile <-> desktop layout
          const curPage = pageFlipInstance.getCurrentPageIndex() + 1;
          window.location.hash = `page=${curPage}`;
          window.location.reload();
        } else {
          pageFlipInstance.update();
        }
      }, 280);
    });
  }
}

/* ========================================================
   SYNC UI: COVER CENTERING, PAGE NUMBER, SECTION, THUMBNAIL
   ======================================================== */
function updateUIForPage(curIdx) {
  const stageCenter = document.getElementById("book-stage-center");
  const pageInput = document.getElementById("page-jump-input");
  const totalLabel = document.getElementById("total-pages-label");
  const scrubber = document.getElementById("page-scrubber");
  const sectionLabel = document.getElementById("current-section-label");
  const prevBtn = document.getElementById("stage-prev-btn");
  const nextBtn = document.getElementById("stage-next-btn");

  const isFrontCover = curIdx === 0;
  const isBackCover = curIdx >= totalPagesCount - 1;
  const isClosed = isFrontCover || isBackCover;

  if (stageCenter) {
    stageCenter.classList.toggle("book-closed", isClosed);
    stageCenter.classList.toggle("cover-front-centered", isFrontCover && !currentModeMobile);
    stageCenter.classList.toggle("cover-back-centered", isBackCover && !currentModeMobile);
  }

  if (totalLabel) totalLabel.textContent = totalPagesCount;

  if (scrubber) {
    scrubber.max = totalPagesCount - 1;
    scrubber.value = curIdx;
  }

  if (pageInput) {
    if (!currentModeMobile && !isClosed) {
      const left = curIdx % 2 === 1 ? curIdx + 1 : curIdx;
      const right = Math.min(left + 1, totalPagesCount);
      pageInput.value = `${left}-${right}`;
    } else {
      pageInput.value = String(curIdx + 1);
    }
  }

  if (sectionLabel && catalogData && catalogData.pages[curIdx]) {
    const info = catalogData.pages[curIdx];
    sectionLabel.textContent = `${info.label} • Page ${info.page}`;
  }

  if (prevBtn) prevBtn.disabled = curIdx === 0;
  if (nextBtn) nextBtn.disabled = curIdx >= totalPagesCount - 1;

  // Highlight active option in dropdown & thumbnails
  updateDropdownActive(curIdx + 1);
  updateThumbnailsActive(curIdx);

  // Update URL hash silently for easy sharing
  if (history.replaceState) {
    history.replaceState(null, "", `#page=${curIdx + 1}`);
  }
}

function goToPageNumber(pageNum) {
  const p = Math.max(1, Math.min(totalPagesCount, parseInt(pageNum, 10) || 1));
  const targetIdx = p - 1;
  if (pageFlipInstance) {
    resetZoom();
    pageFlipInstance.turnToPage(targetIdx);
    updateUIForPage(targetIdx);
    preloadNearbyPages(targetIdx);
  }
}

/* ========================================================
   CATEGORY DROPDOWN, TOC DRAWER & VISUAL THUMBNAILS
   ======================================================== */
function buildCategoryDropdown() {
  const btn = document.getElementById("category-dropdown-btn");
  const menu = document.getElementById("category-dropdown-menu");
  if (!btn || !menu || !catalogData) return;

  btn.onclick = (e) => {
    e.stopPropagation();
    menu.classList.toggle("open");
  };

  document.addEventListener("click", () => menu.classList.remove("open"));

  const introPages = [
    { name: "Front Cover", page: 1 },
    { name: "About Us & Vision", page: 2 },
    { name: "Export Portfolio & Process", page: 3 },
    { name: "Operations & Milestones", page: 4 },
    { name: "Container Loading Guide", page: 5 },
    { name: "Table of Contents", page: 6 },
  ];

  let html = `<div class="cat-divider-label">Company Profile</div>`;
  introPages.forEach((item) => {
    html += `
      <div class="cat-item-option" data-page="${item.page}">
        <span>${item.name}</span>
        <span class="cat-badge-meta">p. ${item.page}</span>
      </div>
    `;
  });

  html += `<div class="cat-divider-label">Product Categories (393)</div>`;
  catalogData.categories.forEach((cat) => {
    html += `
      <div class="cat-item-option" data-page="${cat.page}">
        <span><strong>${cat.num}</strong> ${cat.name}</span>
        <span class="cat-badge-meta">${cat.count} items · p.${cat.page}</span>
      </div>
    `;
  });

  html += `
    <div class="cat-divider-label">Contact</div>
    <div class="cat-item-option" data-page="${totalPagesCount}">
      <span>Back Cover & Contact</span>
      <span class="cat-badge-meta">p. ${totalPagesCount}</span>
    </div>
  `;

  menu.innerHTML = html;

  menu.querySelectorAll(".cat-item-option").forEach((opt) => {
    opt.onclick = () => {
      const targetPage = parseInt(opt.dataset.page, 10);
      menu.classList.remove("open");
      goToPageNumber(targetPage);
    };
  });
}

function updateDropdownActive(currentPageNum) {
  const opts = document.querySelectorAll("#category-dropdown-menu .cat-item-option");
  let bestOpt = null;
  opts.forEach((opt) => {
    opt.classList.remove("active");
    const p = parseInt(opt.dataset.page, 10);
    if (p <= currentPageNum) bestOpt = opt;
  });
  if (bestOpt) bestOpt.classList.add("active");
}

function populateTOCDrawer() {
  const listElem = document.getElementById("toc-list");
  if (!listElem || !catalogData) return;

  const sections = [
    { icon: "fa-book", name: "Front Cover", page: 1 },
    { icon: "fa-building", name: "About Us — Vision & Mission", page: 2 },
    { icon: "fa-boxes-stacked", name: "Export Portfolio & Process", page: 3 },
    { icon: "fa-ship", name: "Operations & Milestones", page: 4 },
    { icon: "fa-cube", name: "Container Loading Guide", page: 5 },
    { icon: "fa-list-ol", name: "Contents Overview", page: 6 },
  ];

  let html = "";
  sections.forEach((s) => {
    html += `
      <li onclick="goToPageNumber(${s.page}); closeTOCDrawer();">
        <div><i class="fas ${s.icon}" style="width:18px; color:#38bdf8;"></i> <span class="toc-cat-name">${s.name}</span></div>
        <span class="toc-badge-page">p. ${s.page}</span>
      </li>
    `;
  });

  catalogData.categories.forEach((cat) => {
    html += `
      <li onclick="goToPageNumber(${cat.page}); closeTOCDrawer();">
        <div>
          <span class="toc-cat-num">${cat.num}</span>
          <span class="toc-cat-name">${cat.name}</span>
          <span class="toc-cat-count">(${cat.count})</span>
        </div>
        <span class="toc-badge-page">p. ${cat.page}</span>
      </li>
    `;
  });

  html += `
    <li onclick="goToPageNumber(${totalPagesCount}); closeTOCDrawer();">
      <div><i class="fas fa-address-book" style="width:18px; color:#38bdf8;"></i> <span class="toc-cat-name">Contact & Back Cover</span></div>
      <span class="toc-badge-page">p. ${totalPagesCount}</span>
    </li>
  `;

  listElem.innerHTML = html;
}

function populateThumbnailsDrawer() {
  const container = document.getElementById("thumbnails-scroll");
  if (!container || !catalogData) return;

  let html = "";
  catalogData.pages.forEach((p, idx) => {
    html += `
      <div class="thumbnail-item ${idx === 0 ? "active" : ""}" data-page-idx="${idx}" onclick="goToPageNumber(${p.page})">
        <div class="thumb-img-frame">
          <img src="${p.thumb}" alt="Page ${p.page}" loading="lazy" decoding="async" />
        </div>
        <span class="thumb-caption">${p.page}. ${p.label}</span>
      </div>
    `;
  });
  container.innerHTML = html;
}

function updateThumbnailsActive(pageIdx) {
  document.querySelectorAll(".thumbnail-item").forEach((el) => {
    const idx = parseInt(el.dataset.pageIdx, 10);
    el.classList.toggle("active", idx === pageIdx);
  });
  const activeEl = document.querySelector(`.thumbnail-item[data-page-idx="${pageIdx}"]`);
  if (activeEl) {
    activeEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }
}

/* ========================================================
   ZOOM & PAN CONTROLS (READ TINY BARCODES & SPECS CLEARLY)
   ======================================================== */
function applyZoomTransform() {
  const panLayer = document.getElementById("book-pan-layer");
  const pill = document.getElementById("zoom-status-pill");
  const levelText = document.getElementById("zoom-level-text");
  const btnZoomIn = document.getElementById("btn-zoom-in");

  if (!panLayer) return;

  if (zoomScale <= 1) {
    panX = 0;
    panY = 0;
    panLayer.style.transform = "";
    panLayer.classList.remove("is-zoomed", "is-panning");
    if (pill) pill.classList.remove("active");
    if (btnZoomIn) btnZoomIn.classList.remove("active");
  } else {
    panLayer.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
    panLayer.classList.add("is-zoomed");
    if (pill) pill.classList.add("active");
    if (levelText) levelText.textContent = `${Math.round(zoomScale * 100)}%`;
    if (btnZoomIn) btnZoomIn.classList.add("active");
  }
}

function zoomIn() {
  if (zoomIndex < ZOOM_STEPS.length - 1) {
    zoomIndex++;
    zoomScale = ZOOM_STEPS[zoomIndex];
    applyZoomTransform();
  }
}

function zoomOut() {
  if (zoomIndex > 0) {
    zoomIndex--;
    zoomScale = ZOOM_STEPS[zoomIndex];
    applyZoomTransform();
  }
}

function resetZoom() {
  zoomIndex = 0;
  zoomScale = 1;
  applyZoomTransform();
}

function setupPanHandlers() {
  const stage = document.getElementById("flipbook-stage");
  const panLayer = document.getElementById("book-pan-layer");
  if (!stage || !panLayer) return;

  // Capture pointer when zoomed so dragging pans smoothly instead of flipping
  stage.addEventListener(
    "mousedown",
    (e) => {
      if (zoomScale <= 1) return;
      if (e.target.closest("button, a, input")) return;
      isPanning = true;
      panStartX = e.clientX - panX;
      panStartY = e.clientY - panY;
      panLayer.classList.add("is-panning");
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );

  window.addEventListener("mousemove", (e) => {
    if (!isPanning) return;
    panX = e.clientX - panStartX;
    panY = e.clientY - panStartY;
    applyZoomTransform();
  });

  window.addEventListener("mouseup", () => {
    if (!isPanning) return;
    isPanning = false;
    panLayer.classList.remove("is-panning");
  });
}

/* ========================================================
   ALL EVENT LISTENERS
   ======================================================== */
function setupAllEventListeners() {
  setupPanHandlers();

  // Stage Arrows
  const stagePrev = document.getElementById("stage-prev-btn");
  const stageNext = document.getElementById("stage-next-btn");
  if (stagePrev) stagePrev.onclick = () => { resetZoom(); pageFlipInstance && pageFlipInstance.flipPrev(); };
  if (stageNext) stageNext.onclick = () => { resetZoom(); pageFlipInstance && pageFlipInstance.flipNext(); };

  // Dock Navigation
  const btnFirst = document.getElementById("btn-first-page");
  const btnPrev = document.getElementById("btn-prev-page");
  const btnNext = document.getElementById("btn-next-page");
  const btnLast = document.getElementById("btn-last-page");

  if (btnFirst) btnFirst.onclick = () => goToPageNumber(1);
  if (btnPrev) btnPrev.onclick = () => { resetZoom(); pageFlipInstance && pageFlipInstance.flipPrev(); };
  if (btnNext) btnNext.onclick = () => { resetZoom(); pageFlipInstance && pageFlipInstance.flipNext(); };
  if (btnLast) btnLast.onclick = () => goToPageNumber(totalPagesCount);

  // Page Input Jump
  const pageInput = document.getElementById("page-jump-input");
  if (pageInput) {
    pageInput.addEventListener("focus", function () {
      this.select();
    });
    pageInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        const num = parseInt(this.value.split("-")[0], 10);
        if (!isNaN(num)) goToPageNumber(num);
        this.blur();
      }
    });
  }

  // Page Slider
  const scrubber = document.getElementById("page-scrubber");
  if (scrubber) {
    scrubber.addEventListener("input", function () {
      goToPageNumber(parseInt(this.value, 10) + 1);
    });
  }

  // Zoom Buttons
  const btnZoomIn = document.getElementById("btn-zoom-in");
  const btnZoomOut = document.getElementById("btn-zoom-out");
  const btnZoomReset = document.getElementById("btn-zoom-reset");
  if (btnZoomIn) btnZoomIn.onclick = zoomIn;
  if (btnZoomOut) btnZoomOut.onclick = zoomOut;
  if (btnZoomReset) btnZoomReset.onclick = resetZoom;

  // Sound Toggle
  const btnSound = document.getElementById("btn-sound");
  if (btnSound) {
    btnSound.onclick = function () {
      isAudioEnabled = !isAudioEnabled;
      this.classList.toggle("active", isAudioEnabled);
      this.innerHTML = isAudioEnabled
        ? '<i class="fas fa-volume-up"></i>'
        : '<i class="fas fa-volume-mute"></i>';
    };
  }

  // Theme Toggle
  const btnTheme = document.getElementById("btn-theme-toggle");
  if (btnTheme) {
    btnTheme.onclick = function () {
      document.body.classList.toggle("theme-dark");
      const isDark = document.body.classList.contains("theme-dark");
      localStorage.setItem("frz-flipbook-theme", isDark ? "dark" : "light");
      this.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    };
  }

  // Share Current Page Link
  const btnShare = document.getElementById("btn-share");
  if (btnShare) {
    btnShare.onclick = async () => {
      const url = window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        showToast("Page link copied to clipboard!");
      } catch {
        showToast("Link: " + url);
      }
    };
  }

  // Fullscreen Toggle
  const btnFullscreen = document.getElementById("btn-fullscreen");
  if (btnFullscreen) btnFullscreen.onclick = toggleFullscreen;

  // TOC & Thumbnails Drawers
  const tocBtn = document.getElementById("toc-toggle-btn");
  const tocClose = document.getElementById("toc-close-btn");
  const btnThumbs = document.getElementById("btn-thumbnails");
  const thumbsClose = document.getElementById("thumbnails-close-btn");
  const overlay = document.getElementById("drawer-overlay");

  if (tocBtn) tocBtn.onclick = openTOCDrawer;
  if (tocClose) tocClose.onclick = closeTOCDrawer;
  if (btnThumbs) btnThumbs.onclick = toggleThumbnailsDrawer;
  if (thumbsClose) thumbsClose.onclick = closeThumbnailsDrawer;
  if (overlay) {
    overlay.onclick = () => {
      closeTOCDrawer();
      closeThumbnailsDrawer();
    };
  }

  // Full-Text Search across 393 Products (Name, No., Barcode, Category)
  const searchInput = document.getElementById("flipbook-search-input");
  const searchClear = document.getElementById("search-clear-btn");
  const searchDropdown = document.getElementById("search-results-dropdown");

  if (searchInput && searchDropdown) {
    searchInput.addEventListener("input", function () {
      const q = this.value.trim().toLowerCase();
      if (searchClear) searchClear.classList.toggle("active", q.length > 0);

      if (!q || !catalogData) {
        searchDropdown.classList.remove("open");
        return;
      }

      const matches = catalogData.products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.no === q ||
          `no. ${p.no}`.includes(q) ||
          (p.barcode && p.barcode.includes(q))
      );

      if (matches.length === 0) {
        searchDropdown.innerHTML = `<div style="padding: 14px; font-size: 0.78rem; color: var(--bar-muted); text-align: center;">No products found for "${q}"</div>`;
        searchDropdown.classList.add("open");
        return;
      }

      let html = `<div class="search-results-header">${matches.length} product${matches.length > 1 ? "s" : ""} found</div>`;
      matches.slice(0, 15).forEach((m) => {
        html += `
          <div class="search-result-item" onclick="jumpFromSearch(${m.page})">
            <div class="search-result-info">
              <div class="search-result-name">${m.name}</div>
              <div class="search-result-meta">No. ${m.no} &bull; ${m.category}${m.barcode ? " &bull; " + m.barcode : ""}</div>
            </div>
            <span class="search-result-page">p. ${m.page}</span>
          </div>
        `;
      });

      searchDropdown.innerHTML = html;
      searchDropdown.classList.add("open");
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".flipbook-search-box")) {
        searchDropdown.classList.remove("open");
      }
    });
  }

  if (searchClear) {
    searchClear.onclick = () => {
      if (searchInput) {
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input"));
      }
    };
  }

  // Keyboard Shortcuts
  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;

    if (e.key === "ArrowLeft") {
      resetZoom();
      pageFlipInstance && pageFlipInstance.flipPrev();
    } else if (e.key === "ArrowRight") {
      resetZoom();
      pageFlipInstance && pageFlipInstance.flipNext();
    } else if (e.key === "+" || e.key === "=") {
      zoomIn();
    } else if (e.key === "-") {
      zoomOut();
    } else if (e.key === "f" || e.key === "F") {
      toggleFullscreen();
    } else if (e.key === "Escape") {
      resetZoom();
      closeTOCDrawer();
      closeThumbnailsDrawer();
      if (searchDropdown) searchDropdown.classList.remove("open");
    }
  });

  // Auto-hide hint banner after 6s
  const hint = document.getElementById("reader-hint");
  if (hint) {
    setTimeout(() => hint.classList.add("hide"), 6000);
  }
}

function jumpFromSearch(pageNum) {
  const dd = document.getElementById("search-results-dropdown");
  if (dd) dd.classList.remove("open");
  goToPageNumber(pageNum);
}

/* ========================================================
   DRAWERS, FULLSCREEN, TOAST & SOUND SYNTHESIZER
   ======================================================== */
function openTOCDrawer() {
  document.getElementById("toc-drawer")?.classList.add("open");
  document.getElementById("drawer-overlay")?.classList.add("active");
}

function closeTOCDrawer() {
  document.getElementById("toc-drawer")?.classList.remove("open");
  document.getElementById("drawer-overlay")?.classList.remove("active");
}

function toggleThumbnailsDrawer() {
  const drawer = document.getElementById("thumbnails-drawer");
  const btn = document.getElementById("btn-thumbnails");
  if (!drawer) return;
  const isOpen = drawer.classList.toggle("open");
  btn?.classList.toggle("active", isOpen);
  if (isOpen && pageFlipInstance) {
    updateThumbnailsActive(pageFlipInstance.getCurrentPageIndex());
  }
}

function closeThumbnailsDrawer() {
  document.getElementById("thumbnails-drawer")?.classList.remove("open");
  document.getElementById("btn-thumbnails")?.classList.remove("active");
}

function toggleFullscreen() {
  const app = document.getElementById("flipbook-app");
  const fsBtn = document.getElementById("btn-fullscreen");
  if (!app) return;

  if (!document.fullscreenElement) {
    (app.requestFullscreen || app.webkitRequestFullscreen)?.call(app);
    if (fsBtn) {
      fsBtn.classList.add("active");
      fsBtn.innerHTML = '<i class="fas fa-compress"></i>';
    }
  } else {
    document.exitFullscreen?.();
    if (fsBtn) {
      fsBtn.classList.remove("active");
      fsBtn.innerHTML = '<i class="fas fa-expand"></i>';
    }
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("flipbook-toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function playPaperFlipSound() {
  if (!isAudioEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const duration = 0.16;
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(880, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(320, audioCtx.currentTime + duration);
    filter.Q.value = 1.6;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
  } catch {}
}

/* ========================================================
   GA4 EVENT TRACKING & PDF LEAD CAPTURE GATE (FLIPBOOK)
   ======================================================== */
const FLIPBOOK_LEAD_ENDPOINT = ""; // Optional: Google Apps Script / Formspree / Supabase webhook URL

function trackFlipbookEvent(name, params = {}) {
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, { page_path: location.pathname, ...params });
    }
  } catch {}
}

function initFlipbookTrackingAndGate() {
  // WhatsApp & Email clicks
  document.addEventListener("click", (e) => {
    const waEl = e.target.closest('a[href*="wa.me"]');
    if (waEl) {
      trackFlipbookEvent("click_whatsapp", { button_location: "flipbook_topbar" });
    }
    const mailEl = e.target.closest('a[href^="mailto:"]');
    if (mailEl) {
      trackFlipbookEvent("click_email", { button_location: "flipbook" });
    }
  });

  // Debounced search tracking
  const searchInput = document.getElementById("flipbook-search-input");
  if (searchInput) {
    let searchGaTimer = null;
    searchInput.addEventListener("input", function () {
      clearTimeout(searchGaTimer);
      const q = this.value.trim();
      searchGaTimer = setTimeout(() => {
        if (q.length >= 2) {
          trackFlipbookEvent("search_product", { search_term: q, source: "flipbook" });
        }
      }, 650);
    });
  }

  // PDF Download Lead Capture Gate (shared localStorage key with main site)
  document.addEventListener("click", (e) => {
    const pdfLink = e.target.closest('a[href*="FRZ-Product-Catalogue-2026.pdf"]');
    if (!pdfLink) return;
    const pdfHref = pdfLink.getAttribute("href");
    const loc = pdfLink.closest(".toc-drawer") ? "flipbook_toc" : "flipbook_dock";

    if (localStorage.getItem("frz_catalogue_lead")) {
      trackFlipbookEvent("download_catalogue", { button_location: loc, returning_lead: true });
      return;
    }

    e.preventDefault();
    const dlg = document.createElement("dialog");
    dlg.className = "fb-lead-dialog";
    dlg.setAttribute("aria-label", "Download 2026 Export Catalogue");
    dlg.innerHTML = `
      <div class="fb-dlg-head">
        <div>
          <h3>Download 2026 Export Catalogue (PDF)</h3>
          <p>393 FMCG products with barcodes, carton specs &amp; 20FT/40FT container loading.</p>
        </div>
        <button type="button" class="fb-dlg-close" aria-label="Close"><i class="fas fa-times"></i></button>
      </div>
      <form class="fb-dlg-body" id="fb-lead-form">
        <div class="fb-form-grid">
          <div class="fb-field"><label for="fb-name">Full Name *</label><input id="fb-name" name="name" required placeholder="Your full name"></div>
          <div class="fb-field"><label for="fb-company">Company Name *</label><input id="fb-company" name="company" required placeholder="Company / Importer"></div>
          <div class="fb-field"><label for="fb-email">Business Email *</label><input id="fb-email" name="email" type="email" required placeholder="name@company.com"></div>
          <div class="fb-field"><label for="fb-country">Country *</label><input id="fb-country" name="country" required placeholder="e.g. Singapore, Hong Kong, EU"></div>
        </div>
        <button type="submit" class="fb-btn-submit"><i class="fas fa-file-pdf"></i> Unlock &amp; Download PDF</button>
        <p class="fb-form-note">Fill once — future downloads unlock automatically on this device.</p>
      </form>
    `;
    document.body.appendChild(dlg);
    dlg.showModal();

    dlg.addEventListener("click", (ev) => {
      if (ev.target === dlg || ev.target.closest(".fb-dlg-close")) dlg.close();
    });

    dlg.querySelector("#fb-lead-form").addEventListener("submit", async (ev) => {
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
      try {
        localStorage.setItem("frz_catalogue_lead", JSON.stringify(lead));
        const list = JSON.parse(localStorage.getItem("frz_submitted_leads") || "[]");
        list.unshift({ ...lead, submittedAt: new Date().toISOString() });
        localStorage.setItem("frz_submitted_leads", JSON.stringify(list.slice(0, 20)));
      } catch {}

      if (FLIPBOOK_LEAD_ENDPOINT) {
        try {
          await fetch(FLIPBOOK_LEAD_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(lead),
          });
        } catch {}
      }

      trackFlipbookEvent("download_catalogue", { button_location: loc, returning_lead: false });
      dlg.close();
      const a = document.createElement("a");
      a.href = pdfHref;
      a.download = "PT-Fortune-Reef-Zona-Product-Catalogue-2026.pdf";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast("Downloading 2026 Product Catalogue PDF...");
    });

    dlg.addEventListener("close", () => dlg.remove());
  });
}

document.addEventListener("DOMContentLoaded", initFlipbookTrackingAndGate);
