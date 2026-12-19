"use strict";

/* CRC Production — Manuals & Resources
   The library is driven by data/resources.json, which administrators edit
   through the Decap CMS dashboard at /admin/. No code changes are needed
   to add, edit or remove resources. */

const TAXONOMY = [
  {
    division: "Resources for Everyone",
    slug: "everyone",
    productions: [
      {
        name: "Production Department",
        description: "Guides and resources for the whole Production Department, whichever team you serve on — start here.",
        departments: ["All Departments"]
      }
    ]
  },
  {
    division: "Live Division",
    slug: "live",
    productions: [
      {
        name: "Event Production",
        description: "Audio, visuals and lighting for the room — services and live events at every campus.",
        departments: ["Audio Department", "Visual Department", "Lighting Department"]
      },
      {
        name: "Broadcast Production",
        description: "Audio, visuals and lighting for the broadcast — livestreams and recorded services.",
        departments: ["Broadcast Audio Department", "Broadcast Visuals Department", "Broadcast Lighting Department"]
      }
    ]
  },
  {
    division: "Content Division",
    slug: "content",
    productions: [
      {
        name: "Creative Production",
        description: "Photography, videography, editing, social media and graphic design for everything CRC publishes.",
        departments: [
          "Photography Department",
          "Videography Department",
          "Editing Department",
          "Social Media Department",
          "Graphic Design Department"
        ]
      },
      {
        name: "Film Production",
        description: "Every department behind a CRC film — from production office and directing to post-production.",
        departments: [
          "Production Department",
          "Directing Department",
          "Camera Department",
          "Lighting Department",
          "Grip Department",
          "Audio Department",
          "Art Department",
          "Costume Department",
          "Hair & Makeup Department",
          "Props Department",
          "Locations Department",
          "Post-Production Department"
        ]
      }
    ]
  }
];

const RESOURCE_TYPES = [
  "Manual",
  "Technical Guide",
  "Checklist",
  "Reference Chart",
  "Training Document",
  "Template",
  "Other"
];

const state = {
  resources: [],
  query: "",
  division: "",
  production: "",
  department: "",
  type: ""
};

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* Only allow files uploaded to this site, or ordinary https links.
   Anything else (javascript:, data:, etc.) is refused. */
function safeUrl(resource) {
  const raw = (resource.file || resource.external_url || "").trim();
  if (!raw) return "";
  if (raw.startsWith("/uploads/") || raw.startsWith("uploads/")) {
    return raw.startsWith("/") ? raw : "/" + raw;
  }
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch (e) { /* fall through */ }
  return "";
}

