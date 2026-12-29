// What a shared link shows for each page. Used by the site and by tools/build-pages.js.
window.SITE = 'https://ladrivestuff.github.io/20YearsOfMaranello/';
window.share = function (f, v, table) {
  const full = n => /ferrari/i.test(n) ? n : 'Ferrari ' + n;
  if (!f) return {
    path: table ? 'table/' : '',
    title: table ? 'Every Ferrari’s specs, 2006 to 2026' : 'Twenty Years of Maranello',
    text: table ? 'Power, speed, weight, numbers built and prices for every Ferrari road car, side by side.' : 'Every Ferrari road car, 2006 to 2026: specs, photos, what enthusiasts think and prices over time.',
    image: window.SITE + 'preview.jpg',
    alt: 'A yellow Ferrari F80 beside the title Twenty Years of Maranello'
  };
  // A family's own address opens on its first variant.
  const x = v || f.v[0], words = s => s.replace('<', 'under ').replace('>', 'over ').replace('~', 'about ');
  return {
    path: f.id + '/' + (v ? v.id + '/' : ''),
    title: full(v ? v.name : f.name),
    text: v ? `${v.body}, ${v.y0}–${v.y1 || 'present'}. ${v.cv.toLocaleString('en-US')} cv${v.s1 ? `, 0–100 km/h in ${words(v.s1)} s` : ''}. ${v.resp}` : f.intro,
    image: x.photos[0].f,
    alt: full(x.name)
  };
};
