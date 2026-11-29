// Editable GISMUN content. Committee mandate and draft-agenda summaries must
// be transcribed from the official mandates PDF before publication.
const GISMUN_CONFIG = {
  event: {
    date: "10, 11 and 12 December 2026",
    dateTime: "2026-12-10T00:00:00",
    venue: "Glenrich International School",
    delegateFee: "[PLACEHOLDER: delegate fee]",
    applicationDeadline: "[PLACEHOLDER: application deadline]",
    dressCode: "[PLACEHOLDER: dress code]",
  },
  committees: [
    { name: "DISEC", group: "General Assembly and UN bodies", type: "standard", topic: "Small arms trafficking", featured: true, mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["Small arms trafficking", "The arms race in outer space"] },
    { name: "SOCHUM", group: "General Assembly and UN bodies", type: "standard", topic: "Indigenous and rural women's rights", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["Indigenous and rural women's rights", "Segregation of people with disabilities"] },
    { name: "ICJ", group: "General Assembly and UN bodies", type: "standard", topic: "The Corfu Channel Case", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["The Corfu Channel Case", "Nicaragua v. United States"] },
    { name: "IPC", group: "General Assembly and UN bodies", type: "standard", topic: "Media Bias, AI Propaganda, and the Rules of Conflict Reporting", theme: "Media Bias, AI Propaganda, and the Rules of Conflict Reporting", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: [] },
    { name: "UNHRC", group: "General Assembly and UN bodies", type: "standard", topic: "Safe drinking water and sanitation", featured: true, mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["Safe drinking water and sanitation", "Denial of humanitarian aid in conflict zones"] },
    { name: "ECOFIN", group: "General Assembly and UN bodies", type: "standard", topic: "The new global currency order", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["The new global currency order", "Sovereign wealth funds and FDI in critical infrastructure"] },
    { name: "UNSC", group: "General Assembly and UN bodies", type: "standard", topic: "Red Sea and Bab-el-Mandeb maritime threats", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["Red Sea and Bab-el-Mandeb maritime threats", "The Programme of Work for October 1973"] },
    { name: "NATO", group: "Regional alliance", type: "standard", topic: "Defence against Russian cyber and hybrid threats", mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["Defence against Russian cyber and hybrid threats", "Criteria for Ukraine's full membership"] },
    { name: "The Last Winter of the Romanovs (1916–17)", group: "Crisis committees", type: "crisis", topic: "[PLACEHOLDER: draft agenda]", featured: true, mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["[PLACEHOLDER: draft agendas]"] },
    { name: "Apollo 13 Mission (1970)", group: "Crisis committees", type: "crisis", topic: "[PLACEHOLDER: draft agenda]", featured: true, mandate: "[PLACEHOLDER: 2–3 sentence mandate summary]", agendas: ["[PLACEHOLDER: draft agendas]"] },
  ],
  secretariat: [
    { name: "[PLACEHOLDER: name]", initials: "?", role: "[PLACEHOLDER: role]", bio: "[PLACEHOLDER: bio]", photo: "" },
    { name: "[PLACEHOLDER: name]", initials: "?", role: "[PLACEHOLDER: role]", bio: "[PLACEHOLDER: bio]", photo: "" },
    { name: "[PLACEHOLDER: name]", initials: "?", role: "[PLACEHOLDER: role]", bio: "[PLACEHOLDER: bio]", photo: "" },
  ],
  previousConference: {
    stats: [
      { label: "DELEGATES", value: "[PLACEHOLDER]" },
      { label: "SCHOOLS", value: "[PLACEHOLDER]" },
      { label: "COMMITTEES", value: "[PLACEHOLDER]" },
      { label: "RESOLUTIONS PASSED", value: "[PLACEHOLDER]" },
    ],
    gallery: [
      { image: "", alt: "[PLACEHOLDER: photo description]", caption: "[PLACEHOLDER: photo caption]" },
      { image: "", alt: "[PLACEHOLDER: photo description]", caption: "[PLACEHOLDER: photo caption]" },
      { image: "", alt: "[PLACEHOLDER: photo description]", caption: "[PLACEHOLDER: photo caption]" },
    ],
    testimonials: [
      { quote: "[PLACEHOLDER: delegate testimonial]", name: "[PLACEHOLDER: delegate name]", school: "[PLACEHOLDER: school]" },
      { quote: "[PLACEHOLDER: delegate testimonial]", name: "[PLACEHOLDER: delegate name]", school: "[PLACEHOLDER: school]" },
    ],
  },
  sponsors: [
    { name: "[PLACEHOLDER: partner name]", logo: "" },
    { name: "[PLACEHOLDER: partner name]", logo: "" },
    { name: "[PLACEHOLDER: partner name]", logo: "" },
    { name: "[PLACEHOLDER: partner name]", logo: "" },
  ],
  resources: [
    { title: "Background Guides", description: "Research your committee and agenda.", file: "assets/resources/background-guides.pdf" },
    { title: "Rules of Procedure", description: "Review how committee debate works.", file: "assets/resources/rules-of-procedure.pdf" },
    { title: "Delegate Prep Checklist", description: "Keep your preparation on track.", file: "assets/resources/delegate-prep-checklist.pdf" },
  ],
  contact: {
    email: "gismunofficial26@gmail.com",
    instagramHandle: "[HANDLE]",
    whatsappUrl: "[LINK]",
  },
};

