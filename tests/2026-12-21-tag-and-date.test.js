const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { calendarDate, buildNormalizedTagMap, normalizeTag } = require("../config/eleventy/helpers");
const { registerCollections } = require("../config/eleventy/collections");
const { registerFilters } = require("../config/eleventy/filters");
const { DateTime } = require("luxon");
const { registerShortcodes } = require("../config/eleventy/shortcodes");

function collectionsFor(items, pageSize = 20) {
  const registrations = {};
  registerCollections({ addCollection: (name, fn) => { registrations[name] = fn; } }, {
    buildAliasEntries: () => [], buildNormalizedTagMap, TAG_PAGE_SIZE: pageSize, collectionsModule: {},
  });
  const api = { getAll: () => items, getAllSorted: () => items };
  return { registrations, api };
}

function item(title, tags, index = 1) {
  return { inputPath: `./src/posts/example-${index}.md`, data: { title, tags }, date: new Date(`2023-01-${String(index).padStart(2, "0")}T00:00:00Z`) };
}

test("calendar dates use the written day for date-only and offset timestamps", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "popagandhi-dates-"));
  try {
    const dateOnly = path.join(dir, "date-only.md");
    const withOffset = path.join(dir, "with-offset.md");
    fs.writeFileSync(dateOnly, "---\ndate: 2026-03-16\n---\n");
    fs.writeFileSync(withOffset, "---\ndate: 2020-06-12T19:09:25-07:00\n---\n");
    assert.equal(calendarDate(new Date("2026-03-16T00:00:00Z"), dateOnly), "2026-03-16");
    assert.equal(calendarDate(new Date("2020-06-13T02:09:25Z"), withOffset), "2020-06-12");
    assert.equal(calendarDate(new Date("2026-03-16T00:00:00Z")), "2026-03-16");
    const filters = {};
    registerFilters({ addFilter: (name, fn) => { filters[name] = fn; }, addLiquidFilter: () => {} }, { DateTime, pluginRss: {} });
    assert.equal(filters.postDate(new Date("2026-03-16T00:00:00Z"), dateOnly), "March 16, 2026");
    assert.equal(filters.shortDate(new Date("2020-06-13T02:09:25Z"), withOffset), "Jun 12, 2020");
    assert.equal(filters.isoCalendarDate(new Date("2020-06-13T02:09:25Z"), withOffset), "2020-06-12");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("tag collections combine aliases without duplicating an item", () => {
  assert.equal(normalizeTag("San Francisco"), "san-francisco");
  const map = buildNormalizedTagMap({ getAll: () => [item("SF", ["sanfrancisco", "san-francisco"])] }, new Set());
  assert.equal(map.get("san-francisco").length, 1);
});

test("small tags fit all stories on one page, larger tags paginate", () => {
  const items = Array.from({ length: 10 }, (_, i) => item(`Story ${i}`, i < 9 ? ["small", "large"] : ["large"], i + 1));
  const { registrations, api } = collectionsFor(items, 5);
  const pages = registrations.tagPages(api);
  const small = pages.filter(p => p.tag === "small");
  const large = pages.filter(p => p.tag === "large");
  assert.equal(small.length, 1);
  assert.equal(small[0].posts.length, 9);
  assert.equal(large.length, 2);
  assert.equal(large[0].posts.length, 5);
});

test("search includes related phrases and country and travel terms", () => {
  const { registrations, api } = collectionsFor([item("Visa journey", ["immigration"]), item("Sudder Street", ["kolkata"], 2)]);
  const tags = registrations.tagsByCount(api);
  const immigration = tags.find(t => t.tag === "immigration").search.toLowerCase();
  for (const word of ["green card", "h1b", "visa", "uscis"]) assert.ok(immigration.includes(word));
  const kolkata = tags.find(t => t.tag === "kolkata").search.toLowerCase();
  for (const word of ["india", "travel", "calcutta"]) assert.ok(kolkata.includes(word));
});

test("legacy tag names redirect to their canonical collections", () => {
  const { registrations, api } = collectionsFor([item("SF", ["sanfrancisco"])]);
  assert.deepEqual(registrations.tagRedirects(api).find(r => r.from === "sanfrancisco"), {
    from: "sanfrancisco", url: "/tags/san-francisco/", label: "San Francisco",
  });
  const many = collectionsFor(Array.from({ length: 21 }, (_, i) => item(`SF ${i}`, ["sanfrancisco"], i + 1)), 20);
  assert.deepEqual(many.registrations.tagRedirects(many.api).find(r => r.from === "sanfrancisco/2"), {
    from: "sanfrancisco/2", url: "/tags/san-francisco/2/", label: "San Francisco",
  });
});


test("YouTube thumbnails stay remote without requiring a build-time fetch", () => {
  const shortcodes = {};
  registerShortcodes({ addShortcode: (name, fn) => { shortcodes[name] = fn; }, addAsyncShortcode: () => {} }, { escapeHtml: value => value });
  const html = shortcodes.youtube("test-video", "Video");
  assert.match(html, /https:\/\/i\.ytimg\.com\/vi\/test-video\/hqdefault\.jpg/);
  assert.match(html, /eleventy:ignore/);
});
