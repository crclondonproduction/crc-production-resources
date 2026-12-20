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
    description: "Everything that happens in the room and on the broadcast — services, events and livestreams.",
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
    description: "Everything we create and publish — photography, videography, editing, social media, graphic design and film.",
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

/* Event Production departments are split by campus. Resources that
   apply everywhere sit under Central (All Campuses) — including every
   Event Production resource published before campuses existed, which
   has no campus field and is treated as Central. */
const CENTRAL_CAMPUS = "Central (All Campuses)";
const CAMPUSES = [
  CENTRAL_CAMPUS,
  "ELAM",
  "Sevenoaks",
  "Southfields",
  "Sawbridgeworth",
  "East Barnet",
  "Reading",
  "Ashford"
];
function campusOf(resource) {
  if (resource.production !== "Event Production") return "";
  return CAMPUSES.includes(resource.campus) ? resource.campus : CENTRAL_CAMPUS;
}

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
  campus: "",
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
    campusOf(resource),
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
    (!state.campus || campusOf(r) === state.campus) &&
    (!state.type || r.type === state.type) &&
    matchesQuery(r, state.query)
  );
}

function countFor(division, production, department) {
  return state.resources.filter((r) =>
    r.division === division && r.production === production && r.department === department
  ).length;
}

/* Layered navigation: Division -> Production -> Department -> resources.
   Each layer shows only its choices, with descriptions and a Select
   button; breadcrumbs step back up. */
