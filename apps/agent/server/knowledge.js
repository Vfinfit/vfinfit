// ============================================================
// FinFit — R&D / Company Knowledge Base Search
//
// Loads the FINFIT_RND_REPORT.md once at startup, splits it into
// heading-delimited sections, and provides a keyword search function
// the AI agent can call to answer questions about company services,
// policies, processes, pricing, and R&D activities.
//
// This replaces the need for full vector-RAG while staying self-contained.
// ============================================================

const fs = require("fs");
const path = require("path");

// Possible locations for the R&D report (repo root or alongside this file)
const REPORT_PATHS = [
  path.resolve(__dirname, "../../../FINFIT_RND_REPORT.md"),
  path.resolve(__dirname, "FINFIT_RND_REPORT.md"),
];

let sections = [];
let loaded = false;

/**
 * Parse the R&D markdown into searchable sections.
 * Each section = { heading, level, content, startLine }
 */
function loadReport() {
  if (loaded) return;

  let reportContent = null;
  for (const p of REPORT_PATHS) {
    try {
      reportContent = fs.readFileSync(p, "utf-8");
      console.log(`[knowledge] Loaded R&D report from ${p} (${reportContent.length} chars)`);
      break;
    } catch { /* try next */ }
  }

  if (!reportContent) {
    console.warn("[knowledge] FINFIT_RND_REPORT.md not found — knowledge base search will return empty.");
    loaded = true;
    return;
  }

  const lines = reportContent.split("\n");
  let currentSection = { heading: "Preamble", level: 0, content: "", startLine: 1 };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const headingMatch = line.match(/^(#{1,4})\s+(.+)/);

    if (headingMatch) {
      // Save the previous section if it has content
      if (currentSection.content.trim()) {
        sections.push({ ...currentSection, content: currentSection.content.trim() });
      }
      currentSection = {
        heading: headingMatch[2].trim(),
        level: headingMatch[1].length,
        content: "",
        startLine: i + 1,
      };
    } else {
      currentSection.content += line + "\n";
    }
  }

  // Save the last section
  if (currentSection.content.trim()) {
    sections.push({ ...currentSection, content: currentSection.content.trim() });
  }

  console.log(`[knowledge] Parsed ${sections.length} sections from R&D report.`);
  loaded = true;
}

/**
 * Search the knowledge base for sections relevant to a query.
 * Uses case-insensitive keyword matching across headings and content.
 *
 * @param {string} query — user's search terms
 * @param {number} maxResults — max sections to return (default 5)
 * @returns {Array<{ heading, snippet, relevance }>}
 */
function search(query, maxResults = 5) {
  loadReport();

  if (!sections.length) {
    return { results: [], note: "Knowledge base is empty — R&D report not loaded." };
  }

  const q = String(query || "").toLowerCase().trim();
  if (!q) {
    return {
      results: sections.slice(0, 5).map(s => ({
        heading: s.heading,
        snippet: s.content.slice(0, 300) + (s.content.length > 300 ? "…" : ""),
      })),
      note: "Showing first 5 sections. Provide a specific query for targeted results.",
    };
  }

  // Split query into individual keywords
  const keywords = q.split(/\s+/).filter(w => w.length >= 2);

  // Score each section by keyword hit count (heading matches weighted 3x)
  const scored = sections.map(s => {
    const headingLower = s.heading.toLowerCase();
    const contentLower = s.content.toLowerCase();

    let score = 0;
    for (const kw of keywords) {
      // Heading matches are worth more
      if (headingLower.includes(kw)) score += 3;
      // Count content occurrences (capped at 5 per keyword to avoid noise)
      const contentHits = (contentLower.split(kw).length - 1);
      score += Math.min(contentHits, 5);
    }

    return { section: s, score };
  });

  // Filter to sections with at least one hit, sort by score descending
  const hits = scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);

  if (hits.length === 0) {
    return {
      results: [],
      note: `No knowledge base sections matched "${query}". Try different keywords.`,
    };
  }

  return {
    results: hits.map(h => ({
      heading: h.section.heading,
      relevance: h.score,
      snippet: h.section.content.slice(0, 500) + (h.section.content.length > 500 ? "…" : ""),
    })),
    note: `Found ${hits.length} relevant section(s) in the FinFit R&D knowledge base.`,
  };
}

/**
 * Get the full content of a specific section by heading.
 * Useful when the AI needs deeper detail after an initial search.
 */
function getSection(heading) {
  loadReport();
  const q = String(heading || "").toLowerCase().trim();
  const match = sections.find(s => s.heading.toLowerCase().includes(q));
  if (!match) return { error: `No section matching "${heading}" found.` };
  return { heading: match.heading, content: match.content };
}

module.exports = { search, getSection, loadReport };
