#!/usr/bin/env node
/**
 * Static SEO Category Landing Page & Sitemap Generator
 * Generates crawlable static HTML pages per category in /category/*.html
 * and updates /sitemap.xml automatically from products.json.
 *
 * Usage: node scripts/generate-category-pages.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PRODUCTS_PATH = path.join(ROOT, "products.json");
const OUT_DIR = path.join(ROOT, "category");
const SITEMAP_PATH = path.join(ROOT, "sitemap.xml");
const SITE_URL = "https://www.fortunereefzona.com";
const GTM_ID = "GTM-THSWFS3V";
const GA4_ID = "G-6J5J18BJ95";

const CATEGORY_COPY = {
  Beverages: {
    slug: "beverages",
    headline: "Indonesian Wholesale Beverages for Export",
    desc: "Export-ready Indonesian beverages including coffee, tea, UHT milk, syrups, isotonic and ready-to-drink lines supplied in mixed containers (LCL) or 20FT/40FT FCL from Tanjung Priok.",
    keywords: "Indonesian beverages exporter, wholesale drinks Indonesia, Indonesian coffee tea export, mixed container FMCG",
  },
  "Cooking & Food": {
    slug: "cooking-and-food",
    headline: "Indonesian Wholesale Food & Cooking Essentials for Export",
    desc: "Wholesale Indonesian instant noodles, sauces, seasonings, kecap manis, cooking oils, and pantry staples with Halal BPJPH/MUI, BPOM, and COO documentation.",
    keywords: "wholesale food supplier Indonesia, Indonesian food exporter, Indomie wholesale export, ABC sauce exporter",
  },
  Snacks: {
    slug: "snacks",
    headline: "Indonesian Wholesale Snacks, Biscuits & Chips for Export",
    desc: "Fast-moving Indonesian biscuits, wafers, cassava chips, crackers, and confectionery ready for APAC and European retail distribution.",
    keywords: "Indonesian snacks exporter, wholesale biscuits chips Indonesia, mixed container FMCG export",
  },
  "Personal Care": {
    slug: "personal-care",
    headline: "Indonesian Personal Care & Halal Beauty Wholesale Export",
    desc: "Leading Indonesian skincare, haircare, body care, and Halal personal care brands supplied at factory-direct wholesale prices.",
    keywords: "Indonesian personal care exporter, Halal skincare wholesale Indonesia, Wardah Shinzui Makarizo export",
  },
  "Household Care": {
    slug: "household-care",
    headline: "Indonesian Household & Laundry Care Wholesale Export",
    desc: "Detergents, fabric softeners, dishwashing liquids, and home hygiene essentials packed for LCL mixed-container and full-container export.",
    keywords: "Indonesian household care exporter, wholesale detergent Indonesia, home care FMCG export",
  },
  "Health Care": {
    slug: "health-care",
    headline: "Indonesian Herbal & OTC Health Care Wholesale Export",
    desc: "Trusted Indonesian herbal remedies, eucalyptus oils, balms, and everyday health care products with complete export documentation.",
    keywords: "Indonesian health care exporter, herbal remedy wholesale Indonesia, Tolak Angin Kayu Putih export",
  },
  "Baby Care": {
    slug: "baby-care",
    headline: "Indonesian Baby Care & Nutrition Wholesale Export",
    desc: "Quality baby nutrition, diapers, and gentle baby care products sourced directly from authorized Indonesian distributors.",
    keywords: "Indonesian baby care exporter, wholesale baby products Indonesia, FMCG export Indonesia",
  },
};

const esc = (s) =>
  String(s || "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function buildCategoryHTML(category, items, allCats) {
  const meta = CATEGORY_COPY[category] || {
    slug: slugify(category),
    headline: `Indonesian ${category} Wholesale Export`,
    desc: `Explore ${items.length} Indonesian ${category} wholesale products supplied by PT Fortune Reef Zona for APAC and European export.`,
    keywords: `Indonesian FMCG exporter, ${category} wholesale Indonesia, mixed container export`,
  };

  const canonical = `${SITE_URL}/category/${meta.slug}.html`;
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${category} — PT Fortune Reef Zona Export Range`,
    url: canonical,
    numberOfItems: items.length,
    itemListElement: items.slice(0, 50).map((p, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Product",
        name: p.name,
        sku: `FRZ-${String(p.id).padStart(3, "0")}`,
        category: p.category,
        image: `${SITE_URL}/${encodeURI(p.image).replace(/#/g, "%23")}`,
        brand: { "@type": "Organization", name: "PT Fortune Reef Zona" },
        offers: {
          "@type": "Offer",
          availability: "https://schema.org/InStock",
          priceCurrency: "USD",
          url: `${SITE_URL}/products.html?category=${encodeURIComponent(category)}`,
        },
      },
    })),
  };

  const cardsHTML = items
    .map((p) => {
      const img = "../" + encodeURI(p.image).replace(/#/g, "%23");
      const waText = encodeURIComponent(
        `Hello PT Fortune Reef Zona, I am interested in ${p.name} (No. ${p.id}). Could you share the wholesale export price?`
      );
      return `<article class="card">${
        p.isBestSeller ? '<span class="tag">Best seller</span>' : ""
      }<button class="card-open" data-id="${p.id}"><img src="${esc(
        img
      )}" alt="${esc(p.name)}" loading="lazy" width="300" height="300"><span class="card-t"><small>${esc(
        p.category
      )} &bull; No. ${p.id}</small><b>${esc(
        p.name
      )}</b></span></button><div class="card-actions"><a href="https://wa.me/6285774444805?text=${waText}" target="_blank" rel="noopener" data-loc="category_card"><i class="fab fa-whatsapp"></i><span>Ask price</span></a><button type="button" data-quote-id="${
        p.id
      }" aria-pressed="false"><i class="fas fa-plus"></i><span>Add to Quote</span></button></div></article>`;
    })
    .join("\n");

  const otherLinks = allCats
    .filter((c) => c !== category)
    .map((c) => {
      const s = (CATEGORY_COPY[c] && CATEGORY_COPY[c].slug) || slugify(c);
      return `<a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="${s}.html">${esc(
        c
      )}</a>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en" data-base="../">
  <head>
    <!-- Google Tag Manager & Google Analytics 4 -->
    <script>
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${GA4_ID}');
    </script>
    <script async src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}"></script>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(meta.headline)} | PT Fortune Reef Zona</title>
    <meta name="description" content="${esc(meta.desc)}" />
    <meta name="keywords" content="${esc(meta.keywords)}" />
    <meta name="author" content="PT Fortune Reef Zona" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:title" content="${esc(meta.headline)} | PT Fortune Reef Zona" />
    <meta property="og:description" content="${esc(meta.desc)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${SITE_URL}/image/header/2.jpg" />
    <link rel="icon" href="../image/Logo.png" type="image/png" />
    <script type="application/ld+json">${JSON.stringify(itemListSchema)}</script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;1,400&family=Zalando+Sans+Expanded:wght@400..800&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" />
    <link rel="stylesheet" href="../redesign.css" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js" defer></script>
    <script type="module" src="../redesign.js"></script>
  </head>
  <body class="on-dark">
    <div id="site-nav"></div>
    <main id="main">
      <header class="page-hero">
        <div class="container">
          <nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="../index.html">Home</a> &rsaquo; <a href="../categories.html">Categories</a> &rsaquo; <span>${esc(category)}</span></nav>
          <h1>${esc(category)} Export Range</h1>
          <p>${esc(meta.desc)} (${items.length} products available for LCL mixed container or FCL 20FT/40FT export from Tanjung Priok, Jakarta.)</p>
          <div class="btns">
            <button type="button" class="btn btn-orange" data-open-rfq="category_hero"><i class="fas fa-clipboard-list"></i>Request ${esc(category)} Quote</button>
            <a class="btn btn-light" href="../products.html?category=${encodeURIComponent(category)}"><i class="fas fa-filter"></i>Interactive Filter</a>
            <a class="btn btn-light" href="../flipbook.html"><i class="fas fa-book-open"></i>2026 Flipbook</a>
          </div>
        </div>
      </header>
      <section class="section" style="padding-top:48px">
        <div class="container">
          <div class="head" style="margin-bottom:28px">
            <div><span class="kicker">${items.length} export-ready SKUs</span><h2>${esc(meta.headline)}</h2></div>
            <p>Click any SKU for specifications or add multiple products to your Quote List for a consolidated FOB/CIF quotation.</p>
          </div>
          <div class="grid">${cardsHTML}</div>
          <div style="margin-top:48px">
            <span class="kicker">Explore other export categories</span>
            <div class="chips">${otherLinks}</div>
          </div>
        </div>
      </section>
      <section class="cta section">
        <div class="container">
          <h2>Request a ${esc(category)} export quotation.</h2>
          <p>Port of Loading: Tanjung Priok, Jakarta &bull; Incoterms: EXW, FOB, CIF, CNF &bull; Payment: T/T or L/C at sight.</p>
          <div class="btns">
            <button type="button" class="btn btn-orange" data-open-rfq="category_cta"><i class="fas fa-clipboard-list"></i>Open RFQ Form</button>
            <a class="btn btn-light" data-wa="Hello PT Fortune Reef Zona, I would like a wholesale export quotation for ${esc(category)} products."><i class="fab fa-whatsapp"></i>WhatsApp us</a>
            <a class="btn btn-light" data-mail="Export Quotation: ${esc(category)}"><i class="fas fa-envelope"></i>Send an email</a>
          </div>
        </div>
      </section>
    </main>
    <div id="site-footer"></div>
    <div class="print-only"></div>
  </body>
</html>
`;
}

function main() {
  const products = JSON.parse(fs.readFileSync(PRODUCTS_PATH, "utf8"));
  const grouped = new Map();
  for (const p of products) {
    const c = (p.category || "Others").trim();
    if (!grouped.has(c)) grouped.set(c, []);
    grouped.get(c).push(p);
  }
  const categories = [...grouped.keys()].sort();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const generatedUrls = [];
  for (const cat of categories) {
    const items = grouped.get(cat);
    const slug = (CATEGORY_COPY[cat] && CATEGORY_COPY[cat].slug) || slugify(cat);
    const outFile = path.join(OUT_DIR, `${slug}.html`);
    fs.writeFileSync(outFile, buildCategoryHTML(cat, items, categories), "utf8");
    generatedUrls.push(`${SITE_URL}/category/${slug}.html`);
    console.log(`Generated category/${slug}.html (${items.length} products)`);
  }

  // Update sitemap.xml
  const today = new Date().toISOString().slice(0, 10);
  const coreUrls = [
    { loc: `${SITE_URL}/`, changefreq: "weekly", priority: "1.0" },
    { loc: `${SITE_URL}/products.html`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/flipbook.html`, changefreq: "weekly", priority: "0.9" },
    { loc: `${SITE_URL}/categories.html`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_URL}/about.html`, changefreq: "monthly", priority: "0.8" },
    { loc: `${SITE_URL}/programs.html`, changefreq: "monthly", priority: "0.7" },
    ...generatedUrls.map((loc) => ({ loc, changefreq: "weekly", priority: "0.8" })),
  ];

  const sitemapXML =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    coreUrls
      .map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join("\n") +
    `\n</urlset>\n`;

  fs.writeFileSync(SITEMAP_PATH, sitemapXML, "utf8");
  console.log(`Updated sitemap.xml with ${coreUrls.length} URLs.`);
}

main();