const GISMUN_LOCAL_CONFIG_KEY = "gismun-site-content-override-v1";

function mergeLocalSiteConfig(target, source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) return;
  Object.keys(target).forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(source, key)) return;
    const incoming = source[key];
    if (Array.isArray(target[key])) {
      if (Array.isArray(incoming)) target[key] = incoming;
    } else if (target[key] && typeof target[key] === "object") {
      mergeLocalSiteConfig(target[key], incoming);
    } else if (typeof incoming === typeof target[key]) {
      target[key] = incoming;
    }
  });
}

try {
  window.GISMUN_DEFAULT_CONFIG = JSON.parse(JSON.stringify(GISMUN_CONFIG));
} catch (error) {
  window.GISMUN_DEFAULT_CONFIG = GISMUN_CONFIG;
}

window.GISMUN_CONFIG = GISMUN_CONFIG;

async function loadSiteContentConfig() {
  try {
    const response = await fetch("site-content.json", { cache: "no-store" });
    if (response.ok) mergeLocalSiteConfig(GISMUN_CONFIG, await response.json());
  } catch (error) {
    console.warn("Published GISMUN content config could not be loaded:", error.message);
  }

  try {
    const savedContent = window.localStorage.getItem(GISMUN_LOCAL_CONFIG_KEY);
    if (savedContent) mergeLocalSiteConfig(GISMUN_CONFIG, JSON.parse(savedContent));
  } catch (error) {
    console.warn("Saved GISMUN content could not be loaded:", error.message);
  }
}

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setConfiguredText(selector, value) {
  document.querySelectorAll(selector).forEach((element) => {
    element.textContent = value;
  });
}

function renderCommitteePreview() {
  const container = document.querySelector("[data-committee-preview]");
  if (!container) return;
  container.replaceChildren();

  const featured = GISMUN_CONFIG.committees.filter((committee) => committee.featured);
  featured.forEach((committee, index) => {
    const card = createElement("a", `committee-preview-card${committee.type === "crisis" ? " committee-preview-crisis" : ""}`, "");
    card.href = "committees.html";
    const number = createElement("span", "committee-preview-number", `PASSPORT ENTRY 0${index + 1}`);
    const heading = createElement("h3", "", committee.name);
    const topic = createElement("p", "", committee.topic);
    const linkText = createElement("span", "committee-preview-link", "Learn more");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.classList.add("icon");
    icon.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "assets/icons.svg#arrow-up-right");
    icon.append(use);
    linkText.append(icon);
    card.append(number, heading, topic, linkText);
    container.append(card);
  });
}

function renderCommitteeDirectory() {
  const groups = document.querySelector("[data-committee-groups]");
  if (!groups) return;
  const labels = ["General Assembly and UN bodies", "Regional alliance", "Crisis committees"];
  groups.replaceChildren();

  labels.forEach((label) => {
    const committees = GISMUN_CONFIG.committees.filter((committee) => committee.group === label);
    if (!committees.length) return;
    const section = createElement("section", `committee-group${label === "Crisis committees" ? " committee-group-crisis" : ""}`, "");
    const heading = createElement("div", "committee-group-heading", "");
    heading.append(
      createElement("span", "passport-stamp", label === "Crisis committees" ? "CRISIS FILE" : "PASSPORT SECTION"),
      createElement("h2", "", label),
      createElement("p", "", label === "Crisis committees"
        ? "Fast decisions, changing information and a room that keeps moving."
        : "Committees with distinct mandates, each built around its own brief."),
    );
    const list = createElement("div", "committee-detail-list", "");
    committees.forEach((committee, index) => {
      const details = document.createElement("details");
      details.className = `committee-detail${committee.type === "crisis" ? " committee-detail-crisis" : ""}`;
      const summary = document.createElement("summary");
      summary.append(
        createElement("span", "committee-entry-number", String(index + 1).padStart(2, "0")),
        createElement("span", "committee-entry-name", committee.name),
        createElement("span", "committee-entry-type", committee.type === "crisis" ? "CRISIS" : label.toUpperCase()),
      );
      const content = createElement("div", "committee-detail-content", "");
      if (committee.theme) {
        content.append(createElement("p", "committee-theme", `Theme: ${committee.theme}`));
      }
      content.append(
        createElement("h3", "", "Mandate"),
        createElement("p", "", committee.mandate),
        createElement("h3", "", "Draft agendas"),
      );
      const agendas = createElement("ul", "committee-agendas", "");
      if (committee.agendas.length) {
        committee.agendas.forEach((agenda) => agendas.append(createElement("li", "", agenda)));
      } else {
        agendas.append(createElement("li", "", "To be announced."));
      }
      content.append(agendas);
      details.append(summary, content);
      list.append(details);
    });
    section.append(heading, list);
    groups.append(section);
  });
}

