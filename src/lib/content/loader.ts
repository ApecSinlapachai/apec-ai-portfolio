import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { z } from "zod";
import {
  KnowledgeChunk,
  ProfileDoc,
  ProfileFrontmatterSchema,
  ProjectDoc,
  ProjectFrontmatterSchema,
  TilFrontmatterSchema,
} from "./schema";

const CONTENT_DIR = path.join(process.cwd(), "content");
const PROJECTS_DIR = path.join(CONTENT_DIR, "projects");
const TIL_DIR = path.join(CONTENT_DIR, "til");

let cachedChunks: KnowledgeChunk[] | null = null;

function parseFrontmatter<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  data: unknown,
  filename: string
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid frontmatter in ${filename}: ${issues}`, {
      cause: result.error,
    });
  }
  return result.data;
}

/**
 * Splits a Markdown document into sections at level 2/3 headings while
 * ignoring `#` lines inside fenced code blocks (``` or ~~~).
 */
export function splitMarkdownIntoSections(
  body: string,
  defaultSection: string
): Array<{ section: string; content: string }> {
  const lines = body.split(/\r?\n/);
  const sections: Array<{ section: string; content: string }> = [];
  let currentSection = defaultSection;
  let buffer: string[] = [];
  let activeFence: { char: string; len: number } | null = null;

  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text.length > 0) {
      sections.push({ section: currentSection, content: text });
    }
    buffer = [];
  };

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const char = marker[0];
      const len = marker.length;
      if (!activeFence) {
        activeFence = { char, len };
      } else if (
        activeFence.char === char &&
        len >= activeFence.len &&
        /^\s*(`{3,}|~{3,})\s*$/.test(line)
      ) {
        activeFence = null;
      }
      buffer.push(line);
      continue;
    }

    const headingMatch = !activeFence ? line.match(/^#{2,3}\s+(.+)$/) : null;
    if (headingMatch) {
      flush();
      currentSection = headingMatch[1].trim();
    } else {
      buffer.push(line);
    }
  }
  flush();

  return sections;
}

export function getProfile(): ProfileDoc {
  const filePath = path.join(CONTENT_DIR, "profile.md");
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = matter(raw);
  const frontmatter = parseFrontmatter(
    ProfileFrontmatterSchema,
    parsed.data,
    "content/profile.md"
  );

  return {
    ...frontmatter,
    body: parsed.content.trim(),
  };
}

export function getAllProjects(options?: { includePlanned?: boolean }): ProjectDoc[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const files = fs
    .readdirSync(PROJECTS_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_TEMPLATE"))
    .sort((a, b) => a.localeCompare(b));

  const seenSlugs = new Set<string>();
  const projects = files.map((file) => {
    const raw = fs.readFileSync(path.join(PROJECTS_DIR, file), "utf8");
    const parsed = matter(raw);
    const frontmatter = parseFrontmatter(
      ProjectFrontmatterSchema,
      parsed.data,
      `content/projects/${file}`
    );

    if (seenSlugs.has(frontmatter.slug)) {
      throw new Error(
        `Duplicate project slug "${frontmatter.slug}" found in content/projects/${file}`
      );
    }
    seenSlugs.add(frontmatter.slug);

    return {
      ...frontmatter,
      body: parsed.content.trim(),
    };
  });

  const filtered = options?.includePlanned
    ? projects
    : projects.filter((p) => p.status !== "planned");

  return filtered.sort((a, b) => a.order - b.order);
}

export function getProjectBySlug(slug: string): ProjectDoc | null {
  const projects = getAllProjects({ includePlanned: false });
  return projects.find((p) => p.slug === slug) ?? null;
}

export function getKnowledgeChunks(forceReload = false): KnowledgeChunk[] {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && cachedChunks && !forceReload) {
    return cachedChunks;
  }

  const chunks: KnowledgeChunk[] = [];

  // 1. Profile SOT
  const profile = getProfile();
  const profileHeader = [
    `${profile.name} (${profile.role}). ${profile.headline}`,
    profile.headlineTh ? `Headline (TH): ${profile.headlineTh}` : "",
    `Location: ${profile.location}`,
    profile.locationTh ? `Location (TH): ${profile.locationTh}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const profileSections = splitMarkdownIntoSections(profile.body, "Profile Overview");
  profileSections.forEach((sec, idx) => {
    chunks.push({
      id: `profile-${idx + 1}`,
      scope: "profile",
      title: `${profile.name} — ${profile.role}`,
      section: sec.section,
      sourceLabel: `Profile · ${sec.section}`,
      sourceUrl: "/",
      content: `${profileHeader}\n${sec.section}\n${sec.content}`,
    });
  });

  // 2. Projects SOT (Auto-discovers every non-template .md in content/projects/)
  const projects = getAllProjects({ includePlanned: false });
  for (const project of projects) {
    const metricsText = project.metrics
      .map((m) => {
        const enPart = `${m.label}: ${m.value}`;
        const thPart =
          m.labelTh || m.valueTh
            ? ` (${m.labelTh ?? m.label}: ${m.valueTh ?? m.value})`
            : "";
        return `${enPart}${thPart}`;
      })
      .join(" | ");
    const stackText = project.stack.join(", ");

    // Summary chunk for high-level & comparison queries
    chunks.push({
      id: `${project.slug}-summary`,
      scope: project.slug,
      title: project.title,
      section: "Overview & Verified Metrics",
      sourceLabel: `${project.title} · Overview`,
      sourceUrl: `/projects/${project.slug}`,
      content: [
        `${project.title} (${project.shortTitle}) — ${project.tagline}`,
        `Summary (EN): ${project.summary.en}`,
        `Summary (TH): ${project.summary.th}`,
        `Category: ${project.category}`,
        `Tech Stack: ${stackText}`,
        `Verified Metrics: ${metricsText}`,
        project.demoPath ? `Live Interactive Demo Route: ${project.demoPath}` : "",
        `GitHub Repository: ${project.repoUrl}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    const projectSections = splitMarkdownIntoSections(project.body, "Architecture");
    projectSections.forEach((sec, idx) => {
      chunks.push({
        id: `${project.slug}-sec-${idx + 1}`,
        scope: project.slug,
        title: project.title,
        section: sec.section,
        sourceLabel: `${project.title} · ${sec.section}`,
        sourceUrl: `/projects/${project.slug}`,
        content: `${project.title} — ${sec.section}\nStack: ${stackText}\n${sec.content}`,
      });
    });
  }

  // 3. Engineering TIL Highlights
  if (fs.existsSync(TIL_DIR)) {
    const tilFiles = fs
      .readdirSync(TIL_DIR)
      .filter((f) => f.endsWith(".md") && !f.startsWith("_TEMPLATE"))
      .sort((a, b) => a.localeCompare(b));

    for (const file of tilFiles) {
      const raw = fs.readFileSync(path.join(TIL_DIR, file), "utf8");
      const parsed = matter(raw);
      const frontmatter = parseFrontmatter(
        TilFrontmatterSchema,
        parsed.data,
        `content/til/${file}`
      );

      const sections = splitMarkdownIntoSections(parsed.content.trim(), "TIL Highlights");
      sections.forEach((sec, idx) => {
        chunks.push({
          id: `til-${file.replace(/\.md$/, "")}-${idx + 1}`,
          scope: "til",
          title: frontmatter.title,
          section: sec.section,
          sourceLabel: `TIL · ${sec.section}`,
          sourceUrl: frontmatter.repoUrl,
          content: `${frontmatter.title} — ${sec.section}\n${sec.content}`,
        });
      });
    }
  }

  cachedChunks = isProd ? chunks : null;
  return chunks;
}
