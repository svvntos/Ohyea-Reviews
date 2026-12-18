// Exposes read-only WebMCP tools to in-browser AI agents.
// https://webmachinelearning.github.io/webmcp/
import { INITIAL_BLOG_DATA } from "./data/blogData.js";

function currentData() {
  try {
    const saved = localStorage.getItem("kool_aid_blog_data_v2");
    if (saved) return { ...INITIAL_BLOG_DATA, ...JSON.parse(saved) };
  } catch {
    // Private mode or bad JSON: fall back to the built-in data.
  }
  return INITIAL_BLOG_DATA;
}

const text = (value) => ({
  content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
});

const summarize = (r) => ({
  id: r.id,
  title: r.title,
  item: r.gameTitle,
  category: r.category,
  date: r.date,
  rating: r.rating,
  summary: r.summary,
});

const TOOLS = [
  {
    name: "search_reviews",
    description:
      "Search the site's game, movie and TV show reviews by keyword and/or category. Returns matching reviews with rating and summary.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to look for in the title, item name or summary. Empty returns all." },
        category: { type: "string", enum: ["game", "movie", "show"], description: "Only reviews of this kind." },
      },
    },
    annotations: { readOnlyHint: true },
    async execute({ query = "", category } = {}) {
      const q = query.trim().toLowerCase();
      const hits = (currentData().reviews || []).filter(
        (r) =>
          (!category || r.category === category) &&
          (!q || [r.title, r.gameTitle, r.summary].join(" ").toLowerCase().includes(q)),
      );
      return text(hits.map(summarize));
    },
  },
  {
    name: "get_review",
    description: "Get the full text of one review by its id (from search_reviews).",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Review id, e.g. r2." } },
      required: ["id"],
    },
    annotations: { readOnlyHint: true },
    async execute({ id } = {}) {
      const r = (currentData().reviews || []).find((x) => x.id === id);
      return r ? text({ ...summarize(r), paragraphs: r.paragraphs }) : text({ error: `No review with id ${id}` });
    },
  },
  {
    name: "get_now_playing",
    description: "Get the game currently being played and the show currently being watched, with notes and ratings.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    async execute() {
      const d = currentData();
      const pick = (x) => x && { title: x.title, platform: x.platform, progress: x.hours, rating: x.rating, note: x.note };
      return text({ playing: pick(d.currentlyPlaying), watching: pick(d.currentlyWatching) });
    },
  },
  {
    name: "list_upcoming_releases",
    description: "List upcoming games, shows and movies the site is tracking.",
    inputSchema: {
      type: "object",
      properties: { category: { type: "string", enum: ["game", "movie", "show"], description: "Only this kind." } },
    },
    annotations: { readOnlyHint: true },
    async execute({ category } = {}) {
      const d = currentData();
      const all = [...(d.upcomingGames || []), ...(d.upcomingShows || []), ...(d.upcomingMovies || [])];
      return text(
        all
          .filter((u) => !category || u.category === category)
          .map(({ title, category: c, releaseYear, genres, synopsis }) => ({ title, category: c, releaseYear, genres, synopsis })),
      );
    },
  },
];

export function registerWebMcpTools() {
  const mc = typeof navigator !== "undefined" ? navigator.modelContext : undefined;
  if (!mc) return;
  try {
    if (typeof mc.registerTool === "function") {
      for (const tool of TOOLS) mc.registerTool(tool);
    } else if (typeof mc.provideContext === "function") {
      mc.provideContext({ tools: TOOLS });
    }
  } catch (err) {
    console.warn("WebMCP tool registration failed:", err);
  }
}
