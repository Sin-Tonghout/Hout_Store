import { api } from './api.js';
import { esc } from './ui.js';
import { icon } from './icons.js';

const orderId = window.location.pathname.split('/').filter(Boolean)[1];
const root = document.getElementById('aba-qr-root');

const CARD =
  'rounded-3xl border border-border bg-surface shadow-[0_1px_2px_rgb(20_18_43/0.06),0_4px_12px_rgb(20_18_43/0.05)]';

function renderLoading() {
  root.innerHTML = `
    <div class="${CARD} p-8 text-center" aria-busy="true">
      <div class="mx-auto h-6 w-40 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none"></div>
      <div class="mx-auto mt-3 h-4 w-56 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none"></div>
      <div class="mx-auto mt-6 aspect-square w-full animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none"></div>
      <p class="mt-5 text-sm text-ink-2">Getting your QR code...</p>
    </div>`;
}

function renderError(message) {
  root.innerHTML = `
    <div class="${CARD} p-8 text-center" role="alert">
      <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">${icon('alert', 'h-7 w-7')}</span>
      <h1 class="mt-4 text-xl font-extrabold text-ink">Could not start payment</h1>
      <p class="mt-2 text-sm text-ink-2">${esc(message)}</p>
      <a href="/orders/${orderId}/pay" class="btn-primary mt-6 inline-flex items-center gap-2">Back to payment options</a>
    </div>`;
}

// The server allows 30 payment requests per 15 minutes (production),
// so wait longer between automatic checks (seconds).
const CHECK_DELAYS = [10, 15, 20, 30, 30, 45, 45, 60, 60, 60];

// Reuse the QR after a reload. A new request would create a new payment
// attempt. The QR is valid for 30 minutes, so keep it a little less.
const CACHE_KEY = `aba-qr-${orderId}`;
const CACHE_MS = 25 * 60 * 1000;

let checkTimer;
let checking = false;
let attempt = 0;

function readCache() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    return saved && Date.now() - saved.savedAt < CACHE_MS ? saved.data : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    if (data) sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data, savedAt: Date.now() }));
    else sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // storage is unavailable: the page still works without it
  }
}

function scheduleCheck() {
  clearTimeout(checkTimer);
  if (attempt >= CHECK_DELAYS.length) {
    setStatus('waiting', 'Automatic checking stopped. If you have paid, press "I have paid".');
    return;
  }
  checkTimer = setTimeout(checkPayment, CHECK_DELAYS[attempt++] * 1000);
}

// kind: waiting | success | failed
function setStatus(kind, text) {
  const dot = document.getElementById('qr-dot');
  const label = document.getElementById('qr-status-text');
  const retry = document.getElementById('qr-retry');
  if (!dot || !label) return;

  const dots = {
    waiting: 'h-2.5 w-2.5 animate-pulse rounded-full bg-highlight-500 motion-reduce:animate-none',
    success: 'h-2.5 w-2.5 rounded-full bg-success',
    failed: 'h-2.5 w-2.5 rounded-full bg-error',
  };
  dot.className = dots[kind];
  label.textContent = text;
  if (retry) retry.classList.toggle('hidden', kind !== 'failed');
}

function renderQr(data) {
  root.innerHTML = `
    <div class="${CARD} p-6 text-center sm:p-8">
      <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600">${icon('qr', 'h-6 w-6')}</span>
      <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-ink">Scan to pay</h1>
      <p class="mt-1 text-sm text-ink-2">Open the ABA Mobile app and scan this KHQR code.</p>

      <div class="mx-auto mt-6 flex aspect-square w-full items-center justify-center rounded-2xl border-2 border-border bg-white p-4">
        <img src="${data.qrImageDataUrl}" alt="ABA PayWay QR code" class="h-full w-full object-contain" />
      </div>

      <p class="mt-6 flex items-center justify-center gap-2.5 text-sm font-semibold text-ink-2" role="status" aria-live="polite">
        <span id="qr-dot" class="h-2.5 w-2.5 animate-pulse rounded-full bg-highlight-500 motion-reduce:animate-none"></span>
        <span id="qr-status-text">Waiting for payment...</span>
      </p>

      <button id="qr-check" type="button" class="btn-primary mt-4 w-full">I have paid, check now</button>

      <a id="qr-retry" href="/orders/${orderId}/pay" class="btn-secondary mt-4 hidden">Try another payment</a>

      ${data.deeplink ? `<a href="${esc(data.deeplink)}" class="btn-primary mt-5 flex w-full sm:hidden">Open ABA Mobile App</a>` : ''}

      <a href="/orders/${orderId}" class="mt-5 inline-block text-sm font-semibold text-muted transition hover:text-primary-600">Cancel and go back</a>

      <p class="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">${icon('lock', 'h-3.5 w-3.5')} Payments are verified by our server.</p>
    </div>`;

  document.getElementById('qr-check').addEventListener('click', () => checkPayment(true));
  scheduleCheck();
}

function submitHostedCheckout(hosted) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = hosted.action;
  Object.entries(hosted.fields).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

async function checkPayment(manual = false) {
  if (checking) return;
  checking = true;
  clearTimeout(checkTimer);
  const button = document.getElementById('qr-check');
  button.disabled = true;

  try {
    const { data } = await api('/api/payments/aba/verify', { method: 'POST', body: { order_id: Number(orderId) } });

    if (data.outcome === 'success') {
      writeCache(null);
      setStatus('success', 'Payment received!');
      window.location.href = `/orders/${orderId}?paid=1`;
      return;
    }
    if (data.outcome === 'failed' || data.outcome === 'cancelled') {
      writeCache(null);
      button.classList.add('hidden');
      setStatus('failed', 'Payment was not completed. You can try again.');
      return;
    }
    setStatus('waiting', manual ? 'Not confirmed yet. Wait a moment, then check again.' : 'Waiting for payment...');
  } catch (err) {
    if (err.status === 429) {
      // too many requests: stop checking so we do not make it worse
      setStatus('waiting', 'Too many checks. Wait 15 minutes, then press "I have paid". Do not pay twice.');
      button.disabled = false;
      checking = false;
      return;
    }
    setStatus('waiting', `Could not check: ${err.message}`);
  }

  button.disabled = false;
  checking = false;
  scheduleCheck();
}

async function init() {
  renderLoading();
  try {
    // not rate limited, and confirms the order is yours and still unpaid
    const { data: orderData } = await api(`/api/orders/${encodeURIComponent(orderId)}`);
    const { order } = orderData;
    if (order.payment_status === 'success' || order.status !== 'pending') {
      writeCache(null);
      window.location.replace(`/orders/${orderId}`);
      return;
    }

    let qr = readCache();
    if (!qr) {
      ({ data: qr } = await api('/api/payments/aba/qr', { method: 'POST', body: { order_id: Number(orderId) } }));
      writeCache(qr);
    }
    renderQr(qr);
  } catch (err) {
    renderError(err.message);
  }
}

init();
