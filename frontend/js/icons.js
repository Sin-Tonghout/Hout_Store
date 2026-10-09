const svg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const ICON = {
  minus: svg(`<path d="M5 12h14"/>`),
  plus: svg(`<path d="M12 5v14"/><path d="M5 12h14"/>`),
  trash: svg(`<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l.8 12.5h9.4L17.5 7"/><path d="M10 11v5M14 11v5"/>`),
  lock: svg(`<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>`),
  check: svg(`<path d="m5 12.5 4.5 4.5L19 7.5"/>`),
  zap: svg(`<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/>`),
  card: svg(`<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>`),
  qr: svg(`<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2M14 19v1M19 14v1"/>`),
  arrow: svg(`<path d="M5 12h13"/><path d="m13 6 6 6-6 6"/>`),
  cart: svg(`<path d="M3 4h1.5c.55 0 1.03.37 1.16.9l.35 1.43m0 0h13.12c.84 0 1.45.82 1.17 1.62l-1.72 4.93a2 2 0 0 1-1.89 1.34H8.12a2 2 0 0 1-1.94-1.5L6.01 6.33Z"/><path d="M9 18.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Zm8 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Z"/>`),
  alert: svg(`<path d="M12 4 3 19.5h18L12 4Z"/><path d="M12 10v4.5M12 17.5v.01"/>`),
  spinner: svg(`<path d="M12 3a9 9 0 1 0 9 9" />`),
};

export function icon(name, size = "h-5 w-5") {
  if (!ICON[name]) return "";
  return ICON[name].replace("<svg ", `<svg class="${size}" `);
}