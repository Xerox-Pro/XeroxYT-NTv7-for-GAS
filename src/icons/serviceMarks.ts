// Service tiles use the same cut corner and contrasting inset as the controls.
function tile(background: string, ink: string, detail: string, art: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="16" fill="${background}"/>
    <path d="M5 20 20 5h18L5 28z" fill="${detail}" opacity=".5"/>
    <g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${art}</g>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export const serviceMarks = {
  youtube: tile('#362139', '#fff0db', '#b58bba', '<path d="m11 18 12 1 11 12-9 1z" fill="#ff9b71" stroke="none"/><path d="m17 45 11-14 11 1-9 13z" fill="#ffc49f" stroke="none"/><path d="m36 17 18 15-18 15 4-15z" fill="#fff0db" stroke="none"/>'),
  instagram: tile('#492740', '#ffe4d4', '#ed956e', '<path d="M15 24l8-8h19l7 7v18l-7 7H22l-7-7z"/><circle cx="32" cy="32" r="8"/><path d="m42 19 4 4-4 4-4-4z" fill="#ffab83" stroke="none"/>'),
  tiktok: tile('#202d39', '#ddf9f3', '#62b9bb', '<path d="M32 40V17c3 6 7 9 14 10v7c-5-.4-9-2.7-14-6"/><path d="M32 38c0 10-15 15-16 6-.7-6 8-10 13-8" fill="#8bdfd7"/><path d="m39 20 8 4-3 3z" fill="#ffacaa" stroke="none"/>'),
  anki: tile('#39344b', '#fff2de', '#a19fcc', '<path d="M15 24l7-7h19v28l-4 4H15z"/><path d="M20 28h12m-12 8h8"/><path d="m29 39 15-21 6 4-15 21-8 4z" fill="#f69a9f" stroke="#39344b"/>'),
};
