import { api } from './api.js';
import { esc } from './ui.js';
import { icon } from './icons.js';

const orderId = window.location.pathname.split('/').filter(Boolean)[1];
const root = document.getElementById('pay-aba-return-root');

const CARD =
  'rounded-3xl border border-border bg-surface p-10 text-center shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]';

function renderChecking(attempt) {
  root.innerHTML = `<div class="${CARD}">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">
      <span class="animate-spin motion-reduce:animate-none">${icon('spinner', 'h-8 w-8')}</span>
    </span>
    <h1 class="mt-5 text-xl font-extrabold text-ink">Confirming your payment...</h1>
    <p class="mt-2 text-sm text-ink-2">${attempt > 1 ? 'Still checking with ABA. This only takes a moment.' : 'Please do not close this page.'}</p>
  </div>`;
}

function renderProcessing() {
  root.innerHTML = `<div class="${CARD}">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-highlight-500/30 text-ink">${icon('alert', 'h-8 w-8')}</span>
    <h1 class="mt-5 text-xl font-extrabold text-ink">Your payment is still processing</h1>
    <p class="mt-2 text-sm text-ink-2">It can take a little while to confirm. Your order page will update once it is done.</p>
    <a href="/orders/${orderId}" class="btn-primary mt-6 inline-flex items-center gap-2">Go to your order ${icon('arrow', 'h-4 w-4')}</a>
  </div>`;
}

function renderError(message) {
  root.innerHTML = `<div class="${CARD}" role="alert">
    <span class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">${icon('alert', 'h-8 w-8')}</span>
    <h1 class="mt-5 text-xl font-extrabold text-ink">We could not confirm your payment</h1>
    <p class="mt-2 text-sm text-ink-2">${esc(message)}</p>
    <a href="/orders/${orderId}" class="btn-primary mt-6 inline-flex items-center gap-2">Go to your order ${icon('arrow', 'h-4 w-4')}</a>
  </div>`;
}

async function verify(attempt = 1) {
  renderChecking(attempt);
  try {
    const { data } = await api('/api/payments/aba/verify', {
      method: 'POST',
      body: { order_id: Number(orderId) },
    });

    if (data.outcome === 'success') {
      window.location.href = `/orders/${orderId}?paid=1`;
      return;
    }
    if (data.outcome === 'failed' || data.outcome === 'cancelled') {
      window.location.href = `/orders/${orderId}/pay`;
      return;
    }
    // still pending on ABA's side: check again briefly, then give up gracefully
    if (attempt < 5) {
      setTimeout(() => verify(attempt + 1), 2000);
    } else {
      renderProcessing();
    }
  } catch (err) {
    renderError(err.message);
  }
}

verify();