import { api } from './api.js';
import { esc, formatPrice, coverHtml, toast } from './ui.js';
import { icon } from './icons.js';

const MAX_QUANTITY = 10;

// Tells the navbar to update its cart number
function announce(cart) {
  window.dispatchEvent(new CustomEvent('cart:changed', { detail: { count: cart.summary.count } }));
  return cart;
}

export async function getCart() {
  const { data } = await api('/api/cart');
  return announce(data.cart);
}

export async function addToCart(productId, quantity = 1) {
  const { data } = await api('/api/cart', {
    method: 'POST',
    body: { product_id: productId, quantity },
  });
  return announce(data.cart);
}

export async function updateQuantity(productId, quantity) {
  const { data } = await api(`/api/cart/${productId}`, {
    method: 'PUT',
    body: { quantity },
  });
  return announce(data.cart);
}

export async function removeFromCart(productId) {
  const { data } = await api(`/api/cart/${productId}`, { method: 'DELETE' });
  return announce(data.cart);
}

// ---------- Cart page ----------

const CARD = 'rounded-2xl border border-border bg-surface';
const STEP_BTN =
  'flex h-9 w-9 items-center justify-center text-ink-2 transition hover:bg-primary-50 hover:text-primary-600 active:scale-90 disabled:pointer-events-none disabled:opacity-40';

function skeletonHtml() {
  return `<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]" aria-busy="true">
    <div class="${CARD} min-w-0 divide-y divide-border">
      ${[1, 2, 3]
        .map(
          () => `<div class="flex animate-pulse gap-4 p-5">
            <div class="h-24 w-28 shrink-0 rounded-xl bg-surface-2"></div>
            <div class="flex-1 space-y-3 py-1">
              <div class="h-4 w-2/3 rounded bg-surface-2"></div>
              <div class="h-3 w-1/4 rounded bg-surface-2"></div>
              <div class="h-3 w-1/3 rounded bg-surface-2"></div>
            </div>
          </div>`,
        )
        .join('')}
    </div>
    <div class="${CARD} h-56 animate-pulse bg-surface-2"></div>
  </div>`;
}

function itemHtml(item) {
  const url = `/product/${encodeURIComponent(item.slug)}`;
  const cover = coverHtml({ id: item.product_id, name: item.name, cover_image: item.cover_image });

  return `<li class="flex gap-4 p-4 sm:p-5">
    <a href="${url}" class="block h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-surface-2">${cover}</a>
    <div class="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div class="min-w-0">
        <a href="${url}" class="line-clamp-2 font-bold text-ink transition hover:text-primary-600">${esc(item.name)}</a>
        ${
          item.category_name
            ? `<span class="mt-1.5 inline-block rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-700">${esc(item.category_name)}</span>`
            : ''
        }
        <p class="mt-1.5 text-sm text-muted">${formatPrice(item.price)} each</p>
      </div>

      <div class="flex items-center gap-3 sm:gap-5">
        <div class="flex items-center overflow-hidden rounded-xl border-2 border-border">
          <button type="button" data-action="dec" data-id="${item.product_id}" ${item.quantity <= 1 ? 'disabled' : ''}
            class="${STEP_BTN}" aria-label="Decrease quantity">${icon('minus', 'h-4 w-4')}</button>
          <span class="min-w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">${item.quantity}</span>
          <button type="button" data-action="inc" data-id="${item.product_id}" ${item.quantity >= MAX_QUANTITY ? 'disabled' : ''}
            class="${STEP_BTN}" aria-label="Increase quantity">${icon('plus', 'h-4 w-4')}</button>
        </div>

        <p class="w-20 text-right font-extrabold text-ink">${formatPrice(item.subtotal)}</p>

        <button type="button" data-action="remove" data-id="${item.product_id}"
          class="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-red-50 hover:text-red-600 active:scale-90"
          aria-label="Remove ${esc(item.name)}">${icon('trash', 'h-[18px] w-[18px]')}</button>
      </div>
    </div>
  </li>`;
}

function summaryHtml(cart) {
  const s = cart.summary;
  return `<aside class="${CARD} h-fit p-6 shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)] lg:sticky lg:top-24">
    <h2 class="text-lg font-extrabold text-ink">Order summary</h2>
    <dl class="mt-5 space-y-3 text-sm">
      <div class="flex justify-between"><dt class="text-ink-2">Items</dt><dd class="font-semibold text-ink">${s.count}</dd></div>
      <div class="flex justify-between"><dt class="text-ink-2">Subtotal</dt><dd class="font-semibold text-ink">${formatPrice(s.subtotal)}</dd></div>
      ${
        s.discount > 0
          ? `<div class="flex justify-between"><dt class="text-ink-2">Discount</dt><dd class="font-semibold text-secondary-500">-${formatPrice(s.discount)}</dd></div>`
          : ''
      }
      <div class="flex items-baseline justify-between border-t border-border pt-4 text-ink"><dt class="font-bold">Total</dt><dd class="text-2xl font-extrabold">${formatPrice(s.total)}</dd></div>
    </dl>
    <a href="/checkout" class="btn-primary mt-6 flex w-full items-center justify-center gap-2">
      Proceed to Checkout ${icon('arrow', 'h-4 w-4')}
    </a>
    <a href="/shop" class="mt-3 block text-center text-sm font-semibold text-primary-600 transition hover:text-primary-700">Continue shopping</a>
    <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">${icon('lock', 'h-3.5 w-3.5')} Secure checkout. Instant download.</p>
  </aside>`;
}

function emptyHtml() {
  return `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">${icon('cart', 'h-8 w-8')}</span>
    <p class="mt-5 text-xl font-extrabold text-ink">Your cart is empty</p>
    <p class="mt-1 text-sm text-ink-2">Find something useful in the shop.</p>
    <a href="/shop" class="btn-primary mt-6 inline-flex items-center gap-2">Browse products ${icon('arrow', 'h-4 w-4')}</a>
  </div>`;
}

function renderCart(root, cart) {
  if (!cart.items.length) {
    root.innerHTML = emptyHtml();
    return;
  }

  const notice =
    cart.removed > 0
      ? `<div class="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">${icon('alert', 'h-4 w-4 shrink-0')} Some items were removed because they are no longer available.</div>`
      : '';

  root.innerHTML = `${notice}<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
    <ul class="${CARD} min-w-0 divide-y divide-border shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]">
      ${cart.items.map(itemHtml).join('')}
    </ul>
    ${summaryHtml(cart)}
  </div>`;
}

async function initCartPage() {
  const root = document.getElementById('cart-root');
  root.innerHTML = skeletonHtml();

  let cart;
  try {
    cart = await getCart();
    renderCart(root, cart);
  } catch (err) {
    root.innerHTML = `<div class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">${icon('alert', 'h-4 w-4 shrink-0')} Could not load your cart. Please refresh the page.</div>`;
    return;
  }

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = Number(button.dataset.id);
    const item = cart.items.find((entry) => entry.product_id === id);
    if (!item) return;

    button.disabled = true;
    try {
      if (button.dataset.action === 'remove') {
        cart = await removeFromCart(id);
        toast('Item removed');
      } else {
        const change = button.dataset.action === 'inc' ? 1 : -1;
        cart = await updateQuantity(id, item.quantity + change);
      }
      renderCart(root, cart);
    } catch (err) {
      toast(err.message, 3500, 'error');
      button.disabled = false;
    }
  });
}

if (document.getElementById('cart-root')) initCartPage();