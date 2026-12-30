import { api } from "./api.js";
import { getCurrentUser } from "./auth.js";
import { getCart } from "./cart.js";
import { esc, formatPrice } from "./ui.js";
import { icon } from "./icons.js";

const root = document.getElementById("checkout-root");

const CARD =
  "rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]";

const PLACE_LABEL = `${icon("lock", "h-4 w-4")} Place Order`;
const PLACING_LABEL = `<span class="animate-spin">${icon("spinner", "h-4 w-4")}</span> Placing order...`;

function goToLogin() {
  window.location.href = "/login?next=/checkout";
}

function stepperHtml() {
  const done = `<span class="flex h-8 w-8 items-center justify-center rounded-full bg-secondary-500 text-white">${icon("check", "h-4 w-4")}</span>`;
  const current = `<span class="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">2</span>`;
  const upcoming = `<span class="flex h-8 w-8 items-center justify-center rounded-full border-2 border-border bg-surface text-sm font-bold text-muted">3</span>`;

  return `<ol class="mb-8 flex items-center gap-3 text-sm font-semibold" aria-label="Checkout progress">
    <li class="flex items-center gap-2 text-ink-2">${done}<span class="hidden sm:inline">Cart</span></li>
    <li class="h-0.5 w-8 bg-secondary-500 sm:w-14" aria-hidden="true"></li>
    <li class="flex items-center gap-2 text-ink" aria-current="step">${current}<span class="hidden sm:inline">Payment</span></li>
    <li class="h-0.5 w-8 bg-border sm:w-14" aria-hidden="true"></li>
    <li class="flex items-center gap-2 text-muted">${upcoming}<span class="hidden sm:inline">Confirmation</span></li>
  </ol>`;
}

function emptyHtml() {
  return `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">${icon("cart", "h-8 w-8")}</span>
    <p class="mt-5 text-xl font-extrabold text-ink">Your cart is empty</p>
    <p class="mt-1 text-sm text-ink-2">Add a product before checking out.</p>
    <a href="/shop" class="btn-primary mt-6 inline-flex items-center gap-2">Browse products ${icon("arrow", "h-4 w-4")}</a>
  </div>`;
}

function paymentOption(value, title, text, iconName, checked = false) {
  return `<label class="flex cursor-pointer items-start gap-4 rounded-xl border-2 border-border p-4 transition hover:border-primary-500 focus-within:ring-4 focus-within:ring-primary-100 has-checked:border-primary-500 has-checked:bg-primary-50">
    <input type="radio" name="payment_method" value="${value}" ${checked ? "checked" : ""} class="mt-1.5 h-4 w-4 accent-primary-600" />
    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-600">${icon(iconName, "h-5 w-5")}</span>
    <span class="min-w-0">
      <span class="block font-bold text-ink">${title}</span>
      <span class="block text-sm text-ink-2">${text}</span>
    </span>
  </label>`;
}

function render(user, cart) {
  const s = cart.summary;

  root.innerHTML = `${stepperHtml()}
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
    <div class="min-w-0 space-y-6">

      <section class="${CARD} p-6">
        <h2 class="text-lg font-extrabold text-ink">Customer information</h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label class="form-label">Name</label>
            <input type="text" value="${esc(user.name)}" disabled class="form-input bg-surface-2 text-ink-2" />
          </div>
          <div>
            <label class="form-label">Email</label>
            <input type="text" value="${esc(user.email)}" disabled class="form-input bg-surface-2 text-ink-2" />
          </div>
        </div>
        <p class="mt-3 text-xs text-muted">Your order and downloads are saved to this account. Digital products need no shipping address.</p>
      </section>

      <section class="${CARD} p-6">
        <h2 class="text-lg font-extrabold text-ink">Payment method</h2>
        <div class="mt-4 space-y-3">
          ${paymentOption("demo", "Demo Payment", "A test payment used while the store is being built.", "card", true)}
          ${paymentOption("aba_payway", "ABA PayWay", "Pay securely with ABA PAY, KHQR or card.", "qr")}
        </div>
      </section>
    </div>

    <aside class="${CARD} h-fit p-6 lg:sticky lg:top-24">
      <h2 class="text-lg font-extrabold text-ink">Order summary</h2>
      <ul class="mt-4 divide-y divide-border text-sm">
        ${cart.items
          .map(
            (item) => `<li class="flex justify-between gap-3 py-3">
              <span class="min-w-0 text-ink-2">${esc(item.name)} <span class="text-muted">&times; ${item.quantity}</span></span>
              <span class="shrink-0 font-semibold text-ink">${formatPrice(item.subtotal)}</span>
            </li>`,
          )
          .join("")}
      </ul>
      <dl class="mt-2 space-y-2 border-t border-border pt-4 text-sm">
        <div class="flex justify-between"><dt class="text-ink-2">Subtotal</dt><dd class="font-semibold text-ink">${formatPrice(s.subtotal)}</dd></div>
        ${s.discount > 0 ? `<div class="flex justify-between"><dt class="text-ink-2">Discount</dt><dd class="font-semibold text-secondary-500">-${formatPrice(s.discount)}</dd></div>` : ""}
        <div class="flex items-baseline justify-between pt-2 text-ink"><dt class="font-bold">Total</dt><dd class="text-2xl font-extrabold">${formatPrice(s.total)}</dd></div>
      </dl>

      <div id="checkout-error" role="alert" class="mt-4 hidden rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"></div>

      <button id="place-order" type="button" class="btn-primary mt-5 flex w-full items-center justify-center gap-2">${PLACE_LABEL}</button>
      <a href="/cart" class="mt-3 block text-center text-sm font-semibold text-primary-600 transition hover:text-primary-700">Edit cart</a>
      <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">${icon("lock", "h-3.5 w-3.5")} Payments are verified by our server.</p>
    </aside>
  </div>`;

  const button = root.querySelector("#place-order");
  const errorBox = root.querySelector("#checkout-error");

  button.addEventListener("click", async () => {
    errorBox.classList.add("hidden");
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.innerHTML = PLACING_LABEL;

    try {
      const method = root.querySelector(
        'input[name="payment_method"]:checked',
      ).value;
      const { data } = await api("/api/orders", {
        method: "POST",
        body: { payment_method: method },
      });
      window.location.href =
        method === "aba_payway"
          ? `/orders/${data.order.id}/pay/aba`
          : `/orders/${data.order.id}/pay`;
    } catch (err) {
      if (err.status === 401) return goToLogin();

      errorBox.textContent = err.message;
      errorBox.classList.remove("hidden");
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.innerHTML = PLACE_LABEL;
    }
  });
}

function skeletonHtml() {
  return `<div class="grid animate-pulse gap-6 lg:grid-cols-[minmax(0,1fr)_380px]" aria-busy="true">
    <div class="space-y-6">
      <div class="${CARD} h-44 bg-surface-2"></div>
      <div class="${CARD} h-56 bg-surface-2"></div>
    </div>
    <div class="${CARD} h-72 bg-surface-2"></div>
  </div>`;
}

async function init() {
  root.innerHTML = skeletonHtml();

  const user = await getCurrentUser();
  if (!user) return goToLogin();

  try {
    const cart = await getCart();
    if (!cart.items.length) {
      root.innerHTML = emptyHtml();
      return;
    }
    render(user, cart);
  } catch (err) {
    root.innerHTML = `<div class="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">${icon("alert", "h-4 w-4 shrink-0")} Could not load checkout. Please refresh the page.</div>`;
  }
}

init();