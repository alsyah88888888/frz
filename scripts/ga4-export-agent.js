#!/usr/bin/env node
/**
 * PT Fortune Reef Zona — GA4 Export Growth & Buyer Acquisition Agent (v2)
 * Natively parses REAL multi-section GA4 CSV exports (including "Ringkasan laporan" /
 * "Reports snapshot" in Bahasa Indonesia & English, plus Demographic / Landing / Event CSVs).
 *
 * Automatically:
 *  - Separates PT Fortune Reef Zona vs other sites sharing the same GA4 property
 *  - Filters referral spam (e.g. serpcraft.online), cloud/data-center bots, & local Cibinong/Bogor testing
 *  - Scores real overseas B2B buyer signals (APAC & Europe)
 *  - Generates ready-to-use UTM links & executable weekly action plan
 *
 * Usage:
 *   node scripts/ga4-export-agent.js
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const INBOX_DIR = path.join(ROOT, "analytics-reports", "inbox");
const OUT_DIR = path.join(ROOT, "analytics-reports", "output");
const SITE_URL = "https://www.fortunereefzona.com";

const SUSPECT_DATACENTER_CITIES = new Set([
  "ashburn",
  "council bluffs",
  "boardman",
  "boydton",
  "quincy",
  "mountain view",
  "the dalles",
  "des moines",
  "san jose",
  "waukesha",
  "cheyenne",
]);

const KNOWN_SPAM_REFERRERS = [
  "serpcraft.online",
  "semalt",
  "buttons-for-website",
  "trafficbot",
  "free-share-buttons",
];

// FRZ office & immediate local testing zone (Cibinong / Citeureup / Bogor)
const INTERNAL_LOCAL_CITIES = new Set(["cibinong", "citeureup", "bogor"]);

const INDONESIA_CITIES = new Set([
  "jakarta",
  "citeureup",
  "bogor",
  "cibinong",
  "depok",
  "palembang",
  "jayapura",
  "karangpawitan",
  "makassar",
  "malang",
  "manado",
  "medan",
  "tangerang",
  "tasikmalaya",
  "yogyakarta",
  "bandung",
  "surabaya",
  "bekasi",
  "semarang",
  "denpasar",
  "batam",
  "balikpapan",
]);

const CITY_TO_REGION = {
  singapore: { country: "Singapore", region: "APAC" },
  "hong kong": { country: "Hong Kong SAR", region: "APAC" },
  bangkok: { country: "Thailand", region: "APAC" },
  "ho chi minh city": { country: "Vietnam", region: "APAC" },
  mumbai: { country: "India", region: "APAC" },
  fuzhou: { country: "China", region: "APAC" },
  xiamen: { country: "China", region: "APAC" },
  titi: { country: "Malaysia", region: "APAC" },
  "frankfurt am main": { country: "Germany", region: "EUROPE" },
  paris: { country: "France", region: "EUROPE" },
  puteaux: { country: "France (Paris La Défense)", region: "EUROPE" },
  pendlebury: { country: "United Kingdom", region: "EUROPE" },
  "los angeles": { country: "United States", region: "AMERICAS" },
  "new york": { country: "United States", region: "AMERICAS" },
  glenview: { country: "United States", region: "AMERICAS" },
  ashburn: { country: "United States", region: "BOT_DATACENTER" },
  "the dalles": { country: "United States", region: "BOT_DATACENTER" },
  "san jose": { country: "United States", region: "BOT_DATACENTER" },
  waukesha: { country: "United States", region: "BOT_DATACENTER" },
};

function parseCSVLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Splits a multi-section GA4 CSV export (like "Ringkasan laporan") into individual tables.
 */
