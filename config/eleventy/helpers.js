const fs = require("fs");

function calendarDate(date, inputPath) {
  // Preserve the calendar date written in front matter, including timestamps with offsets.
  if (inputPath) {
    try {
      const content = fs.readFileSync(inputPath, "utf8");
      const frontMatter = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
      const match = frontMatter && frontMatter[1].match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})(?:[Tt\s"']|$)/m);
      if (match) return match[1];
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  if (date instanceof Date && !Number.isNaN(date.valueOf())) return date.toISOString().slice(0, 10);
  if (typeof date === "string") {
    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  return null;
}

function escapeHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const tagAliases = {
  sanfrancisco: "san-francisco", littleindia: "little-india", srilanka: "sri-lanka",
  usa: "united-states", america: "united-states", uae: "united-arab-emirates",
  calcutta: "kolkata", bombay: "mumbai", burma: "myanmar",
  ceylon: "sri-lanka", bicycle: "cycling", bikes: "cycling", outside: "outdoors",
  whale: "whales", buskers: "busking", tutorial: "tutorials", lgbtq: "queer",
  life: "life-and-love", love: "life-and-love", lifeandlove: "life-and-love",
  "queer-life": "queer", queerness: "queer", immigrant: "immigration",
  visa: "immigration", visas: "immigration", paperwork: "immigration",
  gravesdisease: "graves-disease", culturekitchen: "culture-kitchen",
  death: "grief", dying: "grief", funerals: "grief", grandparents: "family",
  grandpa: "family", grandma: "family", ahgong: "family", ahma: "family",
  illness: "health", languages: "language", chineseness: "chinese-identity",
  mentalhealth: "mental-health", "sex-ed": "sex-education", sexeducation: "sex-education",
  videogames: "video-games", rickshaw: "rickshaw-challenge", socialmedia: "social-media",
  bookreviews: "book-reviews", bookreview: "book-reviews",
  covid19: "pandemic", coronavirus: "pandemic", covid: "pandemic",
  tech: "technology", startup: "startups",
  writingelsewhere: "writing", publishedelsewhere: "writing",
  poem: "poetry", sanfranciscobay: "san-francisco",
  film: "film-photography",
};

function normalizeTag(tag) {
  const slug = String(tag || "").toLowerCase().trim().replace(/\s+/g, "-");
  return tagAliases[slug] || slug;
}

function tagLabel(tag) {
  const labels = { bestof: "Selected writing", adhd: "ADHD", "ai-governance": "AI governance", "ai-safety": "AI safety", "graves-disease": "Graves’ disease", "united-states": "United States", "united-arab-emirates": "United Arab Emirates", "san-francisco": "San Francisco", "new-york": "New York", "sri-lanka": "Sri Lanka", lgbtq: "LGBTQ", gyanada: "Gyanada", wobe: "Wobe", teochew: "Teochew", myanmar: "Myanmar", nikoi: "Nikoi", kolkata: "Kolkata", mumbai: "Mumbai", teochew: "Teochew", india: "India", indonesia: "Indonesia", singapore: "Singapore", cambodia: "Cambodia", california: "California", myanmar: "Myanmar", hdb: "HDB", vpn: "VPN", icloud: "iCloud", photoprism: "PhotoPrism", python: "Python", kodak: "Kodak", fuji: "Fuji", leica: "Leica", nikon: "Nikon", olympus: "Olympus", ricoh: "Ricoh", minolta: "Minolta",  "35mm": "35mm" };
  Object.assign(labels, {
    aapi: "AAPI", blackandwhite: "Black and white", bikecamping: "Bike camping",
    littleindia: "Little India", "little-india": "Little India", "northeast-india": "Northeast India",
    bayarea: "Bay Area", northerncalifornia: "Northern California", northbay: "North Bay",
    chinacamp: "China Camp", cityhall: "City Hall", civiccenter: "Civic Center",
    climatechange: "Climate change", crissyfields: "Crissy Field", eastjava: "East Java",
    dimsum: "Dim sum", fidi: "FiDi", fortmason: "Fort Mason", halfframe: "Half frame",
    goldengatebridge: "Golden Gate Bridge", iphone: "iPhone", kodakgold: "Kodak Gold",
    kodakh35: "Kodak H35", kodakp3200: "Kodak P3200", littlesaigon: "Little Saigon",
    littlemyanmar: "Little Myanmar", mediumformat: "Medium format", motionpicturefilm: "Motion picture film",
    nobhill: "Nob Hill", pacificocean: "Pacific Ocean", peninsulaplaza: "Peninsula Plaza",
    polkst: "Polk Street", publictransit: "Public transit", sanrafael: "San Rafael",
    sfsymphony: "SF Symphony", slidefilm: "Slide film", stpatricksday: "St Patrick’s Day",
    tanglinhalt: "Tanglin Halt", wetmarket: "Wet market", wordpress: "WordPress",
    angkorwat: "Angkor Wat", arabstreet: "Arab Street", campmather: "Camp Mather",
    fujiacros100: "Fuji Acros 100", fujisuperia400: "Fuji Superia 400", bulkloading: "Bulk loading",
    phonecam: "Phone camera", nikonf3hp: "Nikon F3 HP", xa2: "XA2", xtol: "Xtol"
  });
  if (labels[tag]) return labels[tag];
  const text = tag.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getItemTags(item) {
  const rawTags = item && item.data ? item.data.tags : [];
  return Array.isArray(rawTags) ? rawTags : rawTags ? [rawTags] : [];
}

function buildAliasEntries(collectionApi) {
  const aliases = [];
  const items = collectionApi.getAll();
  for (const item of items) {
    const itemAliases = Array.isArray(item.data.aliases) ? item.data.aliases : [];
    for (const alias of itemAliases) {
      aliases.push({ item, alias });
    }
  }
  return aliases;
}

function buildNormalizedTagMap(collectionApi, ignoredTags) {
  const tagMap = new Map();
  const ignored = new Set(Array.from(ignoredTags || []).map((tag) => normalizeTag(tag)));

  for (const item of collectionApi.getAll()) {
    const tags = getItemTags(item);
    if (!tags.length) {
      continue;
    }

    const seenForItem = new Set();
    for (const tag of tags) {
      const normalized = normalizeTag(tag);
      if (!normalized || ignored.has(normalized) || seenForItem.has(normalized)) {
        continue;
      }
      seenForItem.add(normalized);
      if (!tagMap.has(normalized)) {
        tagMap.set(normalized, []);
      }
      tagMap.get(normalized).push(item);
    }
  }

  for (const posts of tagMap.values()) {
    posts.sort((a, b) => b.date - a.date);
  }

  return tagMap;
}

module.exports = {
  escapeHtml,
  calendarDate,
  normalizeTag,
  tagAliases,
  tagLabel,
  getItemTags,
  buildAliasEntries,
  buildNormalizedTagMap,
};
