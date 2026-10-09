import { api } from './api.js';
import { esc, productCard, productSkeletons, errorHtml, ICONS, revealAll } from './ui.js';

const featuredGrid = document.getElementById('featured-grid');
const categoriesGrid = document.getElementById('categories-grid');

// One accent per tile, rotating through the brand colors
const TILE_TONES = [
  { icon: 'bg-primary-50 text-primary-600', hover: 'hover:border-primary-500' },
  { icon: 'bg-secondary-50 text-secondary-600', hover: 'hover:border-secondary-500' },
  { icon: 'bg-accent-50 text-accent-600', hover: 'hover:border-accent-500' },
  { icon: 'bg-highlight-500/20 text-ink', hover: 'hover:border-highlight-500' },
];

async function loadFeatured() {
  featuredGrid.innerHTML = productSkeletons(4);
  try {
    const { data } = await api('/api/products?featured=1&limit=4');
    featuredGrid.innerHTML = data.products.length
      ? data.products.map(productCard).join('')
      : `<div class="card col-span-full flex flex-col items-center gap-3 p-10 text-center">
          <span class="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-600">${ICONS.package('h-6 w-6')}</span>
          <p class="font-bold text-ink">No featured products yet</p>
          <p class="text-sm text-ink-2">Browse the full shop to see everything we have.</p>
          <a href="/shop" class="btn btn-primary btn-small">Open shop ${ICONS.arrowRight('h-4 w-4')}</a>
        </div>`;
    revealAll(featuredGrid);
  } catch (err) {
    featuredGrid.innerHTML = errorHtml('Could not load featured products.');
  }
}

async function loadCategories() {
  try {
    const { data } = await api('/api/categories');
    categoriesGrid.innerHTML = data.categories
      .map((c, i) => {
        const tone = TILE_TONES[i % TILE_TONES.length];
        const count = Number(c.product_count) || 0;
        return `<div class="h-full" data-reveal>
          <a href="/shop?category=${encodeURIComponent(c.slug)}"
            class="card card-hover group flex h-full flex-col gap-4 border-2 p-5 transition-colors ${tone.hover}">
            <span class="flex h-11 w-11 items-center justify-center rounded-control ${tone.icon}">${ICONS.package('h-5 w-5')}</span>
            <div class="flex items-end justify-between gap-2">
              <div>
                <span class="block font-bold text-ink">${esc(c.name)}</span>
                <span class="block text-xs font-medium text-muted">${count} product${count === 1 ? '' : 's'}</span>
              </div>
              <span class="text-muted transition duration-300 group-hover:translate-x-1 group-hover:text-primary-600">${ICONS.arrowRight('h-5 w-5')}</span>
            </div>
          </a>
        </div>`;
      })
      .join('');
    revealAll(categoriesGrid);
  } catch (err) {
    categoriesGrid.innerHTML = errorHtml('Could not load categories.');
  }
}

loadFeatured();
loadCategories();