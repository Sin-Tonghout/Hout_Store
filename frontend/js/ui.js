export const STORE_NAME = "Hout Store";

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function formatPrice(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

export function formatFileSize(bytes) {
  let size = Number(bytes);
  if (!size) return "";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

// ---------- Icons ----------

const svg = (body, cls = "h-4 w-4") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  arrowRight: (cls) => svg(`<path d="M5 12h14M13 6l6 6-6 6"/>`, cls),
  arrowLeft: (cls) => svg(`<path d="M19 12H5M11 18l-6-6 6-6"/>`, cls),
  search: (cls) => svg(`<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>`, cls),
  x: (cls) => svg(`<path d="M18 6 6 18M6 6l12 12"/>`, cls),
  check: (cls) => svg(`<path d="M20 6 9 17l-5-5"/>`, cls),
  package: (cls) =>
    svg(
      `<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>`,
      cls
    ),
};

// ---------- Cover / product card ----------

const PLACEHOLDER_STYLES = [
  { bg: "bg-primary-500", text: "text-white" },
  { bg: "bg-secondary-500", text: "text-white" },
  { bg: "bg-accent-500", text: "text-white" },
  { bg: "bg-ink", text: "text-white" },
  { bg: "bg-highlight-500", text: "text-ink" },
];

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

// Cover image, or a solid-color placeholder when the product has no image yet
export function coverHtml(product, compact = false) {
  if (product.cover_image) {
    return `<img src="${esc(product.cover_image)}" alt="${esc(product.name)}" loading="lazy"
      data-cover="${esc(product.name)}" data-compact="${compact ? "1" : ""}"
      class="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105" />`;
  }
  return coverPlaceholder(product.name, compact);
}

function coverPlaceholder(name, compact) {
  const label = compact
    ? `<span class="text-sm font-bold">${esc(initials(name))}</span>`
    : `<span class="line-clamp-2 px-6 text-center text-lg font-bold">${esc(name)}</span>`;
  return `<div class="flex h-full w-full items-center justify-center bg-primary-50 text-primary-600">${label}</div>`;
}

// A photo that fails to load is replaced by the placeholder
document.addEventListener("error", (event) => {
  const img = event.target;
  if (img instanceof HTMLImageElement && img.dataset.cover !== undefined) {
    img.outerHTML = coverPlaceholder(img.dataset.cover, img.dataset.compact === "1");
  }
}, true);

// The wrapper carries data-reveal so the card's own hover transition is not overridden.
export function productCard(p) {
  const url = `/product/${encodeURIComponent(p.slug)}`;
  const hasDiscount = p.compare_price && p.compare_price > p.price;
  const percent = hasDiscount ? Math.round((1 - p.price / p.compare_price) * 100) : 0;

  return `<div class="h-full" data-reveal>
  <article class="card card-hover group flex h-full flex-col overflow-hidden">
    <a href="${url}" class="relative block aspect-4/3 overflow-hidden bg-surface-2" tabindex="-1" aria-hidden="true">
      ${coverHtml(p)}
      ${hasDiscount ? `<span class="absolute left-3 top-3 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm">-${percent}%</span>` : ""}
    </a>
    <div class="flex flex-1 flex-col p-4">
      ${p.category_name ? `<span class="badge badge-primary self-start">${esc(p.category_name)}</span>` : ""}
      <h3 class="t-h4 mt-2 text-ink">
        <a href="${url}" class="transition hover:text-primary-600">${esc(p.name)}</a>
      </h3>
      <p class="mt-1 line-clamp-2 text-sm text-ink-2">${esc(p.short_description)}</p>
      <div class="mt-auto flex items-end justify-between gap-3 pt-4">
        <div class="flex flex-col leading-tight">
          ${hasDiscount ? `<span class="text-xs text-muted line-through">${formatPrice(p.compare_price)}</span>` : ""}
          <span class="text-xl font-extrabold tracking-tight text-ink">${formatPrice(p.price)}</span>
        </div>
        <a href="${url}" class="btn btn-primary btn-small">View ${ICONS.arrowRight("h-4 w-4")}</a>
      </div>
    </div>
  </article>
  </div>`;
}

// Scroll-reveal for dynamically rendered content (IntersectionObserver, staggered)
let revealObserver = null;
export function revealAll(root = document) {
  document.documentElement.classList.add("js-reveal");
  const items = [...root.querySelectorAll("[data-reveal]:not(.is-in)")];
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
  }
  items.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i, 8) * 60}ms`;
    revealObserver.observe(el);
  });
}

// Loading state: same shape as the card
export function productSkeletons(count = 4) {
  return Array.from({ length: count })
    .map(
      () => `<div class="card overflow-hidden">
        <div class="skeleton aspect-4/3 rounded-none"></div>
        <div class="space-y-3 p-4">
          <div class="skeleton h-5 w-1/3 rounded-full"></div>
          <div class="skeleton h-4 w-3/4"></div>
          <div class="skeleton h-3 w-full"></div>
          <div class="flex items-center justify-between pt-3">
            <div class="skeleton h-6 w-16"></div>
            <div class="skeleton h-8 w-20"></div>
          </div>
        </div>
      </div>`
    )
    .join("");
}

export function errorHtml(message = "Something went wrong. Please try again.") {
  return `<div class="col-span-full flex items-start gap-3 rounded-control border border-error/20 bg-error/5 p-4 text-sm font-medium text-error" role="alert">
    ${ICONS.x("mt-0.5 h-4 w-4 shrink-0")}
    <span>${esc(message)}</span>
  </div>`;
}

// ---------- Toast ----------

const TOAST_ICON = {
  success: svg(`<path d="M20 6 9 17l-5-5"/>`, "h-5 w-5 shrink-0"),
  error: svg(`<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>`, "h-5 w-5 shrink-0"),
  warning: svg(
    `<path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86 1.82 18a1 1 0 0 0 .86 1.5h18.64a1 1 0 0 0 .86-1.5L13.71 3.86a1 1 0 0 0-1.72 0Z"/>`,
    "h-5 w-5 shrink-0"
  ),
};

