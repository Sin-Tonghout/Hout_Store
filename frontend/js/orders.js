import { api } from "./api.js";
import { esc, formatPrice, formatDate, ICONS } from "./ui.js";
import { icon } from "./icons.js";

const CARD =
  "rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]";

const ORDER_BADGES = {
  pending: "badge-warning",
  processing: "badge-info",
  completed: "badge-success",
  cancelled: "badge-neutral",
  refunded: "badge-error",
};

const PAYMENT_BADGES = {
  pending: "badge-warning",
  success: "badge-success",
  failed: "badge-error",
  cancelled: "badge-neutral",
  refunded: "badge-error",
};

const badge = (map, value) =>
  `<span class="badge ${map[value] || "badge-neutral"} capitalize">${esc(value)}</span>`;

// An open order that has not been paid (or whose last payment did not go through)
const isPayable = (order) =>
  order.status === "pending" &&
  ["pending", "failed", "cancelled"].includes(order.payment_status);

const TH = "px-4 py-3";

function downloadCellHtml(download) {
  if (!download) return '<span class="text-xs text-muted">-</span>';

  if (download.expired) return '<span class="text-xs font-semibold text-error">Link expired</span>';
  if (download.limit_reached) return '<span class="text-xs font-semibold text-error">Limit reached</span>';

  return `<a href="/api/download/${download.token}" class="btn-sm btn-sm-green">Download</a>
    <p class="mt-1 text-xs text-muted">${download.downloads_used} / ${download.downloads_max} used</p>`;
}

function skeleton(rows = 4) {
  return `<div class="${CARD} divide-y divide-border" aria-busy="true">
    ${Array.from({ length: rows })
      .map(
        () => `<div class="flex animate-pulse items-center gap-4 p-4 motion-reduce:animate-none">
          <div class="h-4 w-28 rounded bg-surface-2"></div>
          <div class="h-4 w-24 rounded bg-surface-2"></div>
          <div class="ml-auto h-4 w-16 rounded bg-surface-2"></div>
          <div class="h-6 w-16 rounded-full bg-surface-2"></div>
        </div>`,
      )
      .join("")}
  </div>`;
}

function handleError(root, err) {
  if (err.status === 401) {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    return;
  }
  root.innerHTML = `<div class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700" role="alert">${icon("alert", "h-4 w-4 shrink-0")} ${esc(err.message)}</div>`;
}

// ---------- My Orders ----------

async function loadList(root) {
  root.innerHTML = skeleton();

  try {
    const { data } = await api("/api/orders");

    if (!data.orders.length) {
      root.innerHTML = `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">${ICONS.package("h-8 w-8")}</span>
        <p class="mt-5 text-xl font-extrabold text-ink">No orders yet</p>
        <p class="mt-1 text-sm text-ink-2">Your orders will appear here.</p>
        <a href="/shop" class="btn-primary mt-6 inline-flex items-center gap-2">Browse products ${icon("arrow", "h-4 w-4")}</a>
      </div>`;
      return;
    }

    root.innerHTML = `<div class="${CARD} overflow-x-auto">
      <table class="min-w-full text-sm">
        <thead class="border-b border-border bg-surface-2 text-left text-xs font-bold uppercase tracking-wider text-muted">
          <tr>
            <th class="${TH}">Order</th>
            <th class="${TH}">Date</th>
            <th class="${TH}">Items</th>
            <th class="${TH}">Total</th>
            <th class="${TH}">Payment</th>
            <th class="${TH}">Status</th>
            <th class="${TH}"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">${data.orders
          .map(
            (o) => `<tr class="transition hover:bg-surface-2/60">
              <td class="whitespace-nowrap px-4 py-3.5 font-bold text-ink">${esc(o.order_number)}</td>
              <td class="whitespace-nowrap px-4 py-3.5 text-ink-2">${esc(formatDate(o.created_at))}</td>
              <td class="px-4 py-3.5 text-ink-2">${o.item_count}</td>
              <td class="px-4 py-3.5 font-bold text-ink">${formatPrice(o.total)}</td>
              <td class="px-4 py-3.5">${badge(PAYMENT_BADGES, o.payment_status)}</td>
              <td class="px-4 py-3.5">${badge(ORDER_BADGES, o.status)}</td>
              <td class="px-4 py-3.5">
                <div class="flex justify-end gap-2 whitespace-nowrap">
                  ${isPayable(o) ? `<a href="/orders/${o.id}/pay" class="btn-sm btn-sm-green">Pay now</a>` : ""}
                  <a href="/orders/${o.id}" class="btn-sm btn-sm-indigo">View</a>
                </div>
              </td>
            </tr>`,
          )
          .join("")}</tbody>
      </table>
    </div>`;
  } catch (err) {
    handleError(root, err);
  }
}