function parseMultiSectionGA4CSV(filePath) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/);

  const sections = [];
  let currentMeta = [];
  let currentHeaders = null;
  let currentRows = [];

  const flush = () => {
    if (currentHeaders && currentHeaders.length > 0) {
      sections.push({
        file: path.basename(filePath),
        meta: currentMeta,
        headers: currentHeaders,
        rows: currentRows,
      });
    }
    currentMeta = [];
    currentHeaders = null;
    currentRows = [];
  };

  for (const rawLine of lines) {
    const ln = rawLine.trim();
    if (!ln) {
      if (currentHeaders) flush();
      continue;
    }
    if (ln.startsWith("#")) {
      if (currentHeaders) flush();
      const note = ln.replace(/^#\s*/, "").trim();
      if (note && !/^-+$/.test(note)) currentMeta.push(note);
      continue;
    }
    const cols = parseCSVLine(ln);
    if (!currentHeaders) {
      currentHeaders = cols;
    } else {
      if (cols.every((c) => c === "")) continue;
      if (/^(grand total|total keseluruhan|totals?)$/i.test(cols[0])) continue;
      const obj = {};
      currentHeaders.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      currentRows.push(obj);
    }
  }
  flush();
  return sections;
}

function num(val) {
  if (val === undefined || val === null || val === "") return 0;
  const cleaned = String(val).replace(/%/g, "").replace(/\s+/g, "").replace(/,/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function pick(row, patterns) {
  for (const key of Object.keys(row)) {
    const low = key.toLowerCase();
    for (const pat of patterns) {
      if (pat.test(low)) return row[key];
    }
  }
  return "";
}

function buildUtmUrl(pagePath, source, medium, campaign, content) {
  const cleanPath = pagePath.startsWith("/") ? pagePath : "/" + pagePath;
  const url = new URL(SITE_URL + cleanPath);
  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", campaign);
  if (content) url.searchParams.set("utm_content", content);
  return url.toString();
}

function main() {
  fs.mkdirSync(INBOX_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const allCsv = fs
    .readdirSync(INBOX_DIR)
    .filter((f) => f.toLowerCase().endsWith(".csv"))
    .sort();

  // Prefer real CSVs over sample-*.csv whenever real exports are present
  const realCsv = allCsv.filter((f) => !f.startsWith("sample-"));
  const csvFiles = realCsv.length > 0 ? realCsv : allCsv;

  if (csvFiles.length === 0) {
    console.log("No CSV files found in analytics-reports/inbox/.");
    process.exit(0);
  }

  let dateRange = { start: "", end: "" };
  let overview = { activeUsers: 0, newUsers: 0, avgEngagementSec: 0, totalEvents: 0 };
  const frzPages = [];
  const otherSitePages = [];
  const sourcesFirstUser = [];
  const sourcesSession = [];
  const cities = [];
  const events = new Map();
  let hasKeyEvents = false;
  let dailyTrend = [];

  for (const file of csvFiles) {
    const sections = parseMultiSectionGA4CSV(path.join(INBOX_DIR, file));
    for (const sec of sections) {
      for (const m of sec.meta) {
        const sm = m.match(/Tanggal mulai:\s*(\d{8})/i);
        const em = m.match(/Tanggal akhir:\s*(\d{8})/i);
        if (sm) dateRange.start = sm[1];
        if (em) dateRange.end = em[1];
      }

      const hLow = sec.headers.map((h) => h.toLowerCase());

      // 1. Overview KPI table
      if (
        hLow.some((h) => /pengguna aktif|active users/.test(h)) &&
        hLow.some((h) => /pengguna baru|new users/.test(h)) &&
        sec.rows.length === 1
      ) {
        const r = sec.rows[0];
        overview.activeUsers = num(pick(r, [/pengguna aktif/, /active users/]));
        overview.newUsers = num(pick(r, [/pengguna baru/, /new users/]));
        overview.avgEngagementSec = Math.round(num(pick(r, [/engagement/, /keterlibatan/])));
        overview.totalEvents = num(pick(r, [/jumlah peristiwa/, /event count/]));
      }

      // 2. Page title / screen table
      else if (hLow.some((h) => /judul halaman|page title|landing page|halaman tujuan/.test(h))) {
        for (const r of sec.rows) {
          const title = pick(r, [/judul halaman/, /page title/, /landing page/, /halaman tujuan/]);
          const views = num(pick(r, [/^tampilan$/, /^views$/]));
          const users = num(pick(r, [/pengguna aktif/, /active users/]));
          const ev = num(pick(r, [/jumlah peristiwa/, /event count/]));
          const bounceRaw = num(pick(r, [/rasio pantulan/, /bounce rate/]));
          const bouncePct = bounceRaw <= 1 && bounceRaw > 0 ? Math.round(bounceRaw * 100) : Math.round(bounceRaw);
          const item = { title, views, users, events: ev, bounceRatePct: bouncePct };

          if (/fortune reef zona|export|flipbook|beverages for export|wholesale/i.test(title)) {
            frzPages.push(item);
          } else {
            otherSitePages.push(item);
          }
        }
      }

      // 3. First-user source/medium
      else if (hLow.some((h) => /sumber\/media pengguna pertama|first user source/.test(h))) {
        for (const r of sec.rows) {
          const source = pick(r, [/sumber\/media/, /source/]);
          const users = num(pick(r, [/pengguna aktif/, /active users/]));
          sourcesFirstUser.push({ source, users });
        }
      }

      // 4. Session source/medium
      else if (hLow.some((h) => /sumber\/media sesi|session source/.test(h))) {
        for (const r of sec.rows) {
          const source = pick(r, [/sumber\/media/, /source/]);
          const sessions = num(pick(r, [/^sesi$/, /^sessions$/]));
          sourcesSession.push({ source, sessions });
        }
      }

      // 5. Daily new/returning trend
      else if (hLow[0] === "hari ke-n" || hLow[0] === "nth day") {
        dailyTrend = sec.rows.map((r) => ({
          day: r[sec.headers[0]],
          newUsers: num(r.new),
          returningUsers: num(r.returning),
          total: num(r.new) + num(r.returning),
        }));
      }

      // 6. Key events table
      else if (hLow.some((h) => /peristiwa utama|key events/.test(h))) {
        if (sec.rows.length > 0) hasKeyEvents = true;
      }

      // 7. City breakdown
      else if (hLow[0] === "kota" || hLow[0] === "city") {
        for (const r of sec.rows) {
          const city = pick(r, [/^kota$/, /^city$/]);
          const users = num(pick(r, [/pengguna aktif/, /active users/]));
          if (!city || city === "(not set)") continue;
          const low = city.toLowerCase();
          let classification = "OVERSEAS_BUYER_SIGNAL";
          let country = "Overseas";
          let region = "OTHER_OVERSEAS";

          if (SUSPECT_DATACENTER_CITIES.has(low)) {
            classification = "SUSPECT_BOT_DATACENTER";
            country = CITY_TO_REGION[low]?.country || "United States";
            region = "BOT_DATACENTER";
          } else if (INTERNAL_LOCAL_CITIES.has(low)) {
            classification = "INTERNAL_LOCAL_OFFICE";
            country = "Indonesia";
            region = "DOMESTIC_OFFICE";
          } else if (INDONESIA_CITIES.has(low)) {
            classification = "DOMESTIC_INDONESIA";
            country = "Indonesia";
            region = "DOMESTIC";
          } else if (CITY_TO_REGION[low]) {
            country = CITY_TO_REGION[low].country;
            region = CITY_TO_REGION[low].region;
          }

          cities.push({ city, country, region, classification, users });
        }
      }

      // 8. Event breakdown (if exported separately)
      else if (hLow.some((h) => /^event name$|^nama peristiwa$/.test(h))) {
        for (const r of sec.rows) {
          const evName = pick(r, [/^event name$/, /^nama peristiwa$/]);
          const cnt = num(pick(r, [/event count/, /jumlah peristiwa/]));
          if (evName) events.set(evName, (events.get(evName) || 0) + cnt);
        }
      }
    }
  }

  // Analyze Alerts & Insights
  const botAlerts = [];
  const technicalAlerts = [];

  for (const s of sourcesFirstUser) {
    if (KNOWN_SPAM_REFERRERS.some((spam) => s.source.toLowerCase().includes(spam))) {
      botAlerts.push(`Referral spam terdeteksi: "${s.source}" (${s.users} pengguna) — abaikan sebagai trafik bot/SEO scraper.`);
    }
  }

  const datacenterCities = cities.filter((c) => c.classification === "SUSPECT_BOT_DATACENTER");
  const datacenterUsers = datacenterCities.reduce((s, c) => s + c.users, 0);
  if (datacenterUsers > 0) {
    botAlerts.push(
      `Kota data-center/bot terdeteksi (${datacenterUsers} pengguna): ${datacenterCities
        .map((c) => `${c.city} (${c.users})`)
        .join(", ")}.`
    );
  }

  const internalCities = cities.filter((c) => c.classification === "INTERNAL_LOCAL_OFFICE");
  const internalUsers = internalCities.reduce((s, c) => s + c.users, 0);
  if (internalUsers > 0) {
    technicalAlerts.push(
      `Trafik lokal kantor/testing di Cibinong/Citeureup/Bogor (${internalUsers} pengguna) masih tercampur — aktifkan Internal Traffic Filter di GA4.`
    );
  }

  if (otherSitePages.length > 0 && frzPages.length > 0) {
    const otherViews = otherSitePages.reduce((s, p) => s + p.views, 0);
    const frzViews = frzPages.reduce((s, p) => s + p.views, 0);
    technicalAlerts.push(
      `DUA WEBSITE TERCAMPUR di 1 properti GA4 yang sama: PT Fortune Reef Zona (${frzViews} tampilan) tercampur dengan PT. Kola Borasi Indonesia (${otherViews} tampilan). Pisahkan properti/aliran atau filter Hostname = www.fortunereefzona.com saat membaca laporan.`
    );
  }

  if (!hasKeyEvents) {
    technicalAlerts.push(
      `Peristiwa Utama (Key Events) di GA4 masih KOSONG (0). Tandai event click_whatsapp, download_catalogue, add_to_quote, dan submit_rfq sebagai Key Events di GA4 → Admin → Peristiwa.`
    );
  }

  const realOverseasCities = cities
    .filter((c) => c.classification === "OVERSEAS_BUYER_SIGNAL")
    .sort((a, b) => b.users - a.users);
  const realOverseasUsers = realOverseasCities.reduce((s, c) => s + c.users, 0);
  const aiTraffic = sourcesFirstUser
    .filter((s) => /chatgpt|perplexity|claude|gemini|ai-assistant/i.test(s.source))
    .reduce((sum, s) => sum + s.users, 0);

  const frzTotalViews = frzPages.reduce((s, p) => s + p.views, 0);
  const frzTotalEvents = frzPages.reduce((s, p) => s + p.events, 0);
  const peakDay = [...dailyTrend].sort((a, b) => b.total - a.total)[0] || null;

  const campaignTag = `export_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
  const utmPack = {
    linkedinCatalogue: buildUtmUrl("/flipbook.html", "linkedin", "organic_social", campaignTag, "catalogue_post"),
    linkedinProducts: buildUtmUrl("/products.html", "linkedin", "organic_social", campaignTag, "product_spotlight"),
    linkedinBeverages: buildUtmUrl("/category/beverages.html", "linkedin", "organic_social", campaignTag, "beverages_export"),
    linkedinFood: buildUtmUrl("/category/cooking-and-food.html", "linkedin", "organic_social", campaignTag, "food_export"),
    whatsappCatalogue: buildUtmUrl("/flipbook.html", "whatsapp", "direct_outreach", campaignTag, "buyer_followup"),
    emailRfq: buildUtmUrl("/products.html", "email", "cold_outreach", campaignTag, "rfq_cta"),
  };

  const brief = {
    generatedAt: new Date().toISOString(),
    sourceFiles: csvFiles,
    dateRange,
    propertyOverview: overview,
    frzSummary: {
      totalPageViews: frzTotalViews,
      totalEvents: frzTotalEvents,
      pages: frzPages,
    },
    mixedSiteWarning: otherSitePages.length > 0,
    otherSitePages,
    realOverseasBuyerCities: realOverseasCities,
    realOverseasUsersEstimate: realOverseasUsers,
    suspectBotUsersEstimate: datacenterUsers,
    internalOfficeUsersEstimate: internalUsers,
    aiAssistantUsers: aiTraffic,
    sourcesFirstUser,
    sourcesSession,
    peakDay,
    botAlerts,
    technicalAlerts,
    events: Object.fromEntries(events),
    utmPack,
  };

  fs.writeFileSync(path.join(OUT_DIR, "latest-brief.json"), JSON.stringify(brief, null, 2) + "\n", "utf8");

  const md = [
    `# PT Fortune Reef Zona — GA4 Export Growth Report`,
    ``,
    `- **Periode Data:** ${dateRange.start || "?"} – ${dateRange.end || "?"}`,
    `- **Sumber File:** ${csvFiles.map((f) => `\`${f}\``).join(", ")}`,
    ``,
    `## 1. Status Kritis yang Ditemukan Agent`,
    ...technicalAlerts.map((t) => `- **[Kritis]** ${t}`),
    ...botAlerts.map((b) => `- **[Bot/Spam]** ${b}`),
    ``,
    `## 2. Performa Khusus Halaman PT Fortune Reef Zona`,
    `| Halaman FRZ | Tampilan | Pengguna | Peristiwa | Bounce Rate |`,
    `| :--- | ---: | ---: | ---: | ---: |`,
    ...frzPages.map((p) => `| ${p.title} | ${p.views} | ${p.users} | ${p.events} | ${p.bounceRatePct}% |`),
    ``,
    `## 3. Sinyal Calon Buyer Luar Negeri (Setelah Filter Bot & Kantor Lokal)`,
    `| Kota | Negara | Kawasan | Pengguna |`,
    `| :--- | :--- | :--- | ---: |`,
    ...realOverseasCities.map((c) => `| ${c.city} | ${c.country} | ${c.region} | **${c.users}** |`),
    ``,
    `- **Total estimasi sinyal buyer luar negeri non-bot:** **${realOverseasUsers} pengguna**`,
    `- **Pengguna dari AI Search (ChatGPT):** **${aiTraffic} pengguna**`,
    ``,
    `## 4. Paket Link Ber-UTM Siap Pakai`,
    `- **LinkedIn Flipbook:** ${utmPack.linkedinCatalogue}`,
    `- **LinkedIn Beverages (halaman SEO baru yang sudah mulai dikunjungi):** ${utmPack.linkedinBeverages}`,
    `- **LinkedIn Cooking & Food:** ${utmPack.linkedinFood}`,
    `- **WhatsApp Follow-Up Buyer:** ${utmPack.whatsappCatalogue}`,
    `- **Cold Email RFQ:** ${utmPack.emailRfq}`,
    ``,
  ].join("\n");

  fs.writeFileSync(path.join(OUT_DIR, "latest-action-plan.md"), md, "utf8");
  console.log(`Parsed ${csvFiles.length} file(s) | FRZ views: ${frzTotalViews} | Real overseas buyer cities: ${realOverseasCities.length} (${realOverseasUsers} users) | Bot/DC filtered: ${datacenterUsers} | Internal Cibinong/Bogor: ${internalUsers}`);
}

main();