function fileExtension(url) {
  const clean = url.split(/[?#]/)[0];
  const match = clean.match(/\.([a-z0-9]+)$/i);
  return match ? match[1].toLowerCase() : "";
}

function keywordsText(resource) {
  if (Array.isArray(resource.keywords)) return resource.keywords.join(" ");
  return resource.keywords || "";
}

function matchesQuery(resource, query) {
  if (!query) return true;
  const haystack = [
    resource.title,
    resource.description,
    keywordsText(resource),
    resource.division,
    resource.production,
    resource.department,
    resource.type
  ].join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean)
    .every((word) => haystack.includes(word));
}

function filteredResources() {
  return state.resources.filter((r) =>
    (!state.division || r.division === state.division) &&
    (!state.production || r.production === state.production) &&
    (!state.department || r.department === state.department) &&
    (!state.type || r.type === state.type) &&
    matchesQuery(r, state.query)
  );
}

function countFor(division, production, department) {
  return state.resources.filter((r) =>
    r.division === division && r.production === production && r.department === department
  ).length;
}

function renderDivisions() {
  for (const div of TAXONOMY) {
    if (div.slug === "everyone") continue;
    const container = $(div.slug + "-productions");
    container.innerHTML = div.productions.map((prod) => `
      <article class="production-card">
        <h3>${escapeHtml(prod.name)}</h3>
        <p class="prod-desc">${escapeHtml(prod.description)}</p>
        <label class="dept-picker">
          <span>Choose a department</span>
          <select class="dept-select" data-slug="${escapeHtml(div.slug)}" data-division="${escapeHtml(div.division)}" data-production="${escapeHtml(prod.name)}" aria-label="Choose a department in ${escapeHtml(prod.name)}">
            <option value="">Select department…</option>
            ${prod.departments.map((dept) => {
              const count = countFor(div.division, prod.name, dept);
              const label = count === 0 ? "coming soon" : count === 1 ? "1 resource" : count + " resources";
              return `<option value="${escapeHtml(dept)}">${escapeHtml(dept)} — ${label}</option>`;
            }).join("")}
          </select>
        </label>
      </article>`).join("");
  }
  document.querySelectorAll(".dept-select").forEach((select) => {
    select.addEventListener("change", () => {
      if (!select.value) return;
      showDepartmentPanel(select.dataset.slug, select.dataset.division,
        select.dataset.production, select.value);
    });
  });
}

function fillSelect(select, values, keepValue) {
  const current = keepValue ? select.value : "";
  const first = select.querySelector("option");
  select.innerHTML = "";
  select.appendChild(first);
  for (const value of values) {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = value;
    select.appendChild(opt);
  }
  if (values.includes(current)) select.value = current;
}

function productionsFor(division) {
  return TAXONOMY
    .filter((d) => !division || d.division === division)
    .flatMap((d) => d.productions.map((p) => p.name));
}

function departmentsFor(division, production) {
  const names = [];
  for (const div of TAXONOMY) {
    if (division && div.division !== division) continue;
    for (const prod of div.productions) {
      if (production && prod.name !== production) continue;
      for (const dept of prod.departments) {
        if (!names.includes(dept)) names.push(dept);
      }
    }
  }
  return names;
}

function syncFilterControls() {
  $("filter-division").value = state.division;
  fillSelect($("filter-production"), productionsFor(state.division), false);
  $("filter-production").value = state.production;
  fillSelect($("filter-department"), departmentsFor(state.division, state.production), false);
  $("filter-department").value = state.department;
  $("filter-type").value = state.type;
}

function resourceCard(resource, index) {
  const url = safeUrl(resource);
  const ext = fileExtension(url);
  const divisionClass = resource.division === "Content Division" ? "content" : resource.division === "Resources for Everyone" ? "everyone" : "live";
  let action;
  if (!url) {
    action = `<span class="resource-path">File coming soon</span>`;
  } else if (ext === "html" || ext === "htm") {
    action = `<button type="button" class="open-btn" data-open="${index}">Open resource</button>`;
  } else if (ext === "pdf") {
    action = `<a class="open-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener">Open PDF</a>`;
  } else if (resource.external_url && !resource.file) {
    action = `<a class="open-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener">Open resource</a>`;
  } else {
    action = `<a class="open-btn" href="${escapeHtml(url)}" download>Download ${ext ? ext.toUpperCase() : "file"}</a>`;
  }
  return `
    <article class="resource-card ${divisionClass}">
      <div class="resource-meta">
        <span class="chip type">${escapeHtml(resource.type || "Resource")}</span>
        <span class="chip">${escapeHtml(resource.department || "")}</span>
      </div>
      <h3>${escapeHtml(resource.title || "Untitled resource")}</h3>
      <p>${escapeHtml(resource.description || "")}</p>
      <span class="resource-path">${escapeHtml(resource.division || "")} · ${escapeHtml(resource.production || "")}</span>
      ${action}
    </article>`;
}

function wireOpenButtons(container) {
  container.querySelectorAll("[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => openHtmlResource(state.resources[Number(btn.dataset.open)]));
  });
}

/* Selecting a department focuses the page on that department only:
   every other section hides until the selection is cleared. */
