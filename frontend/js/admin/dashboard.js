import { api } from '../api.js';
import { esc, formatPrice, formatDate, revealAll } from '../ui.js';

const $ = (id) => document.getElementById(id);
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Based on the time on the admin's own device
function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function todayText() {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const ORDER_BADGES = {
  pending: 'badge-warning',
  processing: 'badge-info',
  completed: 'badge-success',
  cancelled: 'badge-neutral',
  refunded: 'badge-error',
};

const PAYMENT_BADGES = {
  pending: 'badge-warning',
  success: 'badge-success',
  failed: 'badge-error',
  cancelled: 'badge-neutral',
  refunded: 'badge-error',
};

const METHOD_LABELS = { demo: 'Demo payment', aba_payway: 'ABA PayWay' };

const badge = (map, value) =>
  `<span class="badge capitalize ${map[value] || 'badge-neutral'}">${esc(value)}</span>`;

const emptyText = (text) => `<p class="py-8 text-center text-sm text-muted">${esc(text)}</p>`;

const icon = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5" aria-hidden="true">${body}</svg>`;

const STAT_ICONS = {
  sales: icon('<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'),
  orders: icon('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  customers: icon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  products: icon('<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'),
};

// Count-up using requestAnimationFrame (skipped with reduced motion)
function countUp(el, to, format, duration = 800) {
  if (reduceMotion() || !Number.isFinite(to) || to === 0) {
    el.textContent = format(to);
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = format(to * eased);
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = format(to);
  };
  requestAnimationFrame(tick);
}

function statSkeletons() {
  $('stats').innerHTML = Array.from({ length: 4 })
    .map(
      () => `<div class="card p-5">
        <div class="skeleton h-10 w-10"></div>
        <div class="skeleton mt-4 h-3 w-1/3"></div>
        <div class="skeleton mt-3 h-8 w-1/2"></div>
        <div class="skeleton mt-3 h-3 w-1/4"></div>
      </div>`
    )
    .join('');
}

function renderStats(s) {
  const int = (n) => String(Math.round(n));
  const cards = [
    { label: 'Total Sales', raw: Number(s.total_sales), format: formatPrice, note: 'Paid orders only', icon: STAT_ICONS.sales, tone: 'bg-success/10 text-success' },
    { label: 'Orders', raw: Number(s.total_orders), format: int, note: `${s.pending_orders} pending`, icon: STAT_ICONS.orders, tone: 'bg-primary-50 text-primary-600' },
    { label: 'Customers', raw: Number(s.customers), format: int, note: 'Registered accounts', icon: STAT_ICONS.customers, tone: 'bg-secondary-50 text-secondary-600' },
    { label: 'Products', raw: Number(s.products), format: int, note: `${s.published_products} published`, icon: STAT_ICONS.products, tone: 'bg-accent-50 text-accent-600' },
  ];

  $('stats').innerHTML = cards
    .map(
      (c) => `<div class="card card-hover p-5">
        <span class="flex h-10 w-10 items-center justify-center rounded-control ${c.tone}">${c.icon}</span>
        <p class="t-caption mt-4">${esc(c.label)}</p>
        <p class="mt-1 text-3xl font-extrabold tracking-tight text-ink" data-count>0</p>
        <p class="mt-1 text-xs font-medium text-muted">${esc(c.note)}</p>
      </div>`
    )
    .join('');

  $('stats')
    .querySelectorAll('[data-count]')
    .forEach((el, i) => countUp(el, cards[i].raw, cards[i].format));
}

function renderChart(days) {
  const max = Math.max(...days.map((d) => d.total), 0);
  const total = days.reduce((sum, d) => sum + d.total, 0);
  $('chart-total').textContent = formatPrice(total);

  $('chart').innerHTML = days
    .map((d) => {
      const label = new Date(`${d.day}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
      const height = max > 0 ? Math.max(4, Math.round((d.total / max) * 120)) : 4;
      const hasSales = d.total > 0;
      return `<div class="group flex h-full flex-1 flex-col items-center justify-end gap-1" title="${esc(label)}: ${esc(formatPrice(d.total))}">
        <span class="text-xs font-semibold text-ink-2">${hasSales ? esc(formatPrice(d.total)) : ''}</span>
        <div class="w-full max-w-10 origin-bottom rounded-t-md transition-[transform,background-color] duration-500 ease-out ${hasSales ? 'bg-primary-500 group-hover:bg-primary-700' : 'bg-surface-2'}" data-height="${height}"></div>
        <span class="text-xs font-semibold text-muted">${esc(label)}</span>
      </div>`;
    })
    .join('');

  const bars = $('chart').querySelectorAll('[data-height]');
  bars.forEach((bar, i) => {
    bar.style.height = `${bar.dataset.height}px`;
    if (reduceMotion()) return;
    bar.style.transform = 'scaleY(0)';
    bar.style.transitionDelay = `${i * 60}ms`;
  });
  if (!reduceMotion()) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => bars.forEach((bar) => (bar.style.transform = 'scaleY(1)')))
    );
  }
}

function renderTopProducts(products) {
  if (!products.length) {
    $('top-products').innerHTML = emptyText('No sales yet');
    return;
  }
  $('top-products').innerHTML = `<ol class="divide-y divide-border">${products
    .map(
      (p, index) => `<li class="flex items-center gap-3 py-2.5">
        <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${index === 0 ? 'bg-highlight-500 text-ink' : 'bg-primary-50 text-primary-600'} text-xs font-extrabold">${index + 1}</span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-ink">${esc(p.product_name)}</p>
          <p class="text-xs text-muted">${p.sold} sold</p>
        </div>
        <span class="text-sm font-bold text-ink">${formatPrice(p.revenue)}</span>
      </li>`
    )
    .join('')}</ol>`;
}

const TH = 'py-2 pr-4';

function renderRecentOrders(orders) {
  if (!orders.length) {
    $('recent-orders').innerHTML = emptyText('No orders yet. They will appear here after customers check out.');
    return;
  }
  $('recent-orders').innerHTML = `<table class="min-w-full text-sm">
    <thead class="t-caption text-left">
      <tr>
        <th class="${TH}">Order</th>
        <th class="${TH}">Customer</th>
        <th class="${TH}">Total</th>
        <th class="${TH}">Payment</th>
        <th class="${TH}">Status</th>
        <th class="py-2">Date</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-border">${orders
      .map(
        (o) => `<tr class="transition-colors hover:bg-surface-2/60">
          <td class="whitespace-nowrap py-2.5 pr-4 font-semibold text-ink">${esc(o.order_number)}</td>
          <td class="py-2.5 pr-4 text-ink-2">${esc(o.customer_name)}</td>
          <td class="py-2.5 pr-4 font-semibold text-ink">${formatPrice(o.total)}</td>
          <td class="py-2.5 pr-4">${badge(PAYMENT_BADGES, o.payment_status)}</td>
          <td class="py-2.5 pr-4">${badge(ORDER_BADGES, o.status)}</td>
          <td class="whitespace-nowrap py-2.5 text-muted">${esc(formatDate(o.created_at))}</td>
        </tr>`
      )
      .join('')}</tbody>
  </table>`;
}

function renderPayments(payments) {
  if (!payments.length) {
    $('recent-payments').innerHTML = emptyText('No payments yet');
    return;
  }
  $('recent-payments').innerHTML = `<ul class="divide-y divide-border">${payments
    .map(
      (p) => `<li class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-ink">${esc(METHOD_LABELS[p.payment_method] || p.payment_method)}</p>
          <p class="text-xs text-muted">${esc(p.order_number)} &middot; ${esc(formatDate(p.created_at))}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span class="text-sm font-bold text-ink">${formatPrice(p.amount)}</span>
          ${badge(PAYMENT_BADGES, p.status)}
        </div>
      </li>`
    )
    .join('')}</ul>`;
}

function renderCustomers(customers) {
  if (!customers.length) {
    $('recent-customers').innerHTML = emptyText('No customers yet');
    return;
  }
  $('recent-customers').innerHTML = `<table class="min-w-full text-sm">
    <thead class="t-caption text-left">
      <tr>
        <th class="${TH}">Name</th>
        <th class="${TH}">Email</th>
        <th class="py-2">Joined</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-border">${customers
      .map(
        (c) => `<tr class="transition-colors hover:bg-surface-2/60">
          <td class="py-2.5 pr-4 font-semibold text-ink">${esc(c.name)}</td>
          <td class="py-2.5 pr-4 text-ink-2">${esc(c.email)}</td>
          <td class="whitespace-nowrap py-2.5 text-muted">${esc(formatDate(c.created_at))}</td>
        </tr>`
      )
      .join('')}</tbody>
  </table>`;
}

function renderProductsOverview(s) {
  const rows = [
    { label: 'Published', count: s.published_products, color: 'bg-success' },
    { label: 'Draft', count: s.draft_products, color: 'bg-highlight-500' },
    { label: 'Archived', count: s.archived_products, color: 'bg-muted' },
  ];

  $('products-overview').innerHTML = rows
    .map((r) => {
      const percent = s.products > 0 ? Math.round((r.count / s.products) * 100) : 0;
      return `<div>
        <div class="flex justify-between text-sm">
          <span class="font-semibold text-ink-2">${r.label}</span>
          <span class="font-medium text-muted">${r.count}</span>
        </div>
        <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
          <div class="h-2 origin-left rounded-full transition-transform duration-700 ease-out ${r.color}" data-width="${percent}"></div>
        </div>
      </div>`;
    })
    .join('');

  const bars = $('products-overview').querySelectorAll('[data-width]');
  bars.forEach((bar, i) => {
    bar.style.width = `${bar.dataset.width}%`;
    if (reduceMotion()) return;
    bar.style.transform = 'scaleX(0)';
    bar.style.transitionDelay = `${i * 80}ms`;
  });
  if (!reduceMotion()) {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => bars.forEach((bar) => (bar.style.transform = 'scaleX(1)')))
    );
  }
}

async function load() {
  revealAll();
  statSkeletons();
  try {
    const { data } = await api('/api/admin/dashboard');
    $('greeting').textContent = `${greetingFor()}, ${data.admin.name}`;
    $('welcome').textContent = `${todayText()}. Here is how the store is doing.`;
    renderStats(data.stats);
    renderChart(data.salesByDay);
    renderTopProducts(data.topProducts);
    renderRecentOrders(data.recentOrders);
    renderPayments(data.recentPayments);
    renderCustomers(data.recentCustomers);
    renderProductsOverview(data.stats);
  } catch (err) {
    $('stats').innerHTML = '';
    $('welcome').textContent = '';
    const box = $('dash-error');
    box.textContent = err.message;
    box.classList.remove('hidden');
  }
}

load();