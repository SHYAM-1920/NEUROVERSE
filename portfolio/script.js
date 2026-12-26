const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

// Split headings and story for reveals
$$('.split').forEach(el => {
  el.setAttribute('aria-label', el.textContent);
  el.innerHTML = [...el.textContent].map((c, i) =>
    `<span class="char" aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
});
const story = $('.story');
story.innerHTML = story.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const words = $$('.story span');
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')));

// Loader
let n = 0;
const loader = $('#loader');
function reveal() { loader.classList.add('done'); $$('h1, footer h2').forEach(el => seen.observe(el)); }
if (calm) reveal();
else {
  const t = setInterval(() => {
    n = Math.min(100, n + 4);
    loader.firstElementChild.textContent = n;
    if (n === 100) { clearInterval(t); reveal(); }
  }, 30);
}

// Curtain transition for in-page links
$$('a[href^="#"]:not(.skip)').forEach(a => a.addEventListener('click', e => {
  if (calm) return;
  e.preventDefault();
  const curtain = $('#curtain');
  curtain.classList.add('go');
  setTimeout(() => {
    $(a.hash).scrollIntoView({ behavior: 'instant' });
    history.pushState(null, '', a.hash);
    curtain.classList.remove('go');
  }, 700);
}));

// Cursor and magnetic buttons
let mx = 0, my = 0;
addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
  if (!fine || calm) return;
  const c = $('#cursor');
  c.style.opacity = 1;
  c.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  c.classList.toggle('big', !!e.target.closest('a, li, article'));
});
if (fine && !calm) $$('.magnetic').forEach(b => {
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(e.clientX - r.x - r.width / 2) * .3}px,${(e.clientY - r.y - r.height / 2) * .4}px)`;
  });
  b.addEventListener('pointerleave', () => b.style.transform = '');
});

// 3D particles: sphere, torus, helix, cube
const cv = $('#space'), ctx = cv.getContext('2d');
const N = innerWidth < 700 ? 500 : 1100, TAU = Math.PI * 2;
const shapes = [[], [], [], []];
for (let i = 0; i < N; i++) {
  const u = i / N, y = 1 - 2 * u, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  shapes[0].push([Math.cos(a) * r, y, Math.sin(a) * r]);
  const v = u * TAU * 37, R = 1 + .35 * Math.cos(v);
  shapes[1].push([R * Math.cos(u * TAU), R * Math.sin(u * TAU), .35 * Math.sin(v)]);
  const h = u * TAU * 4 + (i % 2) * Math.PI;
  shapes[2].push([Math.cos(h) * .6, y * 1.4, Math.sin(h) * .6]);
  const p = [Math.random() * 1.7 - .85, Math.random() * 1.7 - .85, Math.random() * 1.7 - .85];
  p[i % 3] = i % 2 ? .85 : -.85;
  shapes[3].push(p);
}
const pts = shapes[0].map(p => [...p]);
let W, H, target = 0;
function size() {
  const d = Math.min(devicePixelRatio, 1.5);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
}
function draw(time) {
  const angle = calm ? .6 : time * .00025 + scrollY * .001 + mx;
  const tilt = .35 + my * .8, scale = Math.min(W, H) * .34;
  const cx = W * (W > 800 ? .68 : .5), cy = H * .5;
  ctx.clearRect(0, 0, W, H);
  pts.forEach((p, i) => {
    for (let k = 0; k < 3; k++) p[k] += (shapes[target][i][k] - p[k]) * .05;
    const x = p[0] * Math.cos(angle) - p[2] * Math.sin(angle);
    let z = p[0] * Math.sin(angle) + p[2] * Math.cos(angle);
    const y = p[1] * Math.cos(tilt) - z * Math.sin(tilt);
    z = p[1] * Math.sin(tilt) + z * Math.cos(tilt);
    const f = 3 / (3 + z);
    ctx.globalAlpha = Math.max(.12, Math.min(.8, .5 - z * .35));
    ctx.fillStyle = ['#ff7a59', '#8d75ff', '#70f0d0'][i % 3];
    ctx.fillRect(cx + x * scale * f, cy + y * scale * f, 2.2 * f, 2.2 * f);
  });
  if (!calm) requestAnimationFrame(draw);
}

// Scroll storytelling
const chapters = $$('[data-shape]'), work = $('#work'), track = $('.track');
function scrolled() {
  chapters.forEach(s => {
    const r = s.getBoundingClientRect();
    if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) target = +s.dataset.shape;
  });
  const sr = story.getBoundingClientRect();
  const read = (innerHeight * .85 - sr.top) / (sr.height + innerHeight * .25);
  words.forEach((w, i) => w.classList.toggle('on', i / words.length < read));
  const pinned = getComputedStyle($('.pin')).position === 'sticky';
  const span = work.offsetHeight - innerHeight;
  const prog = Math.max(0, Math.min(1, -work.getBoundingClientRect().top / span));
  track.style.transform = pinned ? `translateX(${-prog * Math.max(0, track.scrollWidth - innerWidth * .88)}px)` : '';
  if (calm) { pts.forEach((p, i) => p.splice(0, 3, ...shapes[target][i])); draw(0); }
}
addEventListener('scroll', scrolled, { passive: true });
addEventListener('resize', () => { size(); scrolled(); });
size(); scrolled();
if (!calm) requestAnimationFrame(draw);
