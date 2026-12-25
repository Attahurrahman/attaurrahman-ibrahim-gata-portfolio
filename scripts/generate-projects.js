const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const REGISTRY_PATH = path.join(ROOT, "data", "projects.json");
const PROJECTS_PAGE_PATH = path.join(ROOT, "projects.html");
const TEMPLATE_PATH = path.join(ROOT, "templates", "project-detail.html");

const START_MARKER = "<!-- GENERATED PROJECTS: START -->";
const END_MARKER = "<!-- GENERATED PROJECTS: END -->";

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function loadProjects() {
  const rawData = fs.readFileSync(REGISTRY_PATH, "utf8");
  const data = JSON.parse(rawData);

  if (!Array.isArray(data.projects)) {
    throw new Error('The registry must contain a "projects" array.');
  }

  const slugs = new Set();

  for (const project of data.projects) {
    if (!project.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug)) {
      throw new Error(`Invalid project slug: ${project.slug}`);
    }

    if (slugs.has(project.slug)) {
      throw new Error(`Duplicate project slug: ${project.slug}`);
    }

    slugs.add(project.slug);

    for (const field of ["title", "description", "category", "status"]) {
      if (typeof project[field] !== "string" || !project[field].trim()) {
        throw new Error(
          `Project "${project.slug}" has an invalid "${field}" field.`,
        );
      }
    }

    if (!Array.isArray(project.technologies)) {
      throw new Error(
        `Project "${project.slug}" must have a technologies array.`,
      );
    }

    if (
      !project.technologies.every(
        (technology) => typeof technology === "string" && technology.trim(),
      )
    ) {
      throw new Error(
        `Project "${project.slug}" contains an invalid technology.`,
      );
    }

    for (const field of ["liveUrl", "githubUrl"]) {
      if (project[field]) {
        const url = new URL(project[field]);

        if (url.protocol !== "https:" && url.protocol !== "http:") {
          throw new Error(
            `Project "${project.slug}" has an unsupported ${field}.`,
          );
        }
      }
    }

    if (
      project.visibility !== undefined &&
      !["published", "draft"].includes(project.visibility)
    ) {
      throw new Error(
        `Project "${project.slug}" has an invalid visibility value.`,
      );
    }

    if (project.caseStudy) {
      const expectedPath = `projects/${project.slug}.html`;

      if (project.caseStudy !== expectedPath) {
        throw new Error(
          `Project "${project.slug}" must use "${expectedPath}" as its caseStudy path.`,
        );
      }

      if (!fs.existsSync(path.join(ROOT, project.caseStudy))) {
        throw new Error(`Case-study page not found: ${project.caseStudy}`);
      }
    }
  }

  return data.projects;
}

function createProjectCard(project) {
  const technologies = project.technologies
    .slice(0, 5)
    .map((technology) => `<span>${escapeHTML(technology)}</span>`)
    .join("\n                  ");

  const destination = project.caseStudy || `projects/${project.slug}.html`;

  const liveLink = project.liveUrl
    ? `
                <a
                  href="${escapeHTML(project.liveUrl)}"
                  class="btn btn-outline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live Project ↗
                </a>`
    : "";

  const githubLink = project.githubUrl
    ? `
                <a
                  href="${escapeHTML(project.githubUrl)}"
                  class="btn btn-outline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub Repository ↗
                </a>`
    : "";
  return `
          <article class="project-card">
            <div class="project-visual">
              <span class="project-visual-label mono">${escapeHTML(project.visualLabel || project.category)}</span>
              <span class="project-number mono">${escapeHTML(project.visualMark || "PROJECT")}</span>
            </div>

            <div class="project-info">
              <div class="project-meta">
                <span>${escapeHTML(project.category)}</span>
                <span class="project-status">${escapeHTML(project.status)}</span>
              </div>

              <h3>${escapeHTML(project.title)}</h3>

              <p>${escapeHTML(project.description)}</p>

              <div class="project-tags">
                ${technologies}
              </div>

              <div class="project-actions">
                <a href="${escapeHTML(destination)}" class="btn btn-primary">
                  View Project ↗
                </a>
                ${liveLink}
                ${githubLink}
              </div>
            </div>
          </article>`;
}

