const { getItemTags, tagAliases, tagLabel } = require("./helpers");

// Related phrases help readers find a subject even when those words are not tag names.
const relatedTerms = {
  immigration: ["green card", "permanent resident", "permanent residency", "visa", "visas", "H1B", "H1B1", "H-1B", "H-1B1", "O-1", "EB-1A", "EB-2 NIW", "USCIS", "work permit", "naturalization", "citizenship", "immigrant"],
  "san-francisco": ["SF", "San Francisco Bay Area"],
  "united-states": ["US", "USA", "America", "United States of America"],
  "sri-lanka": ["Ceylon"], kolkata: ["Calcutta"], mumbai: ["Bombay"], myanmar: ["Burma"],
  queer: ["LGBTQ", "LGBT", "gay", "lesbian", "bisexual", "transgender", "pride"],
  "life-and-love": ["relationships", "romance", "dating", "personal essays"],
  grief: ["death", "bereavement", "mourning", "loss", "funerals"],
  family: ["parents", "grandparents", "grandmother", "grandfather", "relatives"],
  pets: ["dogs", "dog", "cats", "cat", "animals"],
  health: ["illness", "disease", "chronic illness"],
  "mental-health": ["mental illness", "depression", "anxiety", "therapy"],
  "graves-disease": ["Graves disease", "hyperthyroidism", "thyroid"],
  "artificial-intelligence": ["AI", "machine learning"],
  "ai-safety": ["artificial intelligence safety", "AI evaluation", "red teaming"],
  "ai-governance": ["artificial intelligence governance", "AI policy"],
  technology: ["tech", "software", "computers", "programming"],
  startups: ["startup", "founder", "entrepreneurship", "business"],
  cycling: ["bike", "bikes", "bicycle", "bicycling"],
  "film-photography": ["analog photography", "analogue photography", "35mm", "film camera"],
  photography: ["photos", "pictures", "camera"], films: ["movies", "cinema"],
  "book-reviews": ["books", "reading", "book review"],
  food: ["cooking", "restaurants", "meals", "recipes"],
  music: ["songs", "musicians", "instruments"],
  travel: ["traveling", "travelling", "trips", "journeys"],
};

// Keep specific places discoverable through their country as well as their own names.
const indianPlaces = new Set([
  "bengal", "coorg", "delhi", "kolkata", "mumbai", "nagaland",
  "northeast-india", "rajasthan", "thiruvannamalai", "yercaud",
]);

// Singapore has its own collection; other places are discoverable as travel.
const travelPlaces = new Set([
  "alameda", "alcatraz", "angkorwat", "bali", "bangkok", "bangladesh", "bayarea", "beirut", "bengal", "borneo", "california", "cambodia", "central-coast", "china", "chinacamp", "coorg", "delhi", "dubai", "eastjava", "europe", "farallones", "fidi", "finland", "fortmason", "goldengatebridge", "helsinki", "hungary", "india", "indonesia", "java", "kathmandu", "kolkata", "laos", "lebanon", "littlesaigon", "maesalong", "malaysia", "melaka", "middle-east", "mission", "monterey", "mumbai", "myanmar", "nagaland", "nepal", "new-york", "nikoi", "nobhill", "northbay", "northeast-india", "northerncalifornia", "philippines", "pokhara", "polkst", "presidio", "rajasthan", "san-francisco", "sanrafael", "sanaa", "spain", "sri-lanka", "surabaya", "sweden", "syria", "taipei", "taiwan", "taroko", "tenderloin", "thailand", "thiruvannamalai", "tretes", "turkey", "united-arab-emirates", "united-states", "yangon", "yemen", "yercaud", "yosemite"
]);

function tagSearchText(tag, items) {
  const aliases = Object.entries(tagAliases).filter(([, target]) => target === tag).map(([alias]) => alias);
  const descriptions = items.flatMap(item => [item.data.title, item.data.description])
    .filter(value => typeof value === "string" && value.trim());
  return [tagLabel(tag), tag, ...aliases, ...(relatedTerms[tag] || []), ...(indianPlaces.has(tag) ? ["India", "Indian"] : []), ...(travelPlaces.has(tag) ? ["travel", "travelling", "traveling"] : []), ...descriptions].join(" | ");
}

function tagData(tag, items) {
  return { tag, label: tagLabel(tag), count: items.length, search: tagSearchText(tag, items) };
}

