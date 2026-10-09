import { api } from './api.js';
import { esc, coverHtml, formatDateOnly } from './ui.js';
import { icon } from './icons.js';

const root = document.getElementById('downloads-root');

const CARD =
  'rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]';

const DOWNLOAD_ICON = `<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v11"/><path d="M7.75 10.75 12 15l4.25-4.25"/><path d="M5 20.5h14"/></svg>`;

function cardHtml(d) {
  const cover = coverHtml({ id: d.product_slug ? d.product_slug.length : 0, name: d.product_name, cover_image: d.cover_image });
  const productUrl = d.product_slug ? `/product/${encodeURIComponent(d.product_slug)}` : null;

  const used = Number(d.downloads_used) || 0;
  const max = Number(d.downloads_max) || 0;
  const percent = max ? Math.min(100, Math.round((used / max) * 100)) : 0;

  let action;
  if (d.expired) {
    action = '<span class="badge badge-error">Link expired</span>';
  } else if (d.limit_reached) {
    action = '<span class="badge badge-error">Download limit reached</span>';
  } else {
    action = `<a href="/api/download/${d.token}" class="btn-primary">${DOWNLOAD_ICON} Download</a>`;
  }

  const title = productUrl
    ? `<a href="${productUrl}" class="font-bold text-ink transition hover:text-primary-600">${esc(d.product_name)}</a>`
    : `<p class="font-bold text-ink">${esc(d.product_name)}</p>`;

  return `<div class="${CARD} flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
    <div class="h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-surface-2">${cover}</div>
    <div class="min-w-0 flex-1">
      ${title}
      <p class="mt-1 text-xs text-muted">Order ${esc(d.order_number)} &middot; expires ${esc(formatDateOnly(d.expires_at))}</p>
      <div class="mt-3 max-w-xs">
        <div class="flex justify-between text-xs font-semibold text-ink-2">
          <span>Downloads used</span><span>${used} / ${max}</span>
        </div>
        <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${used}">
          <div class="h-full rounded-full ${percent >= 100 ? 'bg-error' : 'bg-primary-500'}" style="width:${percent}%"></div>
        </div>
      </div>
    </div>
    <div class="shrink-0">${action}</div>
  </div>`;
}

function skeleton() {
  return `<div class="space-y-4" aria-busy="true">
    ${[1, 2, 3]
      .map(
        () => `<div class="${CARD} flex animate-pulse items-center gap-4 p-4 motion-reduce:animate-none">
          <div class="h-20 w-28 shrink-0 rounded-xl bg-surface-2"></div>
          <div class="flex-1 space-y-3">
            <div class="h-4 w-1/3 rounded bg-surface-2"></div>
            <div class="h-3 w-1/2 rounded bg-surface-2"></div>
          </div>
          <div class="h-10 w-28 rounded-xl bg-surface-2"></div>
        </div>`,
      )
      .join('')}
  </div>`;
}

async function init() {
  root.innerHTML = skeleton();

  try {
    const { data } = await api('/api/download');

    if (!data.downloads.length) {
      root.innerHTML = `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-500/15 text-secondary-500">${DOWNLOAD_ICON.replace('h-4 w-4', 'h-8 w-8')}</span>
        <p class="mt-5 text-xl font-extrabold text-ink">No downloads yet</p>
        <p class="mt-1 text-sm text-ink-2">Products you buy will appear here after payment.</p>
        <a href="/shop" class="btn-primary mt-6 inline-flex items-center gap-2">Browse products ${icon('arrow', 'h-4 w-4')}</a>
      </div>`;
      return;
    }

    root.innerHTML = `<div class="space-y-4">${data.downloads.map(cardHtml).join('')}</div>`;
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/login?next=/downloads';
      return;
    }
    root.innerHTML = `<div class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700" role="alert">${icon('alert', 'h-4 w-4 shrink-0')} ${esc(err.message)}</div>`;
  }
}

init();