function countWhere(division, production, department, campus) {
  return state.resources.filter((r) =>
    (!division || r.division === division) &&
    (!production || r.production === production) &&
    (!department || r.department === department) &&
    (!campus || campusOf(r) === campus)).length;
}
function countLabel(n) {
  return n === 0 ? "Coming soon" : n === 1 ? "1 resource" : n + " resources";
}
function choiceCard(accentClass, title, description, count, dataAttrs) {
  return `
    <article class="production-card ${accentClass}">
      <h3>${escapeHtml(title)}</h3>
      <p class="prod-desc">${escapeHtml(description)}</p>
      <div class="choice-foot">
        <span class="dept-count${count === 0 ? " zero" : ""}">${countLabel(count)}</span>
        <button type="button" class="open-btn choice-select" ${dataAttrs}>Select</button>
      </div>
    </article>`;
}
function showHome() {
  $("drill-view").hidden = true;
  document.querySelectorAll(".hero, #home-view, #library").forEach((el) => { el.hidden = false; });
}
function showDrill(breadcrumbHtml, heading, description, bodyHtml) {
  $("drill-breadcrumb").innerHTML = breadcrumbHtml;
  $("drill-heading").textContent = heading;
  $("drill-description").textContent = description;
  $("drill-body").innerHTML = bodyHtml;
  document.querySelectorAll(".hero, #home-view, #library").forEach((el) => { el.hidden = true; });
  $("drill-view").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function crumb(label, action) {
  return `<button type="button" class="crumb" data-crumb="${action}">${escapeHtml(label)}</button>`;
}
function wireCrumbs(handlers) {
  document.querySelectorAll("[data-crumb]").forEach((btn) => {
    btn.addEventListener("click", () => handlers[btn.dataset.crumb] && handlers[btn.dataset.crumb]());
  });
}

function renderDivisions() {
  const container = $("division-cards");
  if (!container) return;
  container.innerHTML = TAXONOMY.filter((d) => d.slug !== "everyone").map((div) =>
    choiceCard(div.slug === "live" ? "accent-live" : "accent-content",
      div.division, div.description || "", countWhere(div.division),
      `data-division="${escapeHtml(div.division)}"`)
  ).join("");
  container.querySelectorAll(".choice-select").forEach((btn) => {
    btn.addEventListener("click", () => openDivision(btn.dataset.division));
  });
}

function openDivision(divisionName) {
  const div = TAXONOMY.find((d) => d.division === divisionName);
  if (!div) return;
  const body = `<div class="production-grid">${div.productions.map((prod) =>
    choiceCard(div.slug === "live" ? "accent-live" : "accent-content",
      prod.name, prod.description, countWhere(div.division, prod.name),
      `data-production="${escapeHtml(prod.name)}"`)
  ).join("")}</div>`;
  showDrill(
    crumb("Home", "home") + '<span class="crumb-sep">›</span><span class="crumb-current">' + escapeHtml(div.division) + "</span>",
    div.division, div.description || "", body);
  wireCrumbs({ home: showHome });
  document.querySelectorAll("#drill-body .choice-select").forEach((btn) => {
    btn.addEventListener("click", () => openProduction(div.division, btn.dataset.production));
  });
}

function openProduction(divisionName, productionName) {
  const div = TAXONOMY.find((d) => d.division === divisionName);
  const prod = div && div.productions.find((p) => p.name === productionName);
  if (!prod) return;
  const body = `<div class="production-grid">${prod.departments.map((dept) =>
    choiceCard(div.slug === "live" ? "accent-live" : "accent-content",
      dept, "Manuals, checklists and guides for the " + dept + ".",
      countWhere(div.division, prod.name, dept),
      `data-department="${escapeHtml(dept)}"`)
  ).join("")}</div>`;
  showDrill(
    crumb("Home", "home") + '<span class="crumb-sep">›</span>' + crumb(div.division, "division") +
      '<span class="crumb-sep">›</span><span class="crumb-current">' + escapeHtml(prod.name) + "</span>",
    prod.name, prod.description, body);
  wireCrumbs({ home: showHome, division: () => openDivision(div.division) });
  document.querySelectorAll("#drill-body .choice-select").forEach((btn) => {
    btn.addEventListener("click", () => openDepartment(div.division, prod.name, btn.dataset.department));
  });
}

function openDepartment(divisionName, productionName, departmentName) {
  if (productionName === "Event Production") {
    const body = `<div class="production-grid">${CAMPUSES.map((campus) =>
      choiceCard("accent-live", campus,
        campus === CENTRAL_CAMPUS
          ? "Resources that apply at every campus — the standard way we do things across CRC."
          : "Manuals, checklists and guides specific to the " + campus + " campus " + departmentName + ".",
        countWhere(divisionName, productionName, departmentName, campus),
        `data-campus="${escapeHtml(campus)}"`)
    ).join("")}</div>`;
    showDrill(
      crumb("Home", "home") + '<span class="crumb-sep">›</span>' + crumb(divisionName, "division") +
        '<span class="crumb-sep">›</span>' + crumb(productionName, "production") +
        '<span class="crumb-sep">›</span><span class="crumb-current">' + escapeHtml(departmentName) + "</span>",
      departmentName,
      "Choose your campus — or Central (All Campuses) for resources that apply everywhere.",
      body);
    wireCrumbs({
      home: showHome,
      division: () => openDivision(divisionName),
      production: () => openProduction(divisionName, productionName)
    });
    document.querySelectorAll("#drill-body .choice-select").forEach((btn) => {
      btn.addEventListener("click", () => openCampus(divisionName, productionName, departmentName, btn.dataset.campus));
    });
    return;
  }
  showDepartmentResources(divisionName, productionName, departmentName, "");
}

function openCampus(divisionName, productionName, departmentName, campus) {
  showDepartmentResources(divisionName, productionName, departmentName, campus);
}

function showDepartmentResources(divisionName, productionName, departmentName, campus) {
  const results = state.resources.filter((r) =>
    r.division === divisionName && r.production === productionName && r.department === departmentName &&
    (!campus || campusOf(r) === campus));
  const heading = campus ? departmentName + " — " + campus : departmentName;
  const body = results.length
    ? `<div class="resource-grid">${results.map((r) => resourceCard(r, state.resources.indexOf(r))).join("")}</div>`
    : `<div class="empty-state"><h3>Nothing here yet</h3><p>No resources have been published for ${escapeHtml(heading)} yet. Check back soon.</p></div>`;
  let crumbs = crumb("Home", "home") + '<span class="crumb-sep">›</span>' + crumb(divisionName, "division") +
    '<span class="crumb-sep">›</span>' + crumb(productionName, "production") + '<span class="crumb-sep">›</span>';
  crumbs += campus
    ? crumb(departmentName, "department") + '<span class="crumb-sep">›</span><span class="crumb-current">' + escapeHtml(campus) + "</span>"
    : '<span class="crumb-current">' + escapeHtml(departmentName) + "</span>";
  showDrill(crumbs, heading,
    "Manuals, checklists and guides for the " + heading + " — " + countLabel(results.length).toLowerCase() + ".",
    body);
  wireCrumbs({
    home: showHome,
    division: () => openDivision(divisionName),
    production: () => openProduction(divisionName, productionName),
    department: () => openDepartment(divisionName, productionName, departmentName)
  });
  wireOpenButtons($("drill-body"));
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
  $("filter-campus").value = state.campus;
  $("filter-type").value = state.type;
}

function wireOpenButtons(container) {
  container.querySelectorAll("[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => openHtmlResource(state.resources[Number(btn.dataset.open)]));
  });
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



function youtubeVideoId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || "";
    if (u.hostname.endsWith("youtube.com") || u.hostname.endsWith("youtube-nocookie.com")) {
      if (u.pathname === "/watch") return u.searchParams.get("v") || "";
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/);
      if (m) return m[2];
    }
  } catch (e) { /* not a URL */ }
  return "";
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
  } else if (youtubeVideoId(url)) {
    action = `<button type="button" class="open-btn" data-open="${index}">Watch video</button>`;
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
      <span class="resource-path">${escapeHtml([resource.division, resource.production, campusOf(resource)].filter(Boolean).join(" · "))}</span>
      ${action}
    </article>`;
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
  frame.removeAttribute("src");
  const videoId = youtubeVideoId(url);
  if (videoId) {
    download.textContent = "Open on YouTube";
    download.removeAttribute("download");
    download.target = "_blank"; download.rel = "noopener";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
    frame.setAttribute("allow", "accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen");
    frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(videoId) + "?rel=0";
    status.textContent = "";
    viewer.hidden = false;
    document.body.style.overflow = "hidden";
    return;
  }
  download.textContent = "Download";
  download.setAttribute("download", "");
  download.removeAttribute("target");
  frame.setAttribute("sandbox", "allow-scripts allow-popups allow-modals");
  frame.removeAttribute("allow");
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
  $("viewer-frame").removeAttribute("src");
  document.body.style.overflow = "";
}

function clearFilters() {
  state.query = "";
  state.division = "";
  state.production = "";
  state.department = "";
  state.campus = "";
  state.type = "";
  $("search-input").value = "";
  syncFilterControls();
  renderLibrary();
}

async function loadLibrary() {
  fillSelect($("filter-division"), TAXONOMY.map((d) => d.division), false);
  fillSelect($("filter-campus"), CAMPUSES, false);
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
$("filter-campus").addEventListener("change", (event) => {
  state.campus = event.target.value;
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
  showHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("viewer-close").addEventListener("click", closeViewer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("viewer").hidden) closeViewer();
});

loadLibrary();
