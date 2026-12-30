import { api } from "./api.js";
import { esc, formatPrice, formatDate, coverHtml } from "./ui.js";

const CARD = "rounded-xl border border-border bg-surface";
const isPayable = (o) => o.status === "pending" && ["pending", "failed", "cancelled"].includes(o.payment_status);
const isPaid = (o) => o.payment_status === "success";

function stateHtml(o) {
  if (isPayable(o)) return '<span class="font-bold text-accent-600">Unpaid</span>';
  if (isPaid(o)) return '<span class="font-bold text-secondary-600">Paid</span>';
  return `<span class="font-bold capitalize">${esc(o.status)}</span>`;
}

const thumb = (item, name) => `<div class="h-20 w-28 shrink-0 overflow-hidden rounded-lg" data-product="${item?.product_id ?? ""}">${coverHtml({ name }, true)}</div>`;

function downloadHtml(d) {
  if (!d) return "";
  if (d.expired) return '<span class="text-sm font-bold text-error">Link expired</span>';
  if (d.limit_reached) return '<span class="text-sm font-bold text-error">Limit reached</span>';
  return `<a href="/api/download/${d.token}" class="btn-primary w-32">Download</a>`;
}

// One row per order in the list
function rowHtml(o, items) {
  const first = items?.[0];
  const name = first ? first.product_name : o.order_number;
  const more = items && items.length > 1 ? ` + ${items.length - 1} more` : "";
  let button = `<a href="/orders/${o.id}" class="btn-secondary w-32">Details</a>`;
  if (isPayable(o)) button = `<a href="/orders/${o.id}/pay" class="btn-primary w-32">Pay now</a>`;
  else if (isPaid(o) && items?.length === 1 && downloadHtml(first.download)) button = downloadHtml(first.download);
  else if (isPaid(o)) button = `<a href="/orders/${o.id}" class="btn-primary w-32">Get files</a>`;

  return `<li class="${CARD} flex flex-wrap items-center gap-4 p-4">
    ${thumb(first, name)}
    <a href="/orders/${o.id}" class="min-w-0 flex-1">
      <span class="block font-bold text-ink">${esc(name)}${more}</span>
      <span class="block text-sm text-muted">${esc(formatDate(o.created_at))} &middot; ${formatPrice(o.total)} &middot; ${stateHtml(o)}</span>
    </a>
    <div class="ml-auto">${button}</div>
  </li>`;
}

async function fillCovers(root) {
  try {
    for (let page = 1; page <= 5; page++) {
      const { data } = await api(`/api/products?limit=48&page=${page}`);
      for (const product of data.products) {
        root.querySelectorAll(`[data-product="${product.id}"]`).forEach((box) => {
          box.innerHTML = coverHtml(product, true);
        });
      }
      if (page >= data.pagination.totalPages) break;
    }
  } catch {
    // keep the placeholders
  }
}

function showError(root, err) {
  if (err.status === 401) {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    return;
  }
  root.innerHTML = `<p class="p-6 text-center font-semibold text-error" role="alert">${esc(err.message)}</p>`;
}

async function loadList(root) {
  root.innerHTML = '<p class="text-muted">Loading...</p>';
  try {
    const { data } = await api("/api/orders");
    if (!data.orders.length) {
      root.innerHTML = '<p class="py-12 text-center text-muted">No orders yet. <a href="/shop" class="font-bold text-primary-600">Browse products</a></p>';
      return;
    }
    const items = new Map();
    const render = () => {
      root.innerHTML = `<ul class="space-y-3">${data.orders.map((o) => rowHtml(o, items.get(o.id))).join("")}</ul>`;
      fillCovers(root);
    };
    render();

    // Product names for the newest orders
    await Promise.all(data.orders.slice(0, 20).map(async (o) => {
      try {
        const res = await api(`/api/orders/${o.id}`);
        items.set(o.id, res.data.order.items);
      } catch {
        // this row keeps showing the order number
      }
    }));
    render();
  } catch (err) {
    showError(root, err);
  }
}

async function loadDetail(root) {
  root.innerHTML = '<p class="text-muted">Loading...</p>';
  const id = window.location.pathname.split("/").filter(Boolean).pop();
  try {
    const { data } = await api(`/api/orders/${encodeURIComponent(id)}`);
    const o = data.order;
    document.title = `${o.order_number} | Hout Store`;
    root.innerHTML = `
      <h1 class="mb-4 text-2xl font-extrabold text-ink">Order details</h1>
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <ul class="space-y-3">${o.items.map((item) => `
          <li class="${CARD} flex flex-wrap items-center gap-4 p-4">
            ${thumb(item, item.product_name)}
            <div class="min-w-0 flex-1">
              <p class="font-bold text-ink">${esc(item.product_name)}</p>
              <p class="text-sm text-muted">${formatPrice(item.price)} x ${item.quantity}</p>
            </div>
            <div class="ml-auto">${downloadHtml(item.download)}</div>
          </li>`).join("")}</ul>
        <aside class="${CARD} p-5">
          <p class="text-sm text-muted">${esc(o.order_number)} &middot; ${esc(formatDate(o.created_at))}</p>
          <p class="mt-1">${stateHtml(o)}</p>
          <p class="mt-3 text-3xl font-extrabold text-ink">${formatPrice(o.total)}</p>
          ${isPayable(o) ? `<a href="/orders/${o.id}/pay" class="btn-primary mt-4 w-full">Pay now</a>` : ""}
          ${isPaid(o) ? `<a href="/orders/${o.id}/receipt" class="btn-secondary mt-4 w-full">View receipt</a>` : ""}
        </aside>
      </div>`;
    fillCovers(root);
  } catch (err) {
    showError(root, err);
  }
}

const listRoot = document.getElementById("orders-root");
const detailRoot = document.getElementById("order-root");
if (listRoot) loadList(listRoot);
if (detailRoot) loadDetail(detailRoot);