function initialsFor(member) {
  const name = member.name.replace(/\[[^\]]+\]/g, "").trim();
  if (!name) return member.initials || "?";
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function createSecretariatCard(member, teaser = false) {
  const card = createElement("article", teaser ? "team-teaser-card" : "secretariat-card", "");
  const portrait = createElement("div", teaser ? "team-teaser-portrait" : "secretariat-portrait", "");
  const fallback = createElement("span", "initials-fallback", initialsFor(member));
  fallback.setAttribute("aria-hidden", "true");
  portrait.append(fallback);

  if (member.photo) {
    const image = createElement("img", "", "");
    image.src = member.photo;
    image.alt = member.name;
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.remove();
      fallback.hidden = false;
    }, { once: true });
    fallback.hidden = true;
    portrait.append(image);
  }

  card.append(portrait, createElement("h3", "", member.name), createElement("p", "team-role", member.role));
  if (!teaser) card.append(createElement("p", "team-bio", member.bio));
  return card;
}

function renderSecretariat() {
  const fullGrid = document.querySelector("[data-secretariat]");
  if (fullGrid) {
    GISMUN_CONFIG.secretariat.forEach((member) => fullGrid.append(createSecretariatCard(member)));
  }

  const teaser = document.querySelector("[data-secretariat-teaser]");
  if (teaser) {
    GISMUN_CONFIG.secretariat.slice(0, 3).forEach((member) => {
      teaser.append(createSecretariatCard(member, true));
    });
  }
}

function renderPreviousConference() {
  const stats = document.querySelector("[data-highlight-stats]");
  if (stats) {
    GISMUN_CONFIG.previousConference.stats.forEach((stat) => {
      const card = createElement("article", "highlight-stat", "");
      card.append(createElement("strong", "", stat.value), createElement("span", "", stat.label));
      stats.append(card);
    });
  }

  const gallery = document.querySelector("[data-highlight-gallery]");
  if (gallery) {
    GISMUN_CONFIG.previousConference.gallery.forEach((item, index) => {
      const figure = createElement("figure", "highlight-photo", "");
      const frame = createElement("div", "highlight-photo-frame", `PHOTO 0${index + 1} · TO BE ADDED`);
      if (item.image) {
        const image = createElement("img", "", "");
        image.src = item.image;
        image.alt = item.alt;
        image.loading = "lazy";
        image.addEventListener("error", () => {
          image.remove();
          frame.textContent = `PHOTO 0${index + 1} · TO BE ADDED`;
        }, { once: true });
        frame.replaceChildren(image);
      }
      figure.append(frame, createElement("figcaption", "", item.caption));
      gallery.append(figure);
    });
  }

  const testimonials = document.querySelector("[data-testimonials]");
  if (testimonials) {
    GISMUN_CONFIG.previousConference.testimonials.forEach((testimonial) => {
      const quote = createElement("blockquote", "delegate-testimonial", "");
      quote.append(
        createElement("p", "", `“${testimonial.quote}”`),
        createElement("footer", "", `${testimonial.name} · ${testimonial.school}`),
      );
      testimonials.append(quote);
    });
  }
}

function renderSponsors() {
  const container = document.querySelector("[data-sponsors]");
  if (!container) return;

  GISMUN_CONFIG.sponsors.forEach((sponsor) => {
    const item = createElement("div", "sponsor-placeholder", "");
    item.setAttribute("role", "listitem");
    if (sponsor.logo) {
      const image = createElement("img", "", "");
      image.src = sponsor.logo;
      image.alt = sponsor.name;
      image.loading = "lazy";
      image.addEventListener("error", () => {
        image.remove();
        item.textContent = sponsor.name;
      }, { once: true });
      item.append(image);
    } else {
      item.textContent = sponsor.name;
    }
    container.append(item);
  });
}

function renderResources() {
  const container = document.querySelector("[data-resources]");
  if (!container) return;

  GISMUN_CONFIG.resources.forEach((resource) => {
    const card = createElement("article", "resource-card", "");
    card.dataset.resourceFile = resource.file;
    card.append(
      createElement("span", "resource-number", "DELEGATE FILE"),
      createElement("h3", "", resource.title),
      createElement("p", "", resource.description),
      createElement("span", "resource-status", "Coming soon"),
    );
    container.append(card);
  });
}

