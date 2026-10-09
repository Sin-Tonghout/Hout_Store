import { api } from "./api.js";
import {
  esc,
  formatPrice,
  formatFileSize,
  coverHtml,
  productCard,
  toast,
  backButtonHtml,
  revealAll,
  STORE_NAME,
} from "./ui.js";
import { addToCart, getCart } from "./cart.js";

const root = document.getElementById("product-root");
const slug = decodeURIComponent(
  window.location.pathname.split("/").filter(Boolean).pop() || "",
);

const svg = (d, cls = "h-5 w-5") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const ICON = {
  cart: `<path d="M3 4h1.5c.55 0 1.03.37 1.16.9l.35 1.43m0 0h13.12c.84 0 1.45.82 1.17 1.62l-1.72 4.93a2 2 0 0 1-1.89 1.34H8.12a2 2 0 0 1-1.94-1.5L6.01 6.33Z"/><path d="M9 18.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm8 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Z"/>`,
  bolt: `<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>`,
  check: `<path d="m5 12.5 4.5 4.5L19 7.5"/>`,
  lock: `<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>`,
  receipt: `<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z"/><path d="M9 8h6M9 12h6"/>`,
  tag: `<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.8 7.8a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-7.8-7.8a1 1 0 0 1-.3-.7Z"/><circle cx="8.5" cy="8.5" r="1.25"/>`,
  layers: `<path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5Z"/><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"/>`,
  file: `<path d="M7 3.5h7l4.5 4.5v12.5H7V3.5Z"/><path d="M14 3.5V8h4.5"/>`,
  disk: `<ellipse cx="12" cy="6" rx="7.5" ry="2.75"/><path d="M4.5 6v12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75V6"/><path d="M4.5 12c0 1.5 3.4 2.75 7.5 2.75s7.5-1.25 7.5-2.75"/>`,
};

const META_ICON = {
  Category: "tag",
  Version: "layers",
  "File type": "file",
  "File size": "disk",
};

// ---------- Loading skeleton ----------
function renderSkeleton() {
  root.innerHTML = `
    <div class="animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Loading product">
      <div class="h-4 w-64 rounded-full bg-surface-2"></div>
      <div class="mt-6 grid gap-10 lg:grid-cols-2">
        <div class="aspect-[4/3] rounded-3xl bg-surface-2"></div>
        <div>
          <div class="h-4 w-24 rounded-full bg-surface-2"></div>
          <div class="mt-4 h-10 w-3/4 rounded-xl bg-surface-2"></div>
          <div class="mt-4 h-4 w-full rounded-full bg-surface-2"></div>
          <div class="mt-2 h-4 w-2/3 rounded-full bg-surface-2"></div>
          <div class="mt-8 h-40 rounded-2xl bg-surface-2"></div>
          <div class="mt-8 h-12 w-40 rounded-xl bg-surface-2"></div>
          <div class="mt-6 flex gap-3">
            <div class="h-12 flex-1 rounded-xl bg-surface-2"></div>
            <div class="h-12 flex-1 rounded-xl bg-surface-2"></div>
          </div>
        </div>
      </div>
    </div>`;
}

// ---------- Not found / error ----------
function renderNotFound() {
  document.title = `Product not found | ${STORE_NAME}`;
  root.innerHTML = `
    <div class="mx-auto max-w-md rounded-3xl border border-border bg-surface px-6 py-14 text-center">
      <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">
        ${svg(`<circle cx="11" cy="11" r="6.75"/><path d="m16 16 4.25 4.25"/><path d="M9 9l4 4M13 9l-4 4"/>`, "h-8 w-8")}
      </span>
      <h1 class="mt-5 text-2xl font-extrabold tracking-tight text-ink">Product not found</h1>
      <p class="mt-2 text-ink-2">It may have been removed, or the link is wrong.</p>
      <a href="/shop" class="btn-primary mt-6 inline-flex">Back to the shop</a>
    </div>`;
}