const TOAST_STYLE = {
  success: { box: "border-success/30", icon: "bg-success/10 text-success", bar: "bg-success" },
  error: { box: "border-error/30", icon: "bg-error/10 text-error", bar: "bg-error" },
  warning: { box: "border-warning/30", icon: "bg-warning/10 text-warning", bar: "bg-warning" },
};

let toastHost = null;
function getToastHost() {
  if (toastHost && document.body.contains(toastHost)) return toastHost;
  toastHost = document.createElement("div");
  toastHost.id = "toast-host";
  toastHost.setAttribute("aria-live", "polite");
  toastHost.className =
    "pointer-events-none fixed inset-x-4 top-4 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end";
  document.body.appendChild(toastHost);
  return toastHost;
}

// toast(message) still works as before; 3rd arg is the type: 'success' | 'error' | 'warning'
export function toast(message, duration = 3500, type = "success") {
  const host = getToastHost();
  const style = TOAST_STYLE[type] || TOAST_STYLE.success;
  const el = document.createElement("div");
  el.className = `toast pointer-events-auto relative flex w-full max-w-sm items-center gap-3 overflow-hidden rounded-control border bg-surface py-3 pl-3 pr-2 text-sm font-semibold text-ink shadow-lift ${style.box}`;
  el.setAttribute("role", type === "error" ? "alert" : "status");
  el.innerHTML = `<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.icon}">${TOAST_ICON[type] || TOAST_ICON.success}</span>
    <span class="flex-1">${esc(message)}</span>
    <button type="button" class="flex h-7 w-7 items-center justify-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink" aria-label="Dismiss">${ICONS.x("h-4 w-4")}</button>
    <span class="toast-bar absolute inset-x-0 bottom-0 h-0.5 origin-left ${style.bar}"></span>`;
  host.appendChild(el);

  const bar = el.querySelector(".toast-bar");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (bar && !reduce && bar.animate) {
    bar.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration,
      easing: "linear",
      fill: "forwards",
    });
  }

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    el.style.transition = "opacity 200ms, transform 200ms";
    el.style.opacity = "0";
    el.style.transform = "translateY(-6px)";
    setTimeout(() => el.remove(), 200);
  };
  el.querySelector("button").addEventListener("click", close);
  setTimeout(close, duration);
}

// ---------- Back button ----------

// Goes to the previous page of this site, or to a fallback page.
export function backButtonHtml(fallback = "/") {
  return `<button type="button" data-back data-fallback="${esc(fallback)}" class="btn btn-secondary btn-small">
    ${ICONS.arrowLeft("h-4 w-4")}
    Back
  </button>`;
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-back]");
  if (!button) return;

  let cameFromThisSite = false;
  try {
    cameFromThisSite =
      Boolean(document.referrer) &&
      new URL(document.referrer).origin === window.location.origin;
  } catch {
    cameFromThisSite = false;
  }

  if (cameFromThisSite && window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = button.dataset.fallback || "/";
  }
});

// ---------- Dates ----------

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateOnly(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// auth-sync: keep the sign-in background in step from page to page
document.getAnimations().forEach((animation) => {
  if (animation.animationName?.startsWith("auth-")) animation.currentTime = Date.now();
});

// auth-products: show real products in the floating squares
const flying = document.querySelectorAll(".auth-shapes span");
if (flying.length) {
  fetch("/api/products?limit=6")
    .then((res) => res.json())
    .then(({ data }) => {
      if (!data.products.length) return;
      flying.forEach((box, i) => {
        const product = data.products[i % data.products.length];
        if (product.cover_image) {
          const img = document.createElement("img");
          img.src = product.cover_image;
          img.alt = "";
          img.onerror = () => { box.textContent = product.name; };
          box.replaceChildren(img);
        } else {
          box.textContent = product.name;
        }
      });
    })
    .catch(() => {}); // keep the plain squares
}