import { api } from "./api.js";
import { esc, coverHtml, formatDateOnly } from "./ui.js";

const root = document.getElementById("downloads-root");

function cardHtml(d) {
  const cover = coverHtml({ id: 0, name: d.product_name, cover_image: d.cover_image });
  const action = d.expired
    ? '<span class="badge badge-error">Link expired</span>'
    : d.limit_reached
      ? '<span class="badge badge-error">Download limit reached</span>'
      : `<a href="/api/download/${d.token}" class="btn-primary w-full">Download</a>`;
  const title = d.product_slug
    ? `<a href="/product/${encodeURIComponent(d.product_slug)}" class="hover:text-primary-600">${esc(d.product_name)}</a>`
    : esc(d.product_name);

  return `<li class="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
    <div class="aspect-[4/3] overflow-hidden">${cover}</div>
    <div class="flex flex-1 flex-col p-4">
      <h2 class="font-bold text-ink">${title}</h2>
      <p class="mt-1 text-sm text-muted">Order ${esc(d.order_number)}</p>
      <p class="text-sm text-muted">Expires ${esc(formatDateOnly(d.expires_at))}</p>
      <p class="mt-2 text-sm font-semibold text-ink-2">Used ${Number(d.downloads_used) || 0} of ${Number(d.downloads_max) || 0}</p>
      <div class="mt-auto pt-4">${action}</div>
    </div>
  </li>`;
}

async function init() {
  root.innerHTML = '<p class="text-muted">Loading...</p>';
  try {
    const { data } = await api("/api/download");
    root.innerHTML = data.downloads.length
      ? `<ul class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">${data.downloads.map(cardHtml).join("")}</ul>`
      : `<div class="rounded-2xl border border-border bg-surface px-6 py-14 text-center">
          <p class="text-xl font-extrabold text-ink">No downloads yet</p>
          <p class="mt-1 text-ink-2">Products you buy will appear here after payment.</p>
          <a href="/shop" class="btn-primary mt-6">Browse products</a>
        </div>`;
  } catch (err) {
    if (err.status === 401) {
      window.location.href = "/login?next=/downloads";
      return;
    }
    root.innerHTML = `<p class="rounded-xl border border-red-200 bg-red-50 p-4 font-semibold text-red-700" role="alert">${esc(err.message)}</p>`;
  }
}

init();