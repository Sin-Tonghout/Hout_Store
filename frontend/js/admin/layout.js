import { esc, STORE_NAME } from '../ui.js';
import { getCurrentUser, logout } from '../auth.js';

const icon = (body) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-[18px] w-[18px] shrink-0" aria-hidden="true">${body}</svg>`;

const ITEMS = [
  {
    href: '/admin/dashboard',
    label: 'Dashboard',
    icon: icon(
      '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>'
    ),
  },
  {
    href: '/admin/products',
    label: 'Products',
    icon: icon(
      '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'
    ),
  },
  {
    href: '/admin/categories',
    label: 'Categories',
    icon: icon(
      '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>'
    ),
  },
  {
    href: '/admin/orders',
    label: 'Orders',
    icon: icon('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>'),
  },
  {
    href: '/admin/telegram',
    label: 'Telegram',
    icon: icon('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
  },
  {
    href: '/admin/settings',
    label: 'Settings',
    icon: icon(
      '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'
    ),
  },
];

const ICON_CHEVRON = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="h-4 w-4 text-muted transition-transform duration-200 group-aria-expanded:rotate-180"><path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" /></svg>`;
const ICON_STORE = icon('<path d="m2 7 4.5-4h11L22 7"/><path d="M4 7v13h16V7"/><path d="M9 20v-6h6v6"/>');
const ICON_USER = icon('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>');
const ICON_LOGOUT = icon('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>');

function initials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

// ---------- Sidebar ----------

function sidebarHtml() {
  const currentPath = window.location.pathname;

  const links = ITEMS.map((item) => {
    const active = currentPath.startsWith(item.href);
    const style = active
      ? 'bg-primary-500 text-white md:bg-white/10'
      : 'text-white/70 hover:bg-white/10 hover:text-white';
    return `<a href="${item.href}" ${active ? 'aria-current="page"' : ''}
      class="group relative flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-semibold transition-colors duration-150 ${style}">
      ${active ? '<span class="absolute -left-3 top-1/2 hidden h-5 w-1 -translate-y-1/2 rounded-r bg-highlight-500 md:block"></span>' : ''}
      <span class="transition-transform duration-200 group-hover:scale-110">${item.icon}</span>
      ${item.label}
    </a>`;
  }).join('');

  return `<div class="flex items-center gap-3 px-4 py-5">
      <span class="flex h-9 w-9 items-center justify-center rounded-control bg-primary-500 text-sm font-extrabold text-white">${esc(initials(STORE_NAME))}</span>
      <div class="leading-tight">
        <a href="/admin/dashboard" class="block font-extrabold text-white">${esc(STORE_NAME)}</a>
        <p class="text-xs font-medium text-white/50">Admin</p>
      </div>
    </div>
    <nav class="flex flex-wrap gap-1 px-3 pb-3 md:flex-col" aria-label="Admin">${links}</nav>
    <div class="border-t border-white/10 px-3 py-3 md:mt-6">
      <a href="/" class="group flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white">
        ${ICON_STORE}View store
      </a>
    </div>`;
}

// ---------- Top navbar ----------

function topbarHtml(user) {
  const name = user ? user.name : '';
  const email = user ? user.email : '';

  return `<div class="flex h-14 items-center justify-between px-4 md:px-8">
    <p class="text-sm font-semibold text-muted">Admin panel</p>

    <div class="relative">
      <button id="profile-toggle" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="profile-menu"
        class="group flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 transition hover:border-primary-500 hover:shadow-card">
        <span class="flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white">${esc(initials(name))}</span>
        <span class="hidden max-w-32 truncate text-sm font-semibold text-ink sm:block">${esc(name)}</span>
        ${ICON_CHEVRON}
      </button>

      <div id="profile-menu" data-open="false" class="pop-panel absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-card border border-border bg-surface py-1 shadow-lift">
        <div class="border-b border-border px-4 py-3">
          <p class="truncate text-sm font-bold text-ink">${esc(name)}</p>
          <p class="truncate text-xs text-muted">${esc(email)}</p>
        </div>
        <a href="/admin/profile" class="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink">${ICON_USER}Profile</a>
        <button type="button" id="profile-logout" class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-error transition-colors hover:bg-error/5">${ICON_LOGOUT}Log out</button>
      </div>
    </div>
  </div>`;
}

function setMenu(open) {
  const toggle = document.getElementById('profile-toggle');
  const menu = document.getElementById('profile-menu');
  if (!menu || !toggle) return;
  menu.dataset.open = String(open);
  toggle.setAttribute('aria-expanded', String(open));
}

function bindTopbar() {
  const toggle = document.getElementById('profile-toggle');
  const menu = document.getElementById('profile-menu');

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setMenu(menu.dataset.open !== 'true');
  });

  document.getElementById('profile-logout').addEventListener('click', () => logout());
}

// Also used by the profile page to refresh the badge after a name change
export function renderTopbar(user) {
  const topbar = document.getElementById('admin-topbar');
  if (!topbar) return;
  topbar.innerHTML = topbarHtml(user);
  bindTopbar();
}

// Close the dropdown when clicking elsewhere or pressing Escape
document.addEventListener('click', (event) => {
  const menu = document.getElementById('profile-menu');
  if (menu && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

// ---------- Start ----------

const sidebar = document.getElementById('admin-sidebar');
if (sidebar) sidebar.innerHTML = sidebarHtml();

renderTopbar(null);
getCurrentUser().then((user) => renderTopbar(user));