// ---------- One order ----------

function banner(text) {
  return `<div class="mb-6 flex items-center gap-3 rounded-2xl border border-secondary-500/30 bg-secondary-50 p-4 text-sm font-bold text-secondary-600" role="status">
    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary-500 text-white">${icon("check", "h-4 w-4")}</span>
    ${text}
  </div>`;
}

async function loadDetail(root) {
  root.innerHTML = skeleton(3);

  const id = window.location.pathname.split("/").filter(Boolean).pop();
  const query = new URLSearchParams(window.location.search);
  const isNew = query.get("new") === "1";
  const paid = query.get("paid") === "1";

  try {
    const { data } = await api(`/api/orders/${encodeURIComponent(id)}`);
    const o = data.order;
    document.title = `${o.order_number} | Hout Store`;

    root.innerHTML = `
      ${isNew ? banner("Your order has been placed. Thank you!") : ""}
      ${paid ? banner("Payment successful. Your order is confirmed.") : ""}

      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm font-bold uppercase tracking-wider text-primary-600">Order</p>
          <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-ink">${esc(o.order_number)}</h1>
          <p class="mt-1 text-sm text-ink-2">Placed on ${esc(formatDate(o.created_at))}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${badge(ORDER_BADGES, o.status)}
          ${badge(PAYMENT_BADGES, o.payment_status)}
          ${o.payment_status === "success" ? `<a href="/orders/${o.id}/receipt" class="btn-sm btn-sm-indigo">View Receipt</a>` : ""}
        </div>
      </div>

      <div class="${CARD} mt-6 overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="border-b border-border bg-surface-2 text-left text-xs font-bold uppercase tracking-wider text-muted">
            <tr>
              <th class="${TH}">Product</th>
              <th class="${TH}">Price</th>
              <th class="${TH}">Qty</th>
              <th class="${TH}">Amount</th>
              <th class="${TH} text-right">Download</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">${o.items
            .map(
              (item) => `<tr>
                <td class="px-4 py-3.5 font-bold text-ink">${esc(item.product_name)}</td>
                <td class="px-4 py-3.5 text-ink-2">${formatPrice(item.price)}</td>
                <td class="px-4 py-3.5 text-ink-2">${item.quantity}</td>
                <td class="px-4 py-3.5 font-bold text-ink">${formatPrice(item.subtotal)}</td>
                <td class="px-4 py-3.5 text-right">${downloadCellHtml(item.download)}</td>
              </tr>`,
            )
            .join("")}</tbody>
        </table>
      </div>

      <dl class="${CARD} ml-auto mt-4 w-full max-w-xs space-y-2 p-5 text-sm">
        <div class="flex justify-between"><dt class="text-ink-2">Subtotal</dt><dd class="font-semibold text-ink">${formatPrice(o.subtotal)}</dd></div>
        <div class="flex justify-between"><dt class="text-ink-2">Discount</dt><dd class="font-semibold text-ink">${formatPrice(o.discount)}</dd></div>
        <div class="flex items-baseline justify-between border-t border-border pt-3 text-ink"><dt class="font-bold">Total</dt><dd class="text-2xl font-extrabold">${formatPrice(o.total)}</dd></div>
      </dl>

      ${
        isPayable(o)
          ? `<div class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm font-semibold text-warning">
              <span class="flex items-center gap-2">${icon("alert", "h-4 w-4 shrink-0")} ${o.payment_status === "pending" ? "This order is waiting for payment." : "The last payment did not go through. You can try again."}</span>
              <a href="/orders/${o.id}/pay" class="btn-primary">Pay now</a>
            </div>`
          : ""
      }

      ${
        o.payment_status === "success"
          ? `<div class="mt-6 flex items-center gap-2 rounded-2xl border border-secondary-500/30 bg-secondary-50 p-4 text-sm font-semibold text-secondary-600">${icon("check", "h-4 w-4 shrink-0")} Payment received. Use the Download buttons above to get your files.</div>`
          : ""
      }
    `;
  } catch (err) {
    if (err.status === 404) {
      root.innerHTML = `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
        <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">${icon("alert", "h-8 w-8")}</span>
        <p class="mt-5 text-xl font-extrabold text-ink">Order not found</p>
        <p class="mt-1 text-sm text-ink-2">It may belong to another account.</p>
        <a href="/orders" class="btn-primary mt-6 inline-flex items-center gap-2">Back to my orders</a>
      </div>`;
      return;
    }
    handleError(root, err);
  }
}

const listRoot = document.getElementById("orders-root");
const detailRoot = document.getElementById("order-root");

if (listRoot) loadList(listRoot);
if (detailRoot) loadDetail(detailRoot);