function showDepartmentPanel(slug, division, production, department) {
  const results = state.resources.filter((r) =>
    r.division === division && r.production === production && r.department === department);
  $("focus-breadcrumb").textContent = division + " · " + production;
  $("focus-heading").textContent = department;
  $("focus-count").textContent = results.length === 1 ? "1 resource" : results.length + " resources";
  const body = $("focus-body");
  body.innerHTML = results.length
    ? `<div class="resource-grid">${results.map((r) => resourceCard(r, state.resources.indexOf(r))).join("")}</div>`
    : `<div class="empty-state"><h3>Nothing here yet</h3><p>No resources have been published for ${escapeHtml(department)} yet. Check back soon, or clear the selection to browse everything.</p></div>`;
  wireOpenButtons(body);
  document.querySelectorAll(".hero, #everyone, #live-division, #content-division, #library")
    .forEach((el) => { el.hidden = true; });
  $("focus-view").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clearDepartmentFocus() {
  $("focus-view").hidden = true;
  document.querySelectorAll(".hero, #everyone, #live-division, #content-division, #library")
    .forEach((el) => { el.hidden = false; });
  document.querySelectorAll(".dept-select").forEach((s) => { s.value = ""; });
}

/* Resources for Everyone shows its two resources directly, in order:
   How to Use This Resource Centre first, then the Department Guide. */
function renderEveryone() {
  const grid = $("everyone-resources");
  if (!grid) return;
  const order = ["How to Use This Resource Centre", "CRC Production — Complete Department Guide"];
  const results = state.resources
    .filter((r) => r.division === "Resources for Everyone")
    .sort((a, b) => {
      const ai = order.indexOf(a.title), bi = order.indexOf(b.title);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  grid.innerHTML = results.map((r) => resourceCard(r, state.resources.indexOf(r))).join("");
  wireOpenButtons(grid);
}

function renderLibrary() {
  const results = filteredResources();
  const grid = $("resource-grid");
  grid.innerHTML = results.map((r) => resourceCard(r, state.resources.indexOf(r))).join("");
  wireOpenButtons(grid);

  const total = state.resources.length;
  $("hero-stats").textContent = total === 0
    ? "The library is being built — first resources coming soon."
    : total === 1 ? "1 resource in the library" : total + " resources in the library";

  const filtering = state.query || state.division || state.production || state.department || state.type;
  $("library-summary").textContent = !filtering
    ? "Browse everything, or use search and filters to find exactly what you need."
    : results.length === 1 ? "1 resource matches." : results.length + " resources match.";

  const empty = $("empty-state");
  empty.hidden = results.length > 0;
  if (results.length === 0) {
    if (total === 0) {
      $("empty-title").textContent = "No resources published yet";
      $("empty-text").textContent = "The department structure is ready. Resources will appear here as administrators publish them.";
    } else if (state.department && !state.query) {
      $("empty-title").textContent = "Nothing here yet";
      $("empty-text").textContent = "No resources have been published for " + state.department +
        " (" + state.production + ") yet. Check back soon, or clear the filters to browse everything.";
    } else {
      $("empty-title").textContent = "No resources found";
      $("empty-text").textContent = "Try a different search, or clear the filters to browse the whole library.";
    }
  }
}

/* HTML resources are fetched and shown inside a sandboxed frame, so an
   uploaded HTML file can never run scripts in this site's origin or
   touch the admin dashboard. */
async function openHtmlResource(resource) {
  const url = safeUrl(resource);
  if (!url) return;
  const viewer = $("viewer");
  const frame = $("viewer-frame");
  const status = $("viewer-status");
  $("viewer-title").textContent = resource.title || "Resource";
  $("viewer-meta").textContent = [resource.division, resource.production, resource.department]
    .filter(Boolean).join(" · ");
  const download = $("viewer-download");
  download.href = url;
  frame.removeAttribute("srcdoc");
  status.textContent = "Loading…";
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const html = await response.text();
    frame.srcdoc = html;
    status.textContent = "";
  } catch (e) {
    status.textContent = "This resource could not be loaded. You can still download it using the button above.";
  }
}

function closeViewer() {
  $("viewer").hidden = true;
  $("viewer-frame").removeAttribute("srcdoc");
  document.body.style.overflow = "";
}

function clearFilters() {
  state.query = "";
  state.division = "";
  state.production = "";
  state.department = "";
  state.type = "";
  $("search-input").value = "";
  syncFilterControls();
  renderLibrary();
}

async function loadLibrary() {
  fillSelect($("filter-division"), TAXONOMY.map((d) => d.division), false);
  fillSelect($("filter-type"), RESOURCE_TYPES, false);
  syncFilterControls();
  renderDivisions();
  try {
    const response = await fetch("data/resources.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    const list = Array.isArray(data) ? data : (data.resources || []);
    state.resources = list
      .filter((r) => r && r.published !== false)
      .sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
  } catch (e) {
    $("load-error").hidden = false;
    state.resources = [];
  }
  renderDivisions();
  renderEveryone();
  renderLibrary();
}

$("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.query = $("search-input").value.trim();
  renderLibrary();
  $("library").scrollIntoView({ behavior: "smooth" });
});
$("search-input").addEventListener("input", (event) => {
  state.query = event.target.value.trim();
  renderLibrary();
});
$("filter-division").addEventListener("change", (event) => {
  state.division = event.target.value;
  state.production = "";
  state.department = "";
  syncFilterControls();
  renderLibrary();
});
$("filter-production").addEventListener("change", (event) => {
  state.production = event.target.value;
  state.department = "";
  syncFilterControls();
  renderLibrary();
});
$("filter-department").addEventListener("change", (event) => {
  state.department = event.target.value;
  renderLibrary();
});
$("filter-type").addEventListener("change", (event) => {
  state.type = event.target.value;
  renderLibrary();
});
$("filter-clear").addEventListener("click", clearFilters);
$("brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  clearFilters();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("viewer-close").addEventListener("click", closeViewer);
$("focus-clear").addEventListener("click", clearDepartmentFocus);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("viewer").hidden) closeViewer();
});

loadLibrary();
