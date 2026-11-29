// Editable GISMUN content: replace bracketed placeholders with confirmed details.
const GISMUN_CONFIG = {
  event: {
    date: "[DATES]",
    dateTime: "",
    venue: "[VENUE]",
    delegateFee: "[FEE]",
    applicationDeadline: "[DEADLINE]",
    dressCode: "[DRESS CODE]",
  },
  committees: [
    { name: "[COMMITTEE NAME]", topic: "[TOPIC]" },
    { name: "[COMMITTEE NAME]", topic: "[TOPIC]" },
    { name: "[COMMITTEE NAME]", topic: "[TOPIC]" },
  ],
  secretariat: [
    { name: "[NAME]", initials: "?", role: "[ROLE]", bio: "[ONE-LINE BIO]", photo: "" },
    { name: "[NAME]", initials: "?", role: "[ROLE]", bio: "[ONE-LINE BIO]", photo: "" },
    { name: "[NAME]", initials: "?", role: "[ROLE]", bio: "[ONE-LINE BIO]", photo: "" },
  ],
  previousConference: {
    stats: [
      { label: "DELEGATES", value: "[NUMBER]" },
      { label: "SCHOOLS", value: "[NUMBER]" },
      { label: "COMMITTEES", value: "[NUMBER]" },
      { label: "RESOLUTIONS PASSED", value: "[NUMBER]" },
    ],
    gallery: [
      { image: "", alt: "[PHOTO DESCRIPTION]", caption: "[PHOTO CAPTION]" },
      { image: "", alt: "[PHOTO DESCRIPTION]", caption: "[PHOTO CAPTION]" },
      { image: "", alt: "[PHOTO DESCRIPTION]", caption: "[PHOTO CAPTION]" },
    ],
    testimonials: [
      { quote: "[DELEGATE TESTIMONIAL]", name: "[DELEGATE NAME]", school: "[SCHOOL]" },
      { quote: "[DELEGATE TESTIMONIAL]", name: "[DELEGATE NAME]", school: "[SCHOOL]" },
    ],
  },
  sponsors: [
    { name: "[PARTNER NAME]", logo: "" },
    { name: "[PARTNER NAME]", logo: "" },
    { name: "[PARTNER NAME]", logo: "" },
    { name: "[PARTNER NAME]", logo: "" },
  ],
  resources: [
    { title: "Background Guides", description: "Research your committee and agenda.", file: "assets/resources/background-guides.pdf" },
    { title: "Rules of Procedure", description: "Review how committee debate works.", file: "assets/resources/rules-of-procedure.pdf" },
    { title: "Delegate Prep Checklist", description: "Keep your preparation on track.", file: "assets/resources/delegate-prep-checklist.pdf" },
  ],
  contact: {
    email: "officialgismun@gmail.com",
    instagramHandle: "[HANDLE]",
    whatsappUrl: "[LINK]",
  },
};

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

setConfiguredText("[data-event-date]", GISMUN_CONFIG.event.date);
setConfiguredText("[data-event-venue]", GISMUN_CONFIG.event.venue);
setConfiguredText("[data-event-fee]", GISMUN_CONFIG.event.delegateFee);
setConfiguredText("[data-event-deadline]", GISMUN_CONFIG.event.applicationDeadline);
setConfiguredText("[data-event-dress-code]", GISMUN_CONFIG.event.dressCode);

function renderCommitteePreview() {
  const container = document.querySelector("[data-committee-preview]");
  if (!container) return;
  container.replaceChildren();

  GISMUN_CONFIG.committees.forEach((committee, index) => {
    const card = createElement("a", "committee-preview-card", "");
    card.href = "committees.html";
    card.setAttribute("data-reveal", "");
    const number = createElement("span", "committee-preview-number", String(index + 1).padStart(2, "0"));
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
  card.setAttribute("data-reveal", "");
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
      card.setAttribute("data-reveal", "");
      card.append(createElement("strong", "", stat.value), createElement("span", "", stat.label));
      stats.append(card);
    });
  }

  const gallery = document.querySelector("[data-highlight-gallery]");
  if (gallery) {
    GISMUN_CONFIG.previousConference.gallery.forEach((item, index) => {
      const figure = createElement("figure", "highlight-photo", "");
      figure.setAttribute("data-reveal", "");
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
      quote.setAttribute("data-reveal", "");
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
    item.setAttribute("data-reveal", "");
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

  GISMUN_CONFIG.resources.forEach((resource, index) => {
    const card = createElement("article", "resource-card", "");
    card.setAttribute("data-reveal", "");
    card.dataset.resourceFile = resource.file;
    card.append(
      createElement("span", "resource-number", `0${index + 1} / RESOURCE`),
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

renderCommitteePreview();
renderSecretariat();
renderPreviousConference();
renderSponsors();
renderResources();
renderContactLinks();
startCountdown();
activateAvailableResources();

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

const revealElements = document.querySelectorAll(
  "[data-reveal], .portal-card, .detail-card, .process-list article, .timeline-item, .faq-list details, .registration-inner, .apply-panel",
);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (revealElements.length && !prefersReducedMotion && "IntersectionObserver" in window) {
  document.documentElement.classList.add("has-motion");
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px 0px" },
  );

  revealElements.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 70}ms`);
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}
