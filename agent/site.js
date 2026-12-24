// Build-time generator for everything AI agents read without running JavaScript:
// prerendered homepage text, JSON-LD, Markdown twins, llms.txt, sitemap and robots.txt.
// All content comes from src/data/blogData.js so it stays in step with the app.
import { INITIAL_BLOG_DATA as data } from "../src/data/blogData.js";

export const SITE = {
  name: "Kool-Aid (Ohyea Reviews)",
  url: "https://ohyea-reviews.blog",
  description:
    "Kool-Aid (Ohyea Reviews) is a retro pixel-art journal of video game, movie and TV show reviews, plus what is being played and watched right now and upcoming releases.",
  sameAs: ["https://github.com/svvntos"],
  contactUrl: "https://github.com/svvntos",
  contentSignal: "search=yes, ai-input=no, ai-train=no",
};

const PAGES = [
  { path: "/", title: "Home" },
  { path: "/about/", title: "About" },
  { path: "/contact/", title: "Contact" },
  { path: "/terms/", title: "Terms of use" },
];

const CATEGORY = { game: "Game", show: "TV show", movie: "Movie" };
const SCHEMA_TYPE = { game: "VideoGame", show: "TVSeries", movie: "Movie" };

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function isoDate(text) {
  const d = new Date(text);
  if (Number.isNaN(d.getTime())) return undefined;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const upcoming = () => [
  ...data.upcomingGames,
  ...data.upcomingShows,
  ...data.upcomingMovies,
];

const nowItems = () =>
  [
    ["Currently playing", data.currentlyPlaying],
    ["Currently watching", data.currentlyWatching],
  ].filter(([, item]) => item?.title);

// ---------- JSON-LD ----------

export function jsonLd() {
  const org = `${SITE.url}/#organization`;
  const site = `${SITE.url}/#website`;
  const graph = [
    {
      "@type": "Organization",
      "@id": org,
      name: SITE.name,
      alternateName: ["Kool-Aid", "Ohyea Reviews"],
      url: `${SITE.url}/`,
      logo: `${SITE.url}/favicon.svg`,
      description: SITE.description,
      sameAs: SITE.sameAs,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        url: `${SITE.url}/contact/`,
        availableLanguage: "en",
      },
    },
    {
      "@type": "WebSite",
      "@id": site,
      name: SITE.name,
      url: `${SITE.url}/`,
      description: SITE.description,
      inLanguage: "en",
      publisher: { "@id": org },
    },
    {
      "@type": "Blog",
      "@id": `${SITE.url}/#blog`,
      name: SITE.name,
      url: `${SITE.url}/`,
      isPartOf: { "@id": site },
      publisher: { "@id": org },
      blogPost: data.reviews.map((r) => ({ "@id": `${SITE.url}/#${r.id}` })),
    },
    ...data.reviews.map((r) => {
      const [value, best] = String(r.rating).split("/");
      return {
        "@type": ["BlogPosting", "Review"],
        "@id": `${SITE.url}/#${r.id}`,
        headline: r.title,
        name: r.title,
        description: r.summary,
        datePublished: isoDate(r.date),
        image: r.imageUrl,
        url: `${SITE.url}/#${r.id}`,
        author: { "@id": org },
        publisher: { "@id": org },
        reviewRating: {
          "@type": "Rating",
          ratingValue: value,
          bestRating: best || "5",
          worstRating: "0",
        },
        itemReviewed: {
          "@type": SCHEMA_TYPE[r.category] || "CreativeWork",
          name: r.gameTitle,
          image: r.imageUrl,
        },
      };
    }),
  ];
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  // Keep "</script>" from ever closing the tag early.
  return `<script type="application/ld+json">${json.replace(/</g, "\\u003c")}</script>`;
}

// ---------- Homepage, prerendered into #root (React replaces it on mount) ----------

const nav = () =>
  `<nav aria-label="Site"><a href="/">Home</a> · <a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/terms/">Terms</a></nav>`;

export function homeHtml() {
  const now = nowItems()
    .map(
      ([label, item]) =>
        `<article><h3>${esc(label)}: ${esc(item.title)}</h3><p>${esc(item.platform)} · ${esc(item.hours)} · Rating ${esc(item.rating)}</p><p>${esc(item.note)}</p></article>`,
    )
    .join("");
  const reviews = data.reviews
    .map(
      (r) =>
        `<article id="${esc(r.id)}"><h3>${esc(r.title)}</h3><p>${esc(CATEGORY[r.category] || r.category)} · <time datetime="${isoDate(r.date) || ""}">${esc(r.date)}</time> · Rating ${esc(r.rating)}</p><p><strong>${esc(r.summary)}</strong></p>${r.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}</article>`,
    )
    .join("");
  const up = upcoming()
    .map(
      (u) =>
        `<li><strong>${esc(u.title)}</strong> (${esc(CATEGORY[u.category] || u.category)}, ${esc(u.releaseYear)}): ${esc(u.synopsis)}</li>`,
    )
    .join("");
  return `<header><h1>${esc(SITE.name)}: game, movie and TV reviews</h1><p>${esc(SITE.description)}</p>${nav()}</header><main><section><h2>Now playing and watching</h2>${now}</section><section><h2>Reviews</h2>${reviews}</section><section><h2>Upcoming releases</h2><ul>${up}</ul></section></main><footer>${nav()}</footer>`;
}

