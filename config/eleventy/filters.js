const slugify = require("slugify");
const { calendarDate, normalizeTag, tagLabel } = require("./helpers");

function registerFilters(eleventyConfig, { DateTime, pluginRss }) {
  function formatCalendarDate(date, inputPath, format) {
    const value = calendarDate(date, inputPath);
    return value ? DateTime.fromISO(value, { zone: "utc" }).toLocaleString(format) : "";
  }

  eleventyConfig.addFilter("isoCalendarDate", calendarDate);

  eleventyConfig.addFilter("postDate", (date, inputPath) =>
    formatCalendarDate(date, inputPath, DateTime.DATE_FULL)
  );

  eleventyConfig.addFilter("shortDate", (date, inputPath) =>
    formatCalendarDate(date, inputPath, DateTime.DATE_MED)
  );

  eleventyConfig.addLiquidFilter("dateToRfc3339", pluginRss.dateToRfc3339);

  eleventyConfig.addFilter("slug", (str) => {
    if (!str) {
      return;
    }

    return slugify(str, {
      lower: true,
      strict: true,
      remove: /["]/g,
    });
  });

  eleventyConfig.addFilter("tagSlug", normalizeTag);
  eleventyConfig.addFilter("tagLabel", tagLabel);

  eleventyConfig.addFilter("displayTags", (tags) => {
    const hiddenTags = new Set(["all", "posts", "post", "archives", "lists", "blog", "photos", "now"]);
    const list = Array.isArray(tags) ? tags : typeof tags === "string" ? [tags] : [];
    const seen = new Set();

    return list.reduce((acc, tag) => {
      if (!tag) {
        return acc;
      }
      const cleanTag = String(tag).trim();
      const key = normalizeTag(cleanTag);
      if (!cleanTag || hiddenTags.has(key) || seen.has(key)) {
        return acc;
      }
      seen.add(key);
      acc.push(key);
      return acc;
    }, []);
  });

  eleventyConfig.addFilter("head", (array, number) => {
    return array.slice(-number);
  });

  eleventyConfig.addFilter("firstImage", (content) => {
    if (!content) return null;
    const match = content.match(/<img[^>]+src="([^"]+)"/i);
    return match ? match[1] : null;
  });

  eleventyConfig.addFilter("firstImageAlt", (content) => {
    if (!content) return "";
    const match = content.match(/<img[^>]+alt="([^"]*)"/i);
    return match ? match[1] : "";
  });

  eleventyConfig.addFilter("firstParagraph", (content) => {
    if (!content) return "";
    const match = content.match(/<p>([\s\S]*?)<\/p>/);
    if (!match) return "";
    return match[1].replace(/<[^>]+>/g, "").trim();
  });
}

module.exports = {
  registerFilters,
};