function registerCollections(
  eleventyConfig,
  { buildAliasEntries, buildNormalizedTagMap, TAG_PAGE_SIZE, collectionsModule }
) {
  eleventyConfig.addCollection("aliases", function (collectionApi) {
    return buildAliasEntries(collectionApi).map(({ item, alias }) => ({
      url: alias,
      redirect: item.url,
    }));
  });

  eleventyConfig.addCollection("redirects", function (collectionApi) {
    return buildAliasEntries(collectionApi).map(({ item, alias }) => ({
      from: alias,
      to: item.url,
      title: item.data.title,
    }));
  });

  eleventyConfig.addCollection("tagList", function (collectionApi) {
    const tagMap = buildNormalizedTagMap(collectionApi, new Set(["all", "posts", "post", "blog", "photos", "now", "archives", "lists"]));
    return Array.from(tagMap.keys()).sort();
  });

  eleventyConfig.addCollection("tagsByCount", function (collectionApi) {
    const tagMap = buildNormalizedTagMap(collectionApi, new Set(["all", "posts", "post", "blog", "photos", "now", "archives", "lists"]));
    return Array.from(tagMap.entries())
      .map(([tag, posts]) => tagData(tag, posts))
      .sort((a, b) => b.count - a.count);
  });

  eleventyConfig.addCollection("tagGroups", function (collectionApi) {
    const tagMap = buildNormalizedTagMap(collectionApi, new Set(["all", "posts", "post", "blog", "photos", "now", "archives", "lists"]));
    const groups = [
      { title: "Places", tags: "alameda alcatraz bali bangkok bangladesh beirut bengal borneo california cambodia china coorg delhi dubai finland helsinki hungary india indonesia kolkata lebanon little-india malaysia monterey mumbai myanmar nagaland nepal new-york northeast-india philippines san-francisco singapore sri-lanka sweden syria thailand united-arab-emirates united-states yangon yemen yercaud".split(" ") },
      { title: "Life and identity", tags: "abortion abuse adhd autism bisexual breakups childhood chinese-identity disability family feminism grief health identity immigration lesbian life-and-love marriage mental-health pets polyamory queer race racism religion sobriety teochew xenophobia".split(" ") },
      { title: "Interests and work", tags: "artificial-intelligence book-reviews books creativity cycling films food games history language music outdoors politics startups technology travel video-games wobe work writing".split(" ") },
      { title: "Photography", tags: "35mm blackandwhite cameras digital film-photography fuji kodak leica minolta nikon olympus photography ricoh slidefilm".split(" ") },
    ];
    return groups.map(group => ({ title: group.title, tags: group.tags.filter(tag => tagMap.has(tag)).map(tag => tagData(tag, tagMap.get(tag))) }));
  });

  eleventyConfig.addCollection("tagRedirects", function (collectionApi) {
    const tagMap = buildNormalizedTagMap(collectionApi, new Set(["all", "posts", "post", "blog", "photos", "now", "archives", "lists"]));
    return [
      ...Object.entries(tagAliases).filter(([from, to]) => from !== to && tagMap.has(to))
        .flatMap(([from, to]) => {
          const total = tagMap.get(to).length;
          const pages = total < 10 ? 1 : Math.ceil(total / TAG_PAGE_SIZE);
          return Array.from({ length: pages }, (_, index) => ({
            from: index ? `${from}/${index + 1}` : from,
            url: `/tags/${to}/${index ? `${index + 1}/` : ""}`,
            label: tagLabel(to),
          }));
        }),
      ...[
        { from: "blog", url: "/writing/", label: "Writing" },
        { from: "photos", url: "/photos/", label: "Photos" },
        { from: "now", url: "/now/", label: "Now" },
      ].flatMap(redirect => {
        const count = collectionApi.getAll().filter(item => getItemTags(item).some(tag => String(tag).toLowerCase() === redirect.from)).length;
        const pages = Math.max(1, Math.ceil(count / TAG_PAGE_SIZE));
        return Array.from({ length: pages }, (_, index) => ({
          ...redirect, from: index ? `${redirect.from}/${index + 1}` : redirect.from,
        }));
      }),
    ];
  });

  eleventyConfig.addCollection("tagPages", function (collectionApi) {
    const tagMap = buildNormalizedTagMap(collectionApi, new Set(["all", "posts", "post", "blog", "photos", "now", "archives", "lists"]));
    const pages = [];

    Array.from(tagMap.keys())
      .sort()
      .forEach((tag) => {
        const posts = tagMap.get(tag) || [];

        if (!posts.length) {
          return;
        }

        const pageSize = posts.length < 10 ? posts.length : TAG_PAGE_SIZE;
        const totalPages = Math.ceil(posts.length / pageSize);
        for (let pageNumber = 0; pageNumber < totalPages; pageNumber++) {
          const start = pageNumber * pageSize;
          pages.push({
            tag,
            posts: posts.slice(start, start + pageSize),
            totalPosts: posts.length,
            pageNumber,
            totalPages,
          });
        }
      });

    return pages;
  });

  eleventyConfig.addCollection("photosSorted", function (collectionApi) {
    return collectionApi.getAllSorted().filter((item) =>
      item.inputPath.includes("/photos/") && !item.inputPath.includes("index")
    );
  });

  eleventyConfig.addCollection("foodSorted", function (collectionApi) {
    return collectionApi.getAllSorted().filter((item) =>
      item.inputPath.includes("/food/") && !item.inputPath.includes("index")
    );
  });

  eleventyConfig.addCollection("feedposts", function (collectionApi) {
    const posts = collectionApi.getAllSorted().filter((item) => {
      const inputPath = item.inputPath;
      return inputPath.endsWith(".md") && (
        inputPath.includes("/posts/") ||
        inputPath.includes("/photos/") ||
        inputPath.includes("/food/") ||
        inputPath.includes("/bikes/") ||
        inputPath.includes("/now/")
      );
    });

    return posts.sort((a, b) => b.date - a.date);
  });

  Object.keys(collectionsModule).forEach((collectionName) => {
    eleventyConfig.addCollection(collectionName, collectionsModule[collectionName]);
  });
}

module.exports = {
  registerCollections,
};