function renderError() {
  root.innerHTML = `
    <div class="mx-auto max-w-md rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center" role="alert">
      <h1 class="text-xl font-extrabold text-red-700">Could not load this product</h1>
      <p class="mt-2 text-sm text-red-700">Check your connection and try again.</p>
      <button type="button" id="retry" class="btn-secondary mt-5">Try again</button>
    </div>`;
  root.querySelector("#retry").addEventListener("click", load);
}

// ---------- Button state helper ----------
const spinner = `<svg class="h-5 w-5 animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" opacity="0.25"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

function setButton(button, state) {
  if (!button.dataset.idle) button.dataset.idle = button.innerHTML;
  button.disabled = state !== "idle";
  if (state === "loading") button.innerHTML = `${spinner}<span>Adding...</span>`;
  if (state === "success") button.innerHTML = `${svg(ICON.check)}<span>Added</span>`;
  if (state === "idle") button.innerHTML = button.dataset.idle;
}

// ---------- Main render ----------
function renderProduct({ product: p, related }) {
  document.title = `${p.name} | ${STORE_NAME}`;

  const hasDiscount = p.compare_price && p.compare_price > p.price;
  const percent = hasDiscount
    ? Math.round((1 - p.price / p.compare_price) * 100)
    : 0;

  const meta = [
    ["Category", p.category_name],
    ["Version", p.version],
    ["File type", p.file_type],
    ["File size", p.file_size ? formatFileSize(p.file_size) : null],
  ].filter(([, value]) => value);

  const crumb = "transition hover:text-primary-600";

  const perks = [
    ["bolt", "Instant download", "Your files unlock right after payment."],
    ["lock", "Secure download link", "Protected links, available in your account."],
    ["receipt", "Receipt included", "A printable receipt for every order."],
  ];

  const priceBlock = `
    <span class="text-4xl font-extrabold tracking-tight text-ink">${formatPrice(p.price)}</span>
    ${
      hasDiscount
        ? `<span class="text-lg text-muted line-through">${formatPrice(p.compare_price)}</span>
           <span class="rounded-full bg-highlight-500 px-2.5 py-1 text-xs font-extrabold text-ink">Save ${percent}%</span>`
        : ""
    }`;

  root.innerHTML = `
    <div class="mb-4">${backButtonHtml("/shop")}</div>

    <nav class="text-sm text-muted" aria-label="Breadcrumb">
      <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li><a href="/" class="${crumb}">Home</a></li><li aria-hidden="true">/</li>
        <li><a href="/shop" class="${crumb}">Shop</a></li><li aria-hidden="true">/</li>
        ${p.parent_category_name ? `<li><a href="/shop?category=${encodeURIComponent(p.parent_category_slug)}" class="${crumb}">${esc(p.parent_category_name)}</a></li><li aria-hidden="true">/</li>` : ""}
        ${p.category_name ? `<li><a href="/shop?category=${encodeURIComponent(p.category_slug)}" class="${crumb}">${esc(p.category_name)}</a></li><li aria-hidden="true">/</li>` : ""}
        <li class="font-semibold text-ink" aria-current="page">${esc(p.name)}</li>
      </ol>
    </nav>

    <div class="mt-6 grid items-start gap-8 lg:grid-cols-2 lg:gap-12" data-reveal>
      <!-- Cover -->
      <div class="group relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface-2 lg:sticky lg:top-28">
        <div class="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">${coverHtml(p)}</div>
        ${
          hasDiscount
            ? `<span class="absolute left-4 top-4 rounded-full bg-highlight-500 px-3 py-1.5 text-xs font-extrabold text-ink">-${percent}%</span>`
            : ""
        }
        <span class="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-primary-700">
          ${svg(ICON.bolt, "h-3.5 w-3.5")} Instant download
        </span>
      </div>

      <!-- Details -->
      <div>
        ${p.category_name ? `<span class="inline-flex rounded-full bg-primary-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-700">${esc(p.category_name)}</span>` : ""}
        <h1 class="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">${esc(p.name)}</h1>
        ${p.short_description ? `<p class="mt-3 text-lg leading-8 text-ink-2">${esc(p.short_description)}</p>` : ""}

        ${
          meta.length
            ? `<dl class="mt-6 grid grid-cols-2 gap-3">
                ${meta
                  .map(
                    ([label, value]) => `
                  <div class="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3.5">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-600">${svg(ICON[META_ICON[label]])}</span>
                    <div class="min-w-0">
                      <dt class="text-xs font-semibold uppercase tracking-wider text-muted">${label}</dt>
                      <dd class="truncate text-sm font-bold text-ink">${esc(value)}</dd>
                    </div>
                  </div>`,
                  )
                  .join("")}
              </dl>`
            : ""
        }

        <!-- Purchase -->
        <div class="mt-6 rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <div class="flex flex-wrap items-baseline gap-3">${priceBlock}</div>

          <div class="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" data-action="add" class="btn-primary h-12 flex-1 justify-center text-base disabled:opacity-70">
              ${svg(ICON.cart)}<span>Add to Cart</span>
            </button>
            <button type="button" data-action="buy" class="btn-secondary h-12 flex-1 justify-center text-base disabled:opacity-70">
              ${svg(ICON.bolt)}<span>Buy Now</span>
            </button>
          </div>

          <ul class="mt-6 space-y-4 border-t border-border pt-5">
            ${perks
              .map(
                ([ic, title, text]) => `
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary-500/15 text-secondary-500">${svg(ICON[ic], "h-4 w-4")}</span>
                <p class="text-sm leading-6 text-ink-2"><span class="font-bold text-ink">${title}.</span> ${text}</p>
              </li>`,
              )
              .join("")}
          </ul>
        </div>
      </div>
    </div>

    ${
      p.description
        ? `<section class="mt-14" data-reveal>
            <p class="text-sm font-bold uppercase tracking-wider text-accent-600">Details</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-ink">About this product</h2>
            <div class="mt-4 max-w-3xl whitespace-pre-line text-base leading-8 text-ink-2">${esc(p.description)}</div>
          </section>`
        : ""
    }

    ${
      related.length
        ? `<section class="mt-14" data-reveal>
            <p class="text-sm font-bold uppercase tracking-wider text-primary-600">Keep exploring</p>
            <h2 class="mt-1 text-2xl font-extrabold tracking-tight text-ink">Related Products</h2>
            <div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">${related.map(productCard).join("")}</div>
          </section>`
        : ""
    }

    <!-- Mobile purchase bar -->
    <div class="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface p-3 lg:hidden">
      <div class="mx-auto flex max-w-[1400px] items-center gap-3 px-2">
        <div class="min-w-0">
          <p class="text-xl font-extrabold leading-tight text-ink">${formatPrice(p.price)}</p>
          ${hasDiscount ? `<p class="text-xs text-muted line-through">${formatPrice(p.compare_price)}</p>` : ""}
        </div>
        <button type="button" data-action="add" class="btn-primary ml-auto h-12 justify-center px-5 disabled:opacity-70">
          ${svg(ICON.cart)}<span>Add to Cart</span>
        </button>
      </div>
    </div>
  `;

  // Add to cart (both the main button and the mobile bar)
  root.querySelectorAll('[data-action="add"]').forEach((button) => {
    button.addEventListener("click", async () => {
      setButton(button, "loading");
      try {
        await addToCart(p.id, 1);
        setButton(button, "success");
        toast("Added to cart");
        setTimeout(() => setButton(button, "idle"), 1600);
      } catch (err) {
        setButton(button, "idle");
        toast(err.message, 3500, "error");
      }
    });
  });

  // Buy Now: make sure the product is in the cart (once), then go to checkout
  root.querySelector('[data-action="buy"]').addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const cart = await getCart();
      if (!cart.items.some((item) => item.product_id === p.id)) {
        await addToCart(p.id, 1);
      }
      window.location.href = "/checkout";
    } catch (err) {
      toast(err.message, 3500, "error");
      button.disabled = false;
    }
  });

  revealAll(root);
}

async function load() {
  renderSkeleton();
  try {
    const { data } = await api(`/api/products/${encodeURIComponent(slug)}`);
    renderProduct(data);
  } catch (err) {
    if (err.status === 404) renderNotFound();
    else renderError();
  }
}

load();