// ---------- Static trust pages ----------

const STATIC = {
  "/about/": {
    title: "About",
    description: `About ${SITE.name}: who writes it and what it covers.`,
    body: [
      `${SITE.name} is a personal, retro pixel-styled journal for tracking what is being played, watched and reviewed: video games, movies and TV shows in one place.`,
      "Each review is a personal opinion with a score out of 5. The homepage also shows what is being played and watched right now, a backlog, and a tracker of upcoming releases.",
      "Kool-Aid is the site's mascot and brand; Ohyea Reviews is the name behind the ohyea-reviews.blog domain.",
    ],
  },
  "/contact/": {
    title: "Contact",
    description: `How to get in touch with ${SITE.name}.`,
    body: [
      `The best way to reach ${SITE.name} is through GitHub: [github.com/svvntos](${SITE.contactUrl}).`,
    ],
  },
  "/terms/": {
    title: "Terms of use",
    description: `Terms for reading and reusing content from ${SITE.name}.`,
    body: [
      "Reviews on this site are personal opinions, written for entertainment and information. Scores and impressions are subjective.",
      "Game, movie and TV titles, cover art and trademarks belong to their respective owners and are shown for identification and commentary.",
      `The review text is the property of ${SITE.name}. You may link to and briefly quote it with attribution. Automated use is governed by the site's robots.txt Content-Signal: ${SITE.contentSignal}. That means search indexing is welcome, but the content may not be used as input to AI answers or to train AI models.`,
      "These terms may change; the current version is always at this address.",
    ],
  },
};

const mdLink = (s) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

export function staticPage(path) {
  const p = STATIC[path];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(p.title)} | ${esc(SITE.name)}</title>
<meta name="description" content="${esc(p.description)}" />
<link rel="canonical" href="${SITE.url}${path}" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="alternate" type="text/markdown" href="${path}index.md" />
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;background:#09090b;color:#fcf6e5}a{color:#ef4444}nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 .25rem}</style>
</head>
<body>
<header>${nav()}</header>
<main>
<h1>${esc(p.title)}</h1>
${p.body.map((t) => `<p>${mdLink(esc(t))}</p>`).join("\n")}
</main>
</body>
</html>
`;
}

// ---------- Markdown, llms.txt, sitemap, robots ----------

export const staticPaths = Object.keys(STATIC);

export function staticMarkdown(path) {
  const p = STATIC[path];
  return `# ${p.title}\n\n${p.body.join("\n\n")}\n\n[Home](${SITE.url}/) · [About](${SITE.url}/about/) · [Contact](${SITE.url}/contact/) · [Terms](${SITE.url}/terms/)\n`;
}

export function homeMarkdown() {
  const lines = [`# ${SITE.name}: game, movie and TV reviews`, "", SITE.description, ""];
  lines.push("## Now playing and watching", "");
  for (const [label, item] of nowItems()) {
    lines.push(`### ${label}: ${item.title}`, "", `${item.platform} · ${item.hours} · Rating ${item.rating}`, "", item.note, "");
  }
  lines.push("## Reviews", "");
  for (const r of data.reviews) {
    lines.push(
      `### ${r.title}`,
      "",
      `${CATEGORY[r.category] || r.category} · ${r.date} · Rating ${r.rating}`,
      "",
      `**${r.summary}**`,
      "",
      ...r.paragraphs.flatMap((p) => [p, ""]),
    );
  }
  lines.push("## Upcoming releases", "");
  for (const u of upcoming()) {
    lines.push(`- **${u.title}** (${CATEGORY[u.category] || u.category}, ${u.releaseYear}): ${u.synopsis}`);
  }
  lines.push("", `[About](${SITE.url}/about/) · [Contact](${SITE.url}/contact/) · [Terms](${SITE.url}/terms/)`, "");
  return lines.join("\n");
}

export function llmsTxt() {
  return [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    `Content use: ${SITE.contentSignal} (see robots.txt and the terms page).`,
    "",
    "## Pages",
    "",
    `- [Home](${SITE.url}/): latest reviews, now playing and watching, upcoming releases ([Markdown](${SITE.url}/index.md))`,
    `- [About](${SITE.url}/about/): what the site is and who runs it`,
    `- [Contact](${SITE.url}/contact/): how to get in touch`,
    `- [Terms of use](${SITE.url}/terms/): how the content may be reused`,
    "",
    "## Reviews",
    "",
    ...data.reviews.map((r) => `- [${r.title}](${SITE.url}/#${r.id}): ${r.summary} (${r.rating})`),
    "",
  ].join("\n");
}

export function sitemapXml(lastmod) {
  const urls = PAGES.map(
    (p) => `  <url><loc>${SITE.url}${p.path}</loc><lastmod>${lastmod}</lastmod></url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt() {
  return `# ${SITE.name}
User-agent: *
Content-Signal: ${SITE.contentSignal}
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`;
}
