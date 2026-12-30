import { api } from './api.js';
import { productCard, productSkeletons, errorHtml, esc, ICONS, revealAll } from './ui.js';

const PER_PAGE = 9;

const params = new URLSearchParams(window.location.search);
const state = {
  search: params.get('search') || '',
  category: params.get('category') || '',
  sort: params.get('sort') || 'newest',
  page: Math.max(1, parseInt(params.get('page'), 10) || 1),
};

const grid = document.getElementById('product-grid');
const chips = document.getElementById('category-chips');
const subChips = document.getElementById('subcategory-chips');
const resultCount = document.getElementById('result-count');
const sortSelect = document.getElementById('sort-select');
const pagination = document.getElementById('pagination');

// Build a shop URL from the current filters, changing only what is given
function buildUrl(overrides = {}) {
  const next = { ...state, ...overrides };
  const query = new URLSearchParams();
  if (next.search) query.set('search', next.search);
  if (next.category) query.set('category', next.category);
  if (next.sort && next.sort !== 'newest') query.set('sort', next.sort);
  if (next.page > 1) query.set('page', String(next.page));
  const text = query.toString();
  return text ? `/shop?${text}` : '/shop';
}

// categories (with children) -> one flat list
function flatten(categories) {
  return categories.flatMap((c) => [c, ...(c.children || [])]);
}

function renderChips(categories) {
  const chip = (label, slug, active) => {
    const style = active
      ? 'border-primary-500 bg-primary-500 text-white shadow-card'
      : 'border-border bg-surface text-ink-2 hover:-translate-y-0.5 hover:border-primary-500 hover:text-primary-600';
    return `<a href="${esc(buildUrl({ category: slug, page: 1 }))}" ${active ? 'aria-current="true"' : ''}
      class="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition duration-150 ${style}">
      ${active ? ICONS.check('h-3.5 w-3.5') : ''}${esc(label)}</a>`;
  };

  const subChip = (label, slug, active) => {
    const style = active
      ? 'border-secondary-500 bg-secondary-50 text-secondary-600'
      : 'border-border bg-surface text-ink-2 hover:border-secondary-500 hover:text-secondary-600';
    return `<a href="${esc(buildUrl({ category: slug, page: 1 }))}"
      class="rounded-full border px-3 py-1 text-xs font-semibold transition ${style}">${esc(label)}</a>`;
  };

  const activeTop = categories.find(
    (c) => c.slug === state.category || (c.children || []).some((child) => child.slug === state.category)
  );

  chips.className = 'flex flex-wrap gap-2';
  chips.innerHTML =
    chip('All', '', state.category === '') +
    categories.map((c) => chip(c.name, c.slug, Boolean(activeTop) && activeTop.id === c.id)).join('');

  if (activeTop && activeTop.children.length) {
    subChips.className = 'mt-3 flex flex-wrap gap-2';
    subChips.innerHTML =
      subChip(`All ${activeTop.name}`, activeTop.slug, state.category === activeTop.slug) +
      activeTop.children.map((child) => subChip(child.name, child.slug, state.category === child.slug)).join('');
  } else {
    subChips.className = '';
    subChips.innerHTML = '';
  }
}

function renderCount(total, categories) {
  const parts = [`${total} product${total === 1 ? '' : 's'}`];
  const category = flatten(categories).find((c) => c.slug === state.category);
  if (category) parts.push(`in ${category.name}`);
  if (state.search) parts.push(`matching "${state.search}"`);
  resultCount.textContent = parts.join(' ');
}

// 1 … 4 [5] 6 … 12
function pageList(page, totalPages) {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const out = [];
  pages.forEach((n, i) => {
    if (i > 0 && n - pages[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

function renderPagination({ page, totalPages }) {
  if (totalPages <= 1) {
    pagination.innerHTML = '';
    return;
  }

  const arrow = (label, icon, target, disabled) =>
    disabled
      ? `<span class="btn btn-small btn-ghost opacity-40" aria-disabled="true">${icon}${label}</span>`
      : `<a href="${esc(buildUrl({ page: target }))}" class="btn btn-small btn-secondary">${icon}${label}</a>`;

  const numbers = pageList(page, totalPages)
    .map((n) =>
      n === 'gap'
        ? `<span class="px-1 text-muted" aria-hidden="true">…</span>`
        : n === page
          ? `<span aria-current="page" class="flex h-9 min-w-9 items-center justify-center rounded-control bg-primary-500 px-2 text-sm font-bold text-white">${n}</span>`
          : `<a href="${esc(buildUrl({ page: n }))}" class="flex h-9 min-w-9 items-center justify-center rounded-control border border-border bg-surface px-2 text-sm font-semibold text-ink-2 transition hover:border-primary-500 hover:text-primary-600">${n}</a>`
    )
    .join('');

  pagination.className = 'mt-10 flex flex-wrap items-center justify-center gap-2';
  pagination.innerHTML = `${arrow('Previous', ICONS.arrowLeft('h-4 w-4'), page - 1, page <= 1)}
    <div class="flex items-center gap-1.5">${numbers}</div>
    ${arrow('Next', ICONS.arrowRight('h-4 w-4'), page + 1, page >= totalPages)}`;
}

function emptyState() {
  return `<div class="card col-span-full flex flex-col items-center gap-3 p-12 text-center">
    <span class="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-600">${ICONS.search('h-7 w-7')}</span>
    <p class="t-h3 text-ink">No products found</p>
    <p class="max-w-sm text-sm text-ink-2">We could not find anything for these filters. Try a different search or browse every category.</p>
    <a href="/shop" class="btn btn-primary mt-2">Clear filters</a>
  </div>`;
}

async function load() {
  sortSelect.value = state.sort;
  grid.innerHTML = productSkeletons(PER_PAGE);

  const query = new URLSearchParams({ page: state.page, limit: PER_PAGE, sort: state.sort });
  if (state.search) query.set('search', state.search);
  if (state.category) query.set('category', state.category);

  try {
    const [categoriesRes, productsRes] = await Promise.all([
      api('/api/categories'),
      api(`/api/products?${query}`),
    ]);

    const categories = categoriesRes.data.categories;
    const { products, pagination: info } = productsRes.data;

    // page number too high (for example ?page=99): go to the last page
    if (!products.length && info.total > 0 && state.page > info.totalPages) {
      window.location.replace(buildUrl({ page: info.totalPages }));
      return;
    }

    renderChips(categories);
    renderCount(info.total, categories);
    grid.innerHTML = products.length ? products.map(productCard).join('') : emptyState();
    renderPagination(info);
    revealAll(grid);
  } catch (err) {
    resultCount.textContent = '';
    grid.innerHTML = errorHtml('Could not load products. Please refresh the page.');
  }
}

sortSelect.addEventListener('change', () => {
  window.location.href = buildUrl({ sort: sortSelect.value, page: 1 });
});

load();

// Search box shown on phones: keeps the chosen category and sort order
const searchInput = document.getElementById('shop-search-input');
searchInput.value = state.search;
document.getElementById('shop-search').addEventListener('submit', (event) => {
  event.preventDefault();
  window.location.href = buildUrl({ search: searchInput.value.trim(), page: 1 });
});