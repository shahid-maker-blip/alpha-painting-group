// Alpha Painting Group website: page content, scroll-to-camera mapping and the colour bar.
const $ = i => document.getElementById(i), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (v, a, b) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FILE = { home: 'index.html', blog: 'blog.html', about: 'about.html', projects: 'projects.html', testimonials: 'testimonials.html', contact: 'contact.html' };
const TITLE = { home: 'Alpha Painting Group | Professional Painting Services', blog: 'Blog | Alpha Painting Group', about: 'About Us | Alpha Painting Group', projects: 'Projects | Alpha Painting Group', testimonials: 'Testimonials | Alpha Painting Group', contact: 'Contact Us | Alpha Painting Group' };
const NAV = [['home', 'Home'], ['blog', 'Blog'], ['about', 'Page'], ['projects', 'Project'], ['testimonials', 'Testimonial'], ['contact', 'Contact']];
const COLOURS = [['Fresh green', '#2fa287'], ['Warm orange', '#e39a3b'], ['Deep navy', '#24506f'], ['Sky blue', '#7fb6d3'], ['Soft sage', '#a9bfa6'], ['Terracotta', '#c4704f'], ['Cream', '#f1e6cf']];

/* sec(scene, from, to, html, class): while this section passes, the camera goes from -> to along that scene */
const sec = (s, a, b, html, k = '') => `<section data-s="${s}" data-a="${a}" data-b="${b}" class="${k}">${html}</section>`;
const head = (tag, h, l = 2) => `<span class="tag">${tag}</span><h${l}>${h}</h${l}>`, btn = (to, t, k = '') => `<a class="btn ${k}" href="${FILE[to]}">${t}</a>`, bt = x => `<div class="bt">${x}</div>`;
const P = [['Residential Exterior', 'White two-storey residential exterior painting'], ['Interior Painting', 'Bright residential living room'], ['Kitchen Interior', 'Modern dark kitchen interior'], ['Living Room', 'Modern living room painting project'], ['Exterior Finishing', 'Residential outdoor painting project'], ['Exterior Repaint', 'House exterior with scaffolding'], ['Residential Project', 'White residential house painting'], ['Exterior Renovation', 'Exterior house painting and roof'], ['Interior Finishing', 'Modern interior painting project']];
const pic = i => `<button type="button" class="pic" data-pic="${i}"><img src="assets/img/project-${i + 1}.webp" alt="${P[i][1]}" loading="lazy"><span>${P[i][0]}</span></button>`;
const POSTS = [['interior', 'Transform Your Interiors with Flawless Paint Finishes', 'Transform your living or working space with our expert interior painting services. We use high-quality paints and precise techniques for smooth, vibrant finishes. Walls, ceilings, trims and doors all receive careful attention.'], ['exterior', 'Transform Your Outdoors with Stunning Exterior Paints', 'Transform your home or commercial building with beautiful exterior painting services. Our team delivers finishes that enhance the appearance of your property.'], ['finish', 'Premium Finish for Every Exterior', 'Our exterior painting services provide a premium finish. High-quality paints and expert techniques help achieve smooth results and lasting protection against the elements.'], ['curb-appeal', 'Boost Your Curb Appeal', "Make a lasting impression with freshly painted exteriors. Skilled painters carefully apply every coat to walls, fences and facades to improve your property's appearance."], ['coating', 'Durable & Weather-Resistant Coatings', 'Exterior coatings help protect surfaces against changing weather conditions. Proper preparation and quality materials are important for a durable finish.'], ['bedroom', 'Beautiful & Relaxing Bedroom Wall Painting Ideas', 'Your bedroom is your personal sanctuary. Choosing suitable wall colours can create a calm, comfortable and welcoming atmosphere.']];
const post = ([f, h, t]) => `<article class="post"><img src="assets/img/blog-${f}.webp" alt="" loading="lazy"><div><small>September 11, 2025</small><h3>${h}</h3><p>${t}</p><a href="contact.html">Enquire Now</a></div></article>`;
const cta = (s, a, b) => sec(s, a, b, `<div class="card">${head("Let's work together", 'Ready to Refresh Your Property?')}<p>Contact Alpha Painting Group to discuss your next project.</p>${bt(btn('contact', 'Get In Touch'))}</div>`, 'last');
const PAGES = {
  home: () => sec('a1', 0, 1, `<div>${head('Alpha Painting Group', 'Transform Your Space With Professional Painting', 1)}<p>Quality residential, commercial and industrial painting services. We bring precision, creativity and lasting results to every project.</p>${bt(btn('contact', 'Request a Quote') + btn('projects', 'Explore Our Projects', 'o'))}<p class="see">Scroll to paint the house</p></div>`, 'hero')
    + sec('a2', 0, .62, `<div class="card">${head('About our company', 'Quality Painting With Attention To Detail')}<p class="lead">Alpha Painting is run by two dedicated partners, delivering high-quality residential, commercial and industrial painting services.</p><p>We transform spaces with precision, creativity and lasting results. Our team focuses on careful preparation, quality materials and professional workmanship.</p>${bt(btn('about', 'Learn More About Us'))}</div>`)
    + sec('a2', .62, 1, `<div class="card r">${head('Our painting services', 'Residential Painting')}<p>Refresh your home with quality interior and exterior painting.</p></div>`)
    + sec('a3', 0, 1, `<div class="card">${head('Our painting services', 'Commercial Painting')}<p>Professional painting solutions for offices, shops and commercial properties.</p></div>`)
    + sec('a4', 0, 1, `<div class="card r">${head('Our painting services', 'Industrial Painting')}<p>Durable finishes and protective coatings for industrial environments.</p></div>`)
    + sec('a5', 0, .5, `<div class="card w">${head('Our work', 'Recent Painting Projects')}<p>A look at some of our residential and interior work.</p><div class="g">${[0, 1, 2].map(pic).join('')}</div>${bt(btn('projects', 'View All Projects'))}</div>`)
    + cta('a5', .5, 1),
  blog: () => sec('a2', 0, .4, `<div class="card">${head('Ideas and inspiration', 'Painting Tips for Your Home and Property', 1)}<p>Explore painting ideas, helpful advice and information about creating beautiful spaces.</p></div>`)
    + sec('a2', .4, 1, `<div class="posts">${POSTS.slice(0, 3).map(post).join('')}</div>`, 'long') + sec('a1', 0, .85, `<div class="posts">${POSTS.slice(3).map(post).join('')}</div>`, 'long') + cta('a5', 0, 1),
  about: () => sec('a3', 0, .55, `<div class="card">${head('Who we are', 'Professional Painting. Quality Results.', 1)}<p class="lead">Alpha Painting offers expert painting services with a focus on precision, quality and lasting results.</p><p>Our skilled team handles residential, commercial and industrial projects, delivering flawless interior and exterior finishes. From surface preparation to the final coat, we use high-quality materials and proven techniques to ensure every project meets client expectations.</p><p>With attention to detail, timely completion and a commitment to professionalism, Alpha Painting transforms spaces into vibrant, beautiful and long-lasting environments.</p></div>`)
    + sec('a2', 0, 1, `<div class="card r">${head('Our approach', 'Careful Preparation and Lasting Finishes')}<p>We believe a quality paint finish starts with proper surface preparation. Our approach focuses on cleaning, sanding and priming surfaces before applying the finishing coats.</p><ul class="ck">${['Residential interior and exterior painting', 'Commercial and industrial painting', 'Surface preparation and priming', 'Decorative finishes and accent walls', 'Waterproofing and protective coatings', 'Professional and timely project completion'].map(x => `<li>${x}</li>`).join('')}</ul></div>`)
    + sec('a4', 0, 1, `<div class="card">${head('Our commitment', 'Quality, Precision and Professionalism')}<p>We aim to deliver a smooth finish, reliable service and a result that our clients can appreciate.</p></div>`, 'last'),
  projects: () => sec('a1', 0, .45, `<div class="card">${head('Our portfolio', 'Project Showcase: Alpha Painting', 1)}<p>Take a look at our residential exterior and interior painting work.</p></div>`)
    + sec('a1', .45, 1, `<div class="card w"><h2>Painting Projects</h2><div class="g">${P.map((_, i) => pic(i)).join('')}</div></div>`, 'long')
    + sec('a5', 0, 1, `<div class="card">${head('Next project', 'Have a Project in Mind?')}<p>Get in touch with our team to discuss your painting requirements.</p>${bt(btn('contact', 'Request a Quote'))}</div>`, 'last'),
  testimonials: () => sec('a5', 0, .5, `<div class="card">${head('Our team', 'Meet the People Behind Our Work', 1)}</div>`)
    + sec('a5', .5, 1, `<div class="two">${[['Alamdar', 'A professional painter combines skill, precision and experience to deliver flawless and long-lasting finishes for every project.'], ['Ali', 'A professional painter transforms spaces with expert techniques, attention to detail and high-quality finishes.']].map(([n, t]) => `<article class="card who"><img src="assets/img/avatar.webp" alt=""><p>${t}</p><h3>${n}</h3><small>Painter & Owner</small></article>`).join('')}</div>`) + cta('a3', .3, 1),
  contact: () => sec('a5', 0, .7, `<div class="ct"><div class="card"><dl><dt>Address</dt><dd>30 Mermaid Cres, Wyndham Vale VIC 3024</dd><dt>Email</dt><dd><a href="mailto:info.alphapainting@gmail.com">info.alphapainting@gmail.com</a></dd><dt>Phone</dt><dd><a href="tel:0432288102">0432 288 102</a><br><a href="tel:0432069300">0432 069 300</a></dd></dl></div>
    <div class="card w">${head('Send an enquiry', 'Request a Painting Quote', 1)}<p>Tell us a little about your project. Our team can follow up using your contact details.</p><form id="cf" name="contact" method="POST" data-netlify="true" netlify-honeypot="bot-field"><input type="hidden" name="form-name" value="contact"><p class="hp" aria-hidden="true"><label>Leave this empty<input name="bot-field" tabindex="-1" autocomplete="off"></label></p><label>Your Name<input id="name" name="name" autocomplete="name" placeholder="Enter your name" required></label><label>Email Address<input id="email" name="email" type="email" autocomplete="email" placeholder="Enter your email" required></label><label>Phone Number<input id="phone" name="phone" type="tel" autocomplete="tel" placeholder="Enter your phone number"></label><label>Painting Service<select id="service" name="service" required><option value="">Select a service</option>${['Residential', 'Commercial', 'Industrial', 'Interior', 'Exterior'].map(x => `<option>${x} Painting</option>`).join('')}<option>Other</option></select></label><label class="f">Project Details<textarea id="message" name="message" placeholder="Tell us about your painting project..." required></textarea></label><button class="btn">Send Enquiry</button><p id="st" class="f" role="status"></p></form></div></div>`, 'last')
};

