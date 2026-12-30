import { api } from './api.js';
import { esc, formatPrice } from './ui.js';
import { icon } from './icons.js';

const root = document.getElementById('pay-root');

// /orders/12/pay  ->  ["orders", "12", "pay"]
const orderId = window.location.pathname.split('/').filter(Boolean)[1];

const CARD =
  'rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]';

const SPINNER = `<span class="animate-spin motion-reduce:animate-none">${icon('spinner', 'h-5 w-5')}</span>`;

const OUTCOMES = {
  success: {
    label: 'Simulate Success',
    busy: 'Confirming payment...',
    icon: 'check',
    cls: 'bg-success text-white hover:-translate-y-0.5 hover:shadow-lg',
  },
  failed: {
    label: 'Simulate Failed',
    busy: 'Failing payment...',
    icon: 'alert',
    cls: 'bg-error text-white hover:-translate-y-0.5 hover:shadow-lg',
  },
  cancelled: {
    label: 'Simulate Cancelled',
    busy: 'Cancelling...',
    icon: 'minus',
    cls: 'border-2 border-border bg-surface text-ink-2 hover:border-primary-500 hover:text-primary-600',
  },
};

function outcomeButton(key) {
  const o = OUTCOMES[key];
  return `<button type="button" data-outcome="${key}"
    class="flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none ${o.cls}">
    ${icon(o.icon, 'h-5 w-5')}<span>${o.label}</span>
  </button>`;
}

function message(title, text) {
  root.innerHTML = `<div class="${CARD} mx-auto max-w-lg border-dashed px-6 py-14 text-center">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">${icon('alert', 'h-8 w-8')}</span>
    <h1 class="mt-5 text-xl font-extrabold text-ink">${esc(title)}</h1>
    <p class="mt-1 text-sm text-ink-2">${esc(text)}</p>
    <a href="/orders" class="btn-primary mt-6 inline-flex items-center gap-2">Go to my orders ${icon('arrow', 'h-4 w-4')}</a>
  </div>`;
}

function skeleton() {
  return `<div class="grid animate-pulse gap-6 md:grid-cols-5" aria-busy="true">
    <div class="${CARD} h-80 bg-surface-2 md:col-span-3"></div>
    <div class="${CARD} h-64 bg-surface-2 md:col-span-2"></div>
  </div>`;
}

function render(order) {
  root.innerHTML = `
    <p class="text-sm font-bold uppercase tracking-wider text-accent-600">Payment</p>
    <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Complete your payment</h1>
    <p class="mt-2 text-ink-2">Order <span class="font-bold text-ink">${esc(order.order_number)}</span>. Finish the payment to confirm your order.</p>

    <div class="mt-8 grid gap-6 md:grid-cols-5">
      <section class="${CARD} p-6 md:col-span-3">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-600">${icon('card', 'h-6 w-6')}</span>
            <h2 class="text-lg font-extrabold text-ink">Demo payment</h2>
          </div>
          <span class="rounded-full bg-highlight-500 px-3 py-1 text-xs font-extrabold text-ink">Test mode</span>
        </div>
        <p class="mt-3 text-sm leading-6 text-ink-2">This is a test payment page. No real money is used. Choose what should happen:</p>

        <div id="pay-result" role="alert" class="mt-4 hidden rounded-xl border p-3 text-sm font-semibold"></div>

        <div class="mt-5 space-y-3">
          ${outcomeButton('success')}
          ${outcomeButton('failed')}
          ${outcomeButton('cancelled')}
        </div>

        <div class="mt-6 border-t border-border pt-5">
          <p class="text-sm text-ink-2">Want to pay with ABA PAY or KHQR instead?</p>
          <a href="/orders/${encodeURIComponent(orderId)}/pay/aba" class="btn-secondary mt-3 w-full">${icon('qr', 'h-5 w-5')} Pay with ABA PayWay</a>
        </div>
      </section>

      <aside class="${CARD} h-fit p-6 md:col-span-2 md:sticky md:top-24">
        <h2 class="text-lg font-extrabold text-ink">Order summary</h2>
        <ul class="mt-4 divide-y divide-border text-sm">
          ${order.items
            .map(
              (item) => `<li class="flex justify-between gap-3 py-3">
                <span class="min-w-0 text-ink-2">${esc(item.product_name)} <span class="text-muted">&times; ${item.quantity}</span></span>
                <span class="shrink-0 font-semibold text-ink">${formatPrice(item.subtotal)}</span>
              </li>`,
            )
            .join('')}
        </ul>
        <div class="mt-2 flex items-baseline justify-between border-t border-border pt-4 text-ink">
          <span class="font-bold">Total</span>
          <span class="text-2xl font-extrabold">${formatPrice(order.total)}</span>
        </div>
        <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">${icon('lock', 'h-3.5 w-3.5')} Payments are verified by our server.</p>
      </aside>
    </div>`;

  const resultBox = root.querySelector('#pay-result');

  function showResult(text, kind) {
    const styles = {
      error: 'border-error/20 bg-error/5 text-error',
      warning: 'border-warning/30 bg-warning/10 text-warning',
    };
    resultBox.className = `mt-4 rounded-xl border p-3 text-sm font-semibold ${styles[kind]}`;
    resultBox.textContent = text;
  }

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-outcome]');
    if (!button) return;

    const buttons = root.querySelectorAll('button[data-outcome]');
    const original = button.innerHTML;
    buttons.forEach((b) => (b.disabled = true));
    resultBox.classList.add('hidden');
    button.innerHTML = `${SPINNER}<span>${OUTCOMES[button.dataset.outcome].busy}</span>`;

    try {
      const { data } = await api('/api/payments/demo', {
        method: 'POST',
        body: { order_id: Number(orderId), outcome: button.dataset.outcome },
      });

      if (data.payment.status === 'success') {
        window.location.href = `/orders/${orderId}?paid=1`;
        return; // buttons stay disabled while the page changes
      }

      if (data.payment.status === 'failed') {
        showResult('Payment failed. Your order is still open, so you can try again.', 'error');
      } else {
        showResult('Payment cancelled. Your order is still waiting for payment.', 'warning');
      }
    } catch (err) {
      // 409 = already paid or no longer payable: the order page shows the real state
      if (err.status === 409) {
        window.location.href = `/orders/${orderId}`;
        return;
      }
      showResult(err.message, 'error');
    }

    button.innerHTML = original;
    buttons.forEach((b) => (b.disabled = false));
  });
}

async function init() {
  root.innerHTML = skeleton();

  try {
    const { data } = await api(`/api/orders/${encodeURIComponent(orderId)}`);
    const order = data.order;

    if (order.payment_status === 'success') {
      window.location.replace(`/orders/${order.id}`);
      return;
    }
    if (order.status !== 'pending') {
      message('This order can no longer be paid', `Its status is "${order.status}".`);
      return;
    }

    render(order);
  } catch (err) {
    if (err.status === 401) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    } else if (err.status === 404) {
      message('Order not found', 'It may belong to another account.');
    } else {
      message('Could not load this order', err.message);
    }
  }
}

init();