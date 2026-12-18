import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import * as site from "./agent/site.js";

// Prerenders readable content and agent files into the static build,
// because the site is served as static files and agents do not run JavaScript.
function agentReady() {
  return {
    name: "agent-ready",
    transformIndexHtml(html) {
      return html
        .replace("<!--agent:jsonld-->", site.jsonLd())
        .replace("<!--agent:content-->", site.homeHtml());
    },
    generateBundle() {
      const lastmod = new Date().toISOString().slice(0, 10);
      const files = {
        "robots.txt": site.robotsTxt(),
        "sitemap.xml": site.sitemapXml(lastmod),
        "llms.txt": site.llmsTxt(),
        "index.md": site.homeMarkdown(),
      };
      for (const p of site.staticPaths) {
        files[`${p.slice(1)}index.html`] = site.staticPage(p);
        files[`${p.slice(1)}index.md`] = site.staticMarkdown(p);
      }
      for (const [fileName, source] of Object.entries(files)) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), agentReady()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify; file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== "true",
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === "true" ? null : {},
    },
  };
});