/* ---- pages ---- */
// Netlify may serve about.html as /about, so pages are matched by name
const keyOf = path => { const f = path.split('/').pop().replace(/\.html$/, ''); return !f || f === 'index' ? 'home' : PAGES[f] ? f : null; };
// phones change the window height while the address bar slides away; the scene must not follow that, so the height is kept until the width changes
let VH = innerHeight, VW = innerWidth, DOC = 0;
const fit = () => { // phones: one fixed pixel size, tall enough for the hidden address bar
  const st = $('stage'), top = 70; if (innerWidth > 860) { st.style.height = ''; return; }
  const now = parseFloat(st.style.height) || 0; if (now && fit.w === innerWidth && innerHeight - top <= now + 1) return;
  const grown = now && fit.w === innerWidth ? 140 : 0; fit.w = innerWidth; st.style.height = ''; st.style.height = Math.max(st.clientHeight, innerHeight - top) + grown + 'px';
};
addEventListener('resize', () => { fit(); if (innerWidth !== VW || Math.abs(innerHeight - VH) > 220) { VW = innerWidth; VH = innerHeight; measure(); } });
let page = '', S = [], play = null, pos = 0, snap = true;
$('nav').innerHTML = $('fl').innerHTML = NAV.map(([k, t]) => `<a href="${FILE[k]}">${t}</a>`).join('');
const measure = () => { const y = scrollY; DOC = document.documentElement.scrollHeight; S = [...$('copy').children].map(e => { const r = e.getBoundingClientRect(); return { s: e.dataset.s, a: +e.dataset.a, b: +e.dataset.b, top: r.top + y, h: r.height }; }); };
const draft = {};
function show() {
  const k = keyOf(location.pathname) || 'home'; if (k === page) return; const first = !page;
  page = k; play = null; document.title = TITLE[k]; if (!first || !$('copy').children.length) $('copy').innerHTML = PAGES[k](); if (!first) scrollTo(0, 0); snap = true; measure(); $('nav').classList.remove('open'); $('menu').setAttribute('aria-expanded', 'false'); $('menu').textContent = 'Menu';
  document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === FILE[k] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (k === 'contact') for (const i in draft) if ($(i)) $(i).value = draft[i];
}
addEventListener('popstate', show); new ResizeObserver(measure).observe($('copy'));
document.addEventListener('click', e => { const a = e.target.closest('a[href]'), to = a && a.protocol.startsWith('http') && keyOf(a.pathname); if (!to || e.ctrlKey || e.metaKey || e.shiftKey || e.button || a.origin !== location.origin) return; e.preventDefault();
  if (to === page) { scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); $('nav').classList.remove('open'); $('menu').textContent = 'Menu'; $('menu').setAttribute('aria-expanded', 'false'); } else { history.pushState(null, '', a.href); show(); } });
$('menu').onclick = () => { const o = $('nav').classList.toggle('open'); $('menu').setAttribute('aria-expanded', o); $('menu').textContent = o ? 'Close' : 'Menu'; };
$('copy').addEventListener('click', e => { const b = e.target.closest('[data-pic]'); if (!b) return; const i = +b.dataset.pic, d = $('box'); d.querySelector('img').src = `assets/img/project-${i + 1}.webp`; d.querySelector('img').alt = P[i][1]; d.querySelector('p').textContent = P[i][0]; d.showModal(); });
$('box').addEventListener('click', e => { if (e.target === $('box') || e.target.closest('button')) $('box').close(); });
/* the enquiry form goes to Netlify Forms; when it arrives, the wall gets painted */
document.addEventListener('input', e => { if (e.target.form?.id === 'cf') draft[e.target.id] = e.target.value; });
$('copy').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = f.querySelector('button'), st = $('st'); b.disabled = true; st.textContent = 'Sending...';
  try { const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() }); if (!r.ok) throw new Error(r.status);
    f.reset(); for (const k in draft) delete draft[k]; st.textContent = 'Thank you. Your enquiry has been sent.'; play = { s: 'a2', t: performance.now() }; }
  catch { st.textContent = 'Sorry, it could not be sent. Please call 0432 288 102 or email info.alphapainting@gmail.com.'; }
  b.disabled = false; });

/* ---- colours ---- */
let pick = null; const base = { a1: '#a3b5a0', a2: '#4f9384', a3: '#dba152', a4: '#3b7296' }, C3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), colour = {}, goal = {}; for (const k in base) { colour[k] = C3(base[k]); goal[k] = C3(base[k]); }
$('sw').innerHTML = COLOURS.map(([n, h], i) => `<button type="button" data-i="${i}" aria-label="${n}" title="${n}" aria-pressed="false"><i style="background:${h}"></i></button>`).join('');
const choose = i => { pick = i; for (const k in goal) goal[k] = C3(COLOURS[i][1]); $('cn').lastChild.textContent = COLOURS[i][0]; document.querySelectorAll('#sw button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); };
$('cn').lastChild.textContent = 'Pick a paint'; $('sw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); });

/* ---- scroll to camera ---- */
const PAINT = { a1: [.04, .72], a2: [.12, .86], a3: [.02, .84], a4: [.02, .88], a5: [0, 1] };
const look = { mx: 0, my: 0, t: 0, settle: 0, calm: false, colour, floor: C3('#7f9a93'), paint: (s, u) => { const [a, b] = PAINT[s] ?? [0, 1]; return cl((u - a) / (b - a)); } };
let tx = 0, ty = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } });
function where(y) { // which scene(s) to show when the middle of the screen is at page position y
  const vh = VH; let i = S.findIndex(q => y < q.top + q.h); if (i < 0) i = S.length - 1; const q = S[i]; if (!q) return null;
  const st = i ? q.top : vh * .5, en = i === S.length - 1 ? DOC - vh * .5 : q.top + q.h, at = (z, v) => z.a + (z.b - z.a) * v, u = cl((y - st) / Math.max(1, en - st)), f = vh * .08, n = S[i + 1], p = S[i - 1];
  if (n && n.s !== q.s && y > en - f) return [[q.s, at(q, u)], [n.s, at(n, 0)], sm((y - en + f) / (2 * f), 0, 1), i];
  if (p && p.s !== q.s && y < st + f) return [[p.s, at(p, 1)], [q.s, at(q, u)], sm((y - st + f) / (2 * f), 0, 1), i];
  return [[q.s, at(q, u)], null, 0, i];
}
/* which picture set this device gets: wide for laptops, square for phones, small for slow internet or old browsers */
const net = navigator.connection, slow = !!net?.saveData || /2g|3g/.test(net?.effectiveType || '');
const avif = () => { const i = new Image(); i.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAALW1kYXQSAAoIGAA2iAhoNCAyFxrHh4XhzDDDAoAAAJA1jjv5pkvJ4SQQ'; return i.decode().then(() => true, () => false); };
const boot = async () => {
  fit(); show(); const L = $('load'), stage = $('stage'), cv = document.createElement('canvas'); let V, on = true;
  const flat = e => { console.warn('3D is off:', e); on = false; cv.remove(); L.hidden = true; $('dock').hidden = true; document.body.classList.remove('live'); document.body.classList.add('flat'); };
  try { const [ok, m] = await Promise.all([avif(), import('./viewer.js?v=4')]); cv.id = 'cv'; stage.prepend(cv); V = new m.SceneEngine(cv, innerWidth > innerHeight ? slow || !ok ? 'l' : 'w' : slow || !ok ? 's' : 'm'); } catch (e) { flat(e); return; }
  cv.addEventListener('webglcontextlost', () => flat('graphics were reset'));
  let last = performance.now(), moved = 0, odd = false, shown = -1;
  const frame = now => {
    if (!on) return; requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    const goalY = scrollY + VH * .5; if (Math.abs(goalY - pos) > .5) moved = now; odd = !odd; if (odd && now - moved > 1500 && !play) return; // half speed while resting, to save battery
    const dt = Math.min(.4, (now - last) / 1000), near = l => 1 - Math.exp(-dt * l); last = now;
    if (snap || still) { pos = goalY; snap = false; } else pos += (goalY - pos) * near(10); if (!still) look.t += dt; look.mx += (tx - look.mx) * near(3); look.my += (ty - look.my) * near(3);
    for (const k in goal) colour[k] = colour[k].map((v, i) => v + (goal[k][i] - v) * (still ? 1 : near(5)));
    let w = where(pos); if (!w) return; if (play) { const k = (now - play.t) / 6500; if (k > 1.5) play = null; else w = [[play.s, still ? 1 : sm(k, 0, 1)], null, 0, -1]; }
    // when scrolling stops, finish a dissolve towards the nearer scene and let the camera settle on a sharp picture
    look.calm = now - moved > 220 && !(play && now - play.t < 6500); look.settle = still ? 1 : look.settle + ((look.calm ? 1 : 0) - look.settle) * near(look.calm ? 2.6 : 7);
    const mix = w[2] + (Math.round(w[2]) - w[2]) * look.settle, i = w[3], q = S[i], n = S[i + 1], dim = page === 'home' && i === 0 ? 1 - sm((pos - VH * .5) / VH, .25, .8) : 0; if (Math.abs(dim - shown) > .004) $('shade').style.opacity = shown = dim;
    if (V.draw(w[0], w[1], mix, look)) { if (!L.hidden) { L.hidden = true; document.body.classList.add('live'); } if (n && q && pos > q.top + q.h * .35) V.load(n.s); } else L.hidden = false;
  }; requestAnimationFrame(frame);
};
boot();
