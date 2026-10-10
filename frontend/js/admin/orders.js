import { api } from '../api.js';
import { esc, formatPrice, formatDate, toast } from '../ui.js';

const CARD =
  'rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]';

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
  `<span class="badge ${map[value] || 'badge-neutral'} capitalize">${esc(value)}</span>`;

// Same rule as the server: only unpaid, open orders can be cancelled
const canCancel = (order) =>
  ['pending', 'processing'].includes(order.status) && order.payment_status !== 'success';

const canComplete = (order) =>
  order.payment_status === 'success' && ['pending', 'processing'].includes(order.status);

const canRefund = (order) => order.status === 'completed' && order.payment_status === 'success';

async function orderAction(order, action, confirmText, doneText) {
  if (!window.confirm(confirmText)) return false;
  try {
    await api(`/api/admin/orders/${order.id}/${action}`, { method: 'PATCH' });
    toast(doneText);
    return true;
  } catch (err) {
    toast(err.message, 3500, 'error');
    return false;
  }
}

const cancelOrder = (order) =>
  orderAction(
    order,
    'cancel',
    `Cancel order ${order.order_number}? The customer will no longer be able to pay for it.`,
    'Order cancelled'
  );

// ---------- Orders list ----------

function initList(rows) {
  const PER_PAGE = 10;
  const state = { search: '', status: '', payment: '', page: 1 };

  const pagination = document.getElementById('pagination');
  const searchInput = document.getElementById('filter-search');
  const statusSelect = document.getElementById('filter-status');
  const paymentSelect = document.getElementById('filter-payment');

  let currentOrders = [];

  const messageRow = (text) =>
    `<tr><td colspan="7" class="px-4 py-12 text-center text-sm font-semibold text-muted">${esc(text)}</td></tr>`;

  function skeletonRows(count = 5) {
    return Array.from({ length: count })
      .map(
        () => `<tr aria-hidden="true">
          <td class="px-4 py-3.5"><div class="skeleton h-3.5 w-24"></div></td>
          <td class="px-4 py-3.5"><div class="space-y-2"><div class="skeleton h-3.5 w-28"></div><div class="skeleton h-3 w-36"></div></div></td>
          <td class="px-4 py-3.5"><div class="skeleton h-3.5 w-12"></div></td>
          <td class="px-4 py-3.5"><div class="skeleton h-5 w-16 rounded-full"></div></td>
          <td class="px-4 py-3.5"><div class="skeleton h-5 w-16 rounded-full"></div></td>
          <td class="px-4 py-3.5"><div class="skeleton h-3.5 w-28"></div></td>
          <td class="px-4 py-3.5"><div class="ml-auto skeleton h-7 w-24"></div></td>
        </tr>`
      )
      .join('');
  }

  function rowHtml(o) {
    return `<tr class="transition hover:bg-surface-2/60">
      <td class="whitespace-nowrap px-4 py-3.5 font-bold text-ink">${esc(o.order_number)}</td>
      <td class="px-4 py-3.5">
        <p class="font-semibold text-ink">${esc(o.customer_name)}</p>
        <p class="text-xs text-muted">${esc(o.customer_email)}</p>
      </td>
      <td class="px-4 py-3.5 font-bold text-ink">${formatPrice(o.total)}</td>
      <td class="px-4 py-3.5">${badge(PAYMENT_BADGES, o.payment_status)}</td>
      <td class="px-4 py-3.5">${badge(ORDER_BADGES, o.status)}</td>
      <td class="whitespace-nowrap px-4 py-3.5 text-ink-2">${esc(formatDate(o.created_at))}</td>
      <td class="px-4 py-3.5">
        <div class="flex justify-end gap-2 whitespace-nowrap">
          <a href="/admin/orders/${o.id}" class="btn-sm btn-sm-indigo">View</a>
          ${canCancel(o) ? `<button type="button" data-action="cancel" data-id="${o.id}" class="btn-sm btn-sm-red">Cancel</button>` : ''}
        </div>
      </td>
    </tr>`;
  }

  function renderPagination({ page, totalPages, total }) {
    if (totalPages <= 1) {
      pagination.innerHTML = `<span class="text-sm font-semibold text-muted">${total} order${total === 1 ? '' : 's'}</span>`;
      return;
    }
    const button = (label, target, disabled) =>
      `<button type="button" data-page="${target}" ${disabled ? 'disabled' : ''}
        class="btn btn-small btn-secondary">${label}</button>`;

    pagination.innerHTML = `${button('Previous', page - 1, page <= 1)}
      <span class="text-sm font-semibold text-ink-2">Page ${page} of ${totalPages}</span>
      ${button('Next', page + 1, page >= totalPages)}`;
  }

  async function load() {
    rows.innerHTML = skeletonRows();

    const query = new URLSearchParams({ page: state.page, limit: PER_PAGE });
    if (state.search) query.set('search', state.search);
    if (state.status) query.set('status', state.status);
    if (state.payment) query.set('payment_status', state.payment);

    try {
      const { data } = await api(`/api/admin/orders?${query}`);
      currentOrders = data.orders;
      rows.innerHTML = data.orders.length
        ? data.orders.map(rowHtml).join('')
        : messageRow('No orders found');
      renderPagination(data.pagination);
    } catch (err) {
      rows.innerHTML = messageRow(err.message);
    }
  }

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search = searchInput.value.trim();
      state.page = 1;
      load();
    }, 300);
  });
  statusSelect.addEventListener('change', () => {
    state.status = statusSelect.value;
    state.page = 1;
    load();
  });
  paymentSelect.addEventListener('change', () => {
    state.payment = paymentSelect.value;
    state.page = 1;
    load();
  });

  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    load();
  });

  rows.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action="cancel"]');
    if (!button) return;

    const order = currentOrders.find((o) => o.id === Number(button.dataset.id));
    if (order && (await cancelOrder(order))) load();
  });

  load();
}