async function activateAvailableResources() {
  const resourceCards = document.querySelectorAll("[data-resource-file]");
  await Promise.all([...resourceCards].map(async (card) => {
    const file = card.dataset.resourceFile;
    try {
      const response = await fetch(file, { method: "HEAD" });
      if (!response.ok) return;
      const link = createElement("a", "resource-download", "Download PDF");
      link.href = file;
      link.setAttribute("download", "");
      const status = card.querySelector(".resource-status");
      if (status) status.replaceWith(link);
    } catch {
      // The card stays in its explicit "Coming soon" state while the file is absent or unavailable.
    }
  }));
}

function renderContactLinks() {
  const { email, instagramHandle, whatsappUrl } = GISMUN_CONFIG.contact;
  document.querySelectorAll("[data-contact-email]").forEach((element) => {
    element.href = `mailto:${email}`;
    element.textContent = email;
  });
  document.querySelectorAll("[data-instagram-contact]").forEach((element) => {
    if (!instagramHandle || instagramHandle.startsWith("[")) return;
    const handle = instagramHandle.replace(/^@/, "");
    const link = createElement("a", "", `Instagram: @${handle}`);
    link.href = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    element.replaceWith(link);
  });

  document.querySelectorAll("[data-whatsapp-contact]").forEach((element) => {
    if (!whatsappUrl || whatsappUrl.startsWith("[")) return;
    let url;
    try {
      url = new URL(whatsappUrl);
    } catch {
      return;
    }
    if (url.protocol !== "https:") return;
    const link = createElement("a", "", "WhatsApp: message us");
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    element.replaceWith(link);
  });
}

function startCountdown() {
  const countdown = document.querySelector("[data-countdown]");
  if (!countdown) return;

  const status = countdown.querySelector("[data-countdown-status]");
  const units = countdown.querySelector("[data-countdown-units]");
  const eventTime = Date.parse(GISMUN_CONFIG.event.dateTime);
  if (!Number.isFinite(eventTime)) return;

  units.removeAttribute("aria-hidden");
  const update = () => {
    const remaining = eventTime - Date.now();
    if (remaining <= 0) {
      status.textContent = "GISMUN 2026 is live";
      units.hidden = true;
      window.clearInterval(timer);
      return;
    }

    const values = {
      days: Math.floor(remaining / 86400000),
      hours: Math.floor((remaining % 86400000) / 3600000),
      minutes: Math.floor((remaining % 3600000) / 60000),
      seconds: Math.floor((remaining % 60000) / 1000),
    };
    Object.entries(values).forEach(([unit, value]) => {
      const element = countdown.querySelector(`[data-countdown-${unit}]`);
      if (element) element.textContent = String(value).padStart(2, "0");
    });
    if (status.textContent !== "TIME UNTIL GISMUN 2026") {
      status.textContent = "TIME UNTIL GISMUN 2026";
    }
  };

  const timer = window.setInterval(update, 1000);
  update();
}

window.GISMUN_CONFIG_READY = loadSiteContentConfig().then(() => {
  setConfiguredText("[data-event-date]", GISMUN_CONFIG.event.date);
  setConfiguredText("[data-event-venue]", GISMUN_CONFIG.event.venue);
  setConfiguredText("[data-event-fee]", GISMUN_CONFIG.event.delegateFee);
  setConfiguredText("[data-event-deadline]", GISMUN_CONFIG.event.applicationDeadline);
  setConfiguredText("[data-event-dress-code]", GISMUN_CONFIG.event.dressCode);
  renderCommitteePreview();
  renderCommitteeDirectory();
  renderSecretariat();
  renderPreviousConference();
  renderSponsors();
  renderResources();
  renderContactLinks();
  startCountdown();
  activateAvailableResources();
  return GISMUN_CONFIG;
});

document.querySelectorAll("[data-faq-question]").forEach((button) => {
  button.addEventListener("click", () => {
    const isExpanded = button.getAttribute("aria-expanded") === "true";
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.setAttribute("aria-expanded", String(!isExpanded));
    if (panel) panel.hidden = isExpanded;
  });
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
    primaryNav.classList.toggle("is-open", !isExpanded);
  });

  primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      primaryNav.classList.remove("is-open");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
      primaryNav.classList.remove("is-open");
      menuToggle.focus();
    }
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

document.querySelectorAll(".apply-button").forEach((button) => {
  button.addEventListener("pointerdown", () => {
    button.classList.remove("is-stamped");
    window.requestAnimationFrame(() => button.classList.add("is-stamped"));
    window.setTimeout(() => button.classList.remove("is-stamped"), 420);
  });
});