function createTechnologyList(technologies) {
  return technologies
    .map(
      (technology) => `
            <div>
              <strong>${escapeHTML(technology)}</strong>
              <span>Used in the development of this project.</span>
            </div>`,
    )
    .join("\n");
}

function generateProjectDetailPage(project) {
  if (project.caseStudy) {
    console.log(`Preserved existing case study: ${project.caseStudy}`);
    return;
  }

  const outputPath = path.join(ROOT, "projects", `${project.slug}.html`);

  // Never overwrite a page that already exists.
  if (fs.existsSync(outputPath)) {
    console.log(`Preserved existing page: projects/${project.slug}.html`);
    return;
  }

  const template = fs.readFileSync(TEMPLATE_PATH, "utf8");

  const liveLink = project.liveUrl
    ? `
            <a
              href="${escapeHTML(project.liveUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-primary case-study-live-link"
            >
              Visit Live Project ↗
            </a>`
    : "";
  const githubLink = project.githubUrl
    ? `
            <a
              href="${escapeHTML(project.githubUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-outline"
            >
              View GitHub Repository ↗
            </a>`
    : "";
  const contribution =
    project.contribution ||
    `My role in this project: ${project.role || "Developer"}.`;

  const replacements = {
    DESCRIPTION: escapeHTML(project.description),
    TITLE: escapeHTML(project.title),
    CATEGORY: escapeHTML(project.category),
    SUMMARY: escapeHTML(project.summary || project.description),
    ROLE: escapeHTML(project.role || "Developer"),
    STATUS: escapeHTML(project.status),
    TECHNOLOGY_COUNT: String(project.technologies.length),
    LIVE_LINK: liveLink,
    GITHUB_LINK: githubLink,
    TECHNOLOGY_LIST: createTechnologyList(project.technologies),
    CONTRIBUTION: escapeHTML(contribution),
  };

  let page = template;

  for (const [placeholder, value] of Object.entries(replacements)) {
    page = page.replaceAll(`{{${placeholder}}}`, value);
  }

  if (/{{[A-Z_]+}}/.test(page)) {
    throw new Error(
      `Unreplaced template placeholder in project "${project.slug}".`,
    );
  }

  fs.writeFileSync(outputPath, page, "utf8");

  console.log(`Generated project page: projects/${project.slug}.html`);
}

function generateProjectDetailPages(projects) {
  const publishedProjects = projects.filter(
    (project) => project.visibility === "published",
  );

  for (const project of publishedProjects) {
    generateProjectDetailPage(project);
  }
}

function generateProjectsPage(projects) {
  const page = fs.readFileSync(PROJECTS_PAGE_PATH, "utf8");

  const start = page.indexOf(START_MARKER);
  const end = page.indexOf(END_MARKER);

  if (start === -1 || end === -1 || end < start) {
    throw new Error(
      "Generated project markers were not found or are incorrectly ordered.",
    );
  }

  const visibleProjects = projects.filter(
    (project) => project.visibility === "published" && !project.featured,
  );

  const cards = visibleProjects.length
    ? visibleProjects.map(createProjectCard).join("\n")
    : `
          <div class="projects-placeholder card">
            <span class="mono">MORE PROJECTS IN DEVELOPMENT</span>
            <h3>Building, experimenting and learning.</h3>
            <p>
              New projects will appear here as they become ready for presentation.
            </p>
          </div>`;

  const updatedPage =
    page.slice(0, start) +
    START_MARKER +
    "\n" +
    cards +
    "\n          " +
    END_MARKER +
    page.slice(end + END_MARKER.length);

  fs.writeFileSync(PROJECTS_PAGE_PATH, updatedPage, "utf8");

  console.log("Projects page generated successfully.");
  console.log(`${visibleProjects.length} additional project(s) published.`);
}

function main() {
  try {
    const projects = loadProjects();

    generateProjectDetailPages(projects);
    generateProjectsPage(projects);

    console.log("Project publishing completed.");
  } catch (error) {
    console.error("Project publishing failed:");
    console.error(error.message);
    process.exitCode = 1;
  }
}

main();