// ---------- One order ----------

async function initDetail(root) {
  root.innerHTML = `<div class="grid animate-pulse gap-6 lg:grid-cols-3 motion-reduce:animate-none" aria-busy="true">
    <div class="${CARD} h-72 bg-surface-2 lg:col-span-2"></div>
    <div class="${CARD} h-72 bg-surface-2"></div>
  </div>`;

  const id = window.location.pathname.split('/').filter(Boolean).pop();

  async function load() {
    try {
      const { data } = await api(`/api/admin/orders/${encodeURIComponent(id)}`);
      render(data.order);
    } catch (err) {
      root.innerHTML = `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
        <p class="text-xl font-extrabold text-ink">${esc(err.status === 404 ? 'Order not found' : err.message)}</p>
        <a href="/admin/orders" class="btn-primary mt-6 inline-flex">Back to orders</a>
      </div>`;
    }
  }

  function paymentsHtml(payments) {
    if (!payments.length) {
      return '<p class="mt-3 text-sm text-ink-2">No payment has been made for this order yet.</p>';
    }
    return `<ul class="mt-3 divide-y divide-border">${payments
      .map(
        (p) => `<li class="flex items-center justify-between gap-3 py-3 text-sm">
          <div class="min-w-0">
            <p class="font-bold text-ink">${esc(METHOD_LABELS[p.payment_method] || p.payment_method)}</p>
            <p class="truncate text-xs text-muted">${p.transaction_id ? esc(p.transaction_id) + ' &middot; ' : ''}${esc(formatDate(p.paid_at || p.created_at))}</p>
          </div>
          <div class="flex shrink-0 flex-col items-end gap-1">
            <span class="font-bold text-ink">${formatPrice(p.amount)}</span>
            ${badge(PAYMENT_BADGES, p.status)}
          </div>
        </li>`
      )
      .join('')}</ul>`;
  }

  function render(o) {
    document.title = `${o.order_number} | Admin`;

    root.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm font-bold uppercase tracking-wider text-primary-600">Order</p>
          <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-ink">${esc(o.order_number)}</h1>
          <p class="mt-1 text-sm text-ink-2">Placed on ${esc(formatDate(o.created_at))}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${badge(ORDER_BADGES, o.status)}
          ${badge(PAYMENT_BADGES, o.payment_status)}
          ${o.payment_status === 'success' ? `<a href="/admin/orders/${o.id}/receipt" class="btn-sm btn-sm-indigo">Receipt</a>` : ''}
          ${canComplete(o) ? '<button type="button" id="complete-order" class="btn-sm btn-sm-green">Mark completed</button>' : ''}
          ${canRefund(o) ? '<button type="button" id="refund-order" class="btn-sm btn-sm-gray">Refund</button>' : ''}
          ${canCancel(o) ? '<button type="button" id="cancel-order" class="btn-sm btn-sm-red">Cancel order</button>' : ''}
        </div>
      </div>

      <div class="mt-6 grid gap-6 lg:grid-cols-3">
        <div class="min-w-0 space-y-6 lg:col-span-2">
          <div class="${CARD} overflow-x-auto">
            <table class="min-w-full text-sm">
              <thead class="border-b border-border bg-surface-2 text-left text-xs font-bold uppercase tracking-wider text-muted">
                <tr>
                  <th class="px-4 py-3">Product</th>
                  <th class="px-4 py-3">Price</th>
                  <th class="px-4 py-3">Qty</th>
                  <th class="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">${o.items
                .map(
                  (item) => `<tr>
                    <td class="px-4 py-3.5 font-bold text-ink">${esc(item.product_name)}</td>
                    <td class="px-4 py-3.5 text-ink-2">${formatPrice(item.price)}</td>
                    <td class="px-4 py-3.5 text-ink-2">${item.quantity}</td>
                    <td class="px-4 py-3.5 text-right font-bold text-ink">${formatPrice(item.subtotal)}</td>
                  </tr>`
                )
                .join('')}</tbody>
            </table>
          </div>

          <dl class="${CARD} ml-auto w-full max-w-xs space-y-2 p-5 text-sm">
            <div class="flex justify-between"><dt class="text-ink-2">Subtotal</dt><dd class="font-semibold text-ink">${formatPrice(o.subtotal)}</dd></div>
            <div class="flex justify-between"><dt class="text-ink-2">Discount</dt><dd class="font-semibold text-ink">${formatPrice(o.discount)}</dd></div>
            <div class="flex items-baseline justify-between border-t border-border pt-3 text-ink"><dt class="font-bold">Total</dt><dd class="text-2xl font-extrabold">${formatPrice(o.total)}</dd></div>
          </dl>
        </div>

        <div class="min-w-0 space-y-6">
          <section class="${CARD} p-5">
            <h2 class="text-lg font-extrabold text-ink">Customer</h2>
            <p class="mt-3 text-sm font-bold text-ink">${esc(o.customer_name)}</p>
            <p class="text-sm text-ink-2">${esc(o.customer_email)}</p>
          </section>

          <section class="${CARD} p-5">
            <h2 class="text-lg font-extrabold text-ink">Payments</h2>
            ${paymentsHtml(o.payments)}
          </section>
        </div>
      </div>`;

    const actions = [
      ['#cancel-order', () => cancelOrder(o)],
      [
        '#complete-order', // NEW
        () =>
          orderAction(
            o,
            'complete',
            `Mark order ${o.order_number} as completed?`,
            'Order marked as completed'
          ),
      ],
      [
        '#refund-order', // NEW
        () =>
          orderAction(
            o,
            'refund',
            `Refund order ${o.order_number}? This updates the store records. Sending the money back is done in the payment provider.`,
            'Order refunded'
          ),
      ],
    ];

    actions.forEach(([selector, run]) => {
      const button = root.querySelector(selector);
      if (button) {
        button.addEventListener('click', async () => {
          if (await run()) load();
        });
      }
    });
  }

  load();
}

const listRows = document.getElementById('order-rows');
const detailRoot = document.getElementById('order-detail-root');

if (listRows) initList(listRows);
if (detailRoot) initDetail(detailRoot);