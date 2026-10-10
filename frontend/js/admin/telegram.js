import { api } from '../api.js';

const $ = (id) => document.getElementById(id);

const BUTTON_LABEL = $('send-test').innerHTML;

// This just reflects .env values you already know you set; it does not
// reveal the token itself.
async function loadStatus() {
  try {
    await api('/api/admin/dashboard'); // any authenticated call confirms the session
  } catch {
    // ignore; this call is only used to make sure the page has a valid session
  }
  $('config-status').innerHTML = `
    <div class="flex justify-between gap-3">
      <dt class="text-ink-2">How to check</dt>
      <dd class="text-right font-semibold text-muted">Click "Send test notification" below</dd>
    </div>`;
}

$('send-test').addEventListener('click', async () => {
  const button = $('send-test');
  const box = $('test-result');
  box.classList.add('hidden');
  button.disabled = true;
  button.innerHTML = '<span>Sending...</span>';

  try {
    await api('/api/admin/telegram/test', { method: 'POST' });
    box.className = 'mt-4 rounded-xl border border-secondary-500/30 bg-secondary-50 p-3 text-sm font-semibold text-secondary-600';
    box.textContent = 'Test message sent. Check your Telegram chat.';
    box.classList.remove('hidden');
  } catch (err) {
    box.className = 'mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700';
    box.textContent = err.message;
    box.classList.remove('hidden');
  } finally {
    button.disabled = false;
    button.innerHTML = BUTTON_LABEL;
  }
});

loadStatus();