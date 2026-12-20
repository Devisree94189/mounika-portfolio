'use strict';
/* =====================================================================
   script.js - shared data layer + public portfolio.
   index.html uses all of it. admin.html also loads this file for the
   data helpers (DB, save, toast ...) and admin.js adds the dashboard.
   Sections: 1 Helpers | 2 Default data | 3 Storage | 4 Public website
   ===================================================================== */

/* ---------- 1. HELPERS ---------- */
const KEY = 'pf2_data', MSG_KEY = 'pf2_messages', VIS_KEY = 'pf2_visits';
const BUNDLED_RESUME = 'assets/Kodige_Mounika_Java_Developer_Resume.pdf';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isUrl = u => /^https?:\/\//i.test(u || '');
const isProjectUrl = value => {
  try {
    const url = new URL(String(value || '').trim());
    return (url.protocol === 'http:' || url.protocol === 'https:') && !!url.hostname;
  } catch {
    return false;
  }
};
const isLink = u => isUrl(u) || /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/i.test(u || '');
const isEmail = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e || '');
const csv = t => String(t || '').split(',').map(x => x.trim()).filter(Boolean);
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const SKILL_DEVICONS = {
  'node.js': 'devicon-nodejs-plain',
  'express.js': 'devicon-express-original',
  postgresql: 'devicon-postgresql-plain',
  'prisma orm': 'devicon-prisma-original'
};
const SKILL_ICON_FALLBACKS = {
  'node.js': { color: '#539e43', label: 'N' },
  'express.js': { color: '#343434', label: 'E' },
  postgresql: { color: '#336791', label: 'PG' },
  'prisma orm': { color: '#5a67d8', label: 'P' }
};
const skillIconClass = (name, icon) => {
  const mapped = SKILL_DEVICONS[String(name || '').trim().toLowerCase()];
  const value = mapped || icon;
  return value ? (String(value).startsWith('devicon-') ? esc(value) : `bi ${esc(value)}`) : '';
};
const skillIconFallback = name => {
  const fallback = SKILL_ICON_FALLBACKS[String(name || '').trim().toLowerCase()];
  if (!fallback) return '';
  const size = fallback.label.length > 1 ? 10 : 16;
  return `<svg class="skill-icon-fallback" viewBox="0 0 32 32" aria-hidden="true" hidden><circle cx="16" cy="16" r="14" fill="${fallback.color}"></circle><text x="16" y="21" text-anchor="middle" fill="#fff" font-family="Arial, sans-serif" font-size="${size}" font-weight="700">${fallback.label}</text></svg>`;
};
async function applyDeviconFallbacks() {
  const icons = $$('#skillGrid i[data-devicon]');
  if (!icons.length) return;
  const stylesheetLoaded = [...document.styleSheets].some(sheet => (sheet.href || '').includes('devicon.min.css'));
  for (const icon of icons) {
    const content = stylesheetLoaded ? getComputedStyle(icon, '::before').content : '';
    const glyph = content && content !== 'none' && content !== 'normal' ? content.slice(1, -1) : '';
    let fontLoaded = false;
    if (glyph) {
      try {
        const faces = await document.fonts.load('28.8px devicon', glyph);
        fontLoaded = faces.length > 0 && document.fonts.check('28.8px devicon', glyph);
      } catch {}
    }
    icon.hidden = !fontLoaded;
    const fallback = icon.nextElementSibling;
    if (fallback) {
      if (fontLoaded) fallback.setAttribute('hidden', '');
      else fallback.removeAttribute('hidden');
    }
  }
}
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
function toast(msg, type = 'success') {
    const box = document.querySelector('#toasts');
    if (!box) return;

    const el = document.createElement('div');

    el.className = `custom-toast ${type}`;

    const icon = type === 'success'
        ? 'bi-check-circle-fill'
        : 'bi-exclamation-circle-fill';

    el.innerHTML = `
        <div class="toast-icon">
            <i class="bi ${icon}"></i>
        </div>
        <div class="toast-content">
            <strong>${type === 'success' ? 'Success!' : 'Notice!'}</strong>
            <p>${esc(msg)}</p>
        </div>
        <button class="toast-close" type="button">&times;</button>
    `;

    box.appendChild(el);

    requestAnimationFrame(() => {
        el.classList.add('show');
    });

    const removeToast = () => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 400);
    };

    const timer = setTimeout(removeToast, 3000);

    el.querySelector('.toast-close').addEventListener('click', () => {
        clearTimeout(timer);
        removeToast();
    });
}
const blobUrl = async dataUrl => URL.createObjectURL(await (await fetch(dataUrl)).blob());
function readFile(file, maxMB) {
  return new Promise((res, rej) => {
    if (file.size > maxMB * 1048576) return rej(new Error(`"${file.name}" is larger than ${maxMB} MB.`));
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Could not read the file.')); r.readAsDataURL(file);
  });
}

/* ---------- 2. DEFAULT DATA (used only when LocalStorage is empty) ---------- */
const rows = (keys, data) => data.map(d => Object.fromEntries([['id', uid()], ...keys.map((k, i) => [k, d[i]])]));
const defaults = () => ({
  profile: { name: 'Kodige Mounika', title: 'Frontend Developer', roles: 'Frontend Developer, React.js Developer, Problem Solver',
    email: 'kodigemounika08@gmail.com', phone: '+91 9014083417', location: '', photo: '' },
  about: {
    summary: 'Fresher Frontend Developer with an electronics engineering background. I build fast, responsive and accessible interfaces with HTML, CSS, JavaScript and React, and I enjoy solving problems one component at a time.',
    text: "I'm a 2026 graduate in Electronics and Communication Engineering from GATES Institute of Technology. Building circuits taught me to think in systems, and writing code for the web showed me how that thinking turns into things people actually use.\n\nI'm most interested in frontend development: clean layouts, smooth interactions and interfaces that work well on every screen. I also write Java and SQL, which helps me understand how a frontend connects to the rest of an application.\n\nMy goal is to join a product team as a Frontend Developer, learn from experienced engineers, and grow into a full stack developer while shipping reliable, well-tested features.",
    objective: '', goals: '', interests: '', cgpa: '7.3', gradYear: '2026' },
  skills: rows(['name', 'icon', 'level'], [['HTML5', 'bi-filetype-html', 90], ['CSS3', 'bi-filetype-css', 85], ['JavaScript', 'bi-filetype-js', 80], ['Bootstrap', 'bi-bootstrap', 85],
    ['React.js', 'bi-filetype-jsx', 70], ['Java', 'bi-filetype-java', 80], ['Python', 'bi-filetype-py', 65], ['MySQL', 'bi-database', 75], ['Git & GitHub', 'bi-github', 70]]),
  education: rows(['duration', 'course', 'institution', 'description'], [
    ['Batch of 2026', 'B.Tech, Electronics and Communication Engineering', 'GATES Institute of Technology', 'Graduated with a CGPA of 7.3 / 10. Final-year project on IoT and AI based fire monitoring.'],
    ['Ongoing', 'Self-paced Frontend and Java Full Stack Learning', 'Online courses and hands-on practice', 'HTML5, CSS3, JavaScript, Bootstrap, React.js, Java and MySQL through projects and daily practice.'],
    ['2020 to 2022', 'Intermediate (MPC)', 'Narayana Junior College, Hindupur', 'Percentage: 52.6%'],
    ['2019 to 2020', 'SSC', 'ZP High School, Kotnur', 'Percentage: 93%']]),
  experience: rows(['duration', 'role', 'company', 'description'], [['May 2025 to July 2025', 'Web Development Internship', 'Inversion Consultancy LLP', '']]),
  projects: rows(['icon', 'title', 'description', 'tech', 'objectives', 'github', 'live', 'image'], [
    ['bi-fire', 'IoT Enabled Fire Monitoring System with Multi Sensor Detection Using AI', 'An academic project that watches a space with several sensors at once and uses an AI model to confirm real fires, sending alerts quickly while cutting false alarms.', 'IoT, Multi-sensor, AI / ML, Python, Embedded',
      'Detect fire early by combining temperature, smoke and flame readings instead of relying on one sensor.\nReduce false alarms with an AI model that learns what a real fire pattern looks like.\nSend real-time alerts so people can react quickly.\nKeep the system low cost and easy to expand to more rooms.', '', '', ''],
    ['bi-egg-fried', 'Meal Finder Web Application', 'A responsive web app to search meals by name or ingredient, browse results and open a full recipe with ingredients and steps.', 'HTML, CSS, JavaScript',
      'Let users search for meals quickly by name or ingredient.\nShow clear recipe details with ingredients and cooking steps.\nWork smoothly on phones, tablets and desktops.', '', '', ''],
    ['bi-cart', 'Ecommerce-Tech Shop', 'An e-commerce website named TechShop with a responsive, user-friendly interface for desktop and mobile, and product sections showing electronic products with images, prices and details.', 'HTML, CSS, JavaScript, Bootstrap', '', '', '', ''],
    ['bi-window', 'Responsive Web Page', 'A responsive web page that works on desktop, tablet and mobile, using CSS and Bootstrap for a clean layout and JavaScript for interactive elements.', 'HTML, CSS, JavaScript, Bootstrap', '', '', '', '']]),
  certifications: rows(['title', 'issuer', 'date', 'file'], [['Internet of Things (IoT)', 'NPTEL', 'July 2025 to Oct 2025', ''],
    ['HTML, CSS, JS for Web Developers', 'Coursera', '', ''], ['C for Everyone: Programming Fundamentals', 'Coursera', '', '']]),
  achievements: rows(['icon', 'title', 'description'], [
    ['bi-cpu', 'Final-year academic project', 'Designed an IoT enabled fire monitoring system that combines multiple sensors with AI to detect fires early.'],
    ['bi-mortarboard', 'B.Tech graduate, 2026', 'Completed Electronics and Communication Engineering with a CGPA of 7.3 / 10.'],
    ['bi-code-square', 'Hands-on web development', 'Building responsive websites and web apps, with GitHub used for version control.'],
    ['bi-briefcase', 'Open to opportunities', 'Looking for a Frontend Developer role or internship where I can contribute and learn quickly.']]),
  social: rows(['name', 'icon', 'url'], [['LinkedIn', 'bi-linkedin', 'https://www.linkedin.com/in/kodige-mounika-5a12013b7'],
    ['GitHub', 'bi-github', 'https://github.com/Mounika1522'], ['Email', 'bi-envelope-fill', 'mailto:kodigemounika08@gmail.com']]),
  settings: { siteTitle: 'Kodige Mounika | Frontend Developer Portfolio', footer: 'Built with HTML, CSS, JavaScript and Bootstrap.', theme: 'dark' },
  resume: { name: 'Kodige_Mounika_Java_Developer_Resume.pdf', data: '', path: BUNDLED_RESUME }
});

/* ---------- 3. STORAGE ---------- */
let DB = loadDB();
function loadDB() {
  const base = defaults(), s = store.get(KEY, null);
  if (!s) { store.set(KEY, base); return base; }           // first visit: save the defaults
  for (const k of ['profile', 'about', 'settings', 'resume']) s[k] = { ...base[k], ...(s[k] || {}) };
  return { ...base, ...s };                                // saved data always wins
}
function save() {
  if (store.set(KEY, DB)) return true;
  toast('Storage is full. Use smaller images or PDFs.', 'danger'); return false;
}
const getMessages = () => store.get(MSG_KEY, []);
const setMessages = m => store.set(MSG_KEY, m);
const getVisits = () => store.get(VIS_KEY, []);

/* ---------- 4. PUBLIC WEBSITE ---------- */
function initPublic() {
  const root = document.documentElement;
  root.dataset.bsTheme = store.get('pf2_theme', null) || DB.settings.theme;   // visitor choice wins over the admin default
  const themeIcon = () => $('#themeBtn i').className = 'bi ' + (root.dataset.bsTheme === 'dark' ? 'bi-sun' : 'bi-moon-stars');
  $('#themeBtn').onclick = () => { root.dataset.bsTheme = root.dataset.bsTheme === 'dark' ? 'light' : 'dark'; store.set('pf2_theme', root.dataset.bsTheme); themeIcon(); };

  /* Scroll reveal + animated skill bars */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('show'); $$('.bar i', e.target).forEach(b => b.style.width = b.dataset.w + '%'); io.unobserve(e.target);
  }), { threshold: 0.12 });
  const watch = () => $$('.reveal:not(.show)').forEach(el => io.observe(el));

  const empty = t => `<div class="col-12"><p class="empty">${t}</p></div>`;
  const tl = (arr, a, b) => arr.length ? arr.map(x => `<div class="glass tl-item reveal">${x.duration ? `<span class="tl-date">${esc(x.duration)}</span>` : ''}
    <h3>${esc(x[a])}</h3><p><b>${esc(x[b])}</b></p>${x.description ? `<p>${esc(x.description)}</p>` : ''}</div>`).join('') : '<p class="empty">Nothing added yet.</p>';
  const socials = () => DB.social.filter(s => isLink(s.url)).map(s => `<a href="${esc(s.url)}" ${s.url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"'} aria-label="${esc(s.name)}"><i class="bi ${esc(s.icon)}"></i></a>`).join('');
  const tags = t => csv(t).map(x => `<span>${esc(x)}</span>`).join('');
  const projectButtons = (project, index, details = false) => {
    const github = isProjectUrl(project.github) ? `<button class="btn btn-outline-grad btn-sm" type="button" data-plink="github" data-i="${index}"><i class="bi bi-github"></i> ${details ? 'GitHub repository' : 'GitHub'}</button>` : '';
    const live = isProjectUrl(project.live) ? `<button class="btn btn-outline-grad btn-sm" type="button" data-plink="live" data-i="${index}"><i class="bi bi-box-arrow-up-right"></i> Live demo</button>` : '';
    return github + live;
  };

  let typeTimer;
  function startTyping() {                                  // animated role text
    clearTimeout(typeTimer);
    const roles = csv(DB.profile.roles); if (!roles.length) roles.push(DB.profile.title);
    const el = $('#typed'); let ri = 0, ci = 0, del = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = roles[0]; return; }
    (function tick() {
      const w = roles[ri % roles.length]; ci += del ? -1 : 1; el.textContent = w.slice(0, ci);
      let d = del ? 40 : 85; if (!del && ci === w.length) { del = true; d = 1500; } else if (del && ci === 0) { del = false; ri++; d = 350; }
      typeTimer = setTimeout(tick, d);
    })();
  }

  function render() {
    const { profile: p, about: a, settings: s } = DB, words = p.name.trim().split(/\s+/), big = words.pop() || '';
    document.title = s.siteTitle; themeIcon();
    $('#brand').innerHTML = `${esc(big)}<span>.dev</span>`;
    $('#heroName').innerHTML = `<span class="grad-text">${esc(big)}</span> <small>${esc(words.join(' '))}</small>`;
    $('#heroIntro').textContent = a.summary; $('#avatarFallback').textContent = (words[0] || big)[0] + big[0];
    const profileImg = $('#profileImg');
    if (p.photo) profileImg.src = p.photo;
    else {
      profileImg.removeAttribute('src');
      profileImg.hidden = true;
      $('#avatarFallback').hidden = false;
    }
    $('#heroSocials').innerHTML = $('#footSocials').innerHTML = socials();
    const block = (h, t) => t ? `<div class="about-block"><h3>${h}</h3><p>${esc(t)}</p></div>` : '';
    $('#aboutText').innerHTML = lines(a.text.replace(/\n\n/g, '\n')).map(t => `<p>${esc(t)}</p>`).join('') + block('Career objective', a.objective) + block('Technical interests', a.interests) + block('Career goals', a.goals);
    $('#statCgpa').textContent = a.cgpa || '-'; $('#statGrad').textContent = a.gradYear || '-';
    $('#statProjects').textContent = DB.projects.length; $('#statSkills').textContent = DB.skills.length;
    $('#skillGrid').innerHTML = DB.skills.map(k => {
      const devicon = SKILL_DEVICONS[String(k.name || '').trim().toLowerCase()];
      return `<div class="col-6 col-md-4 reveal"><div class="glass skill"><div class="skill-head"><i class="${skillIconClass(k.name, k.icon)}"${devicon ? ' data-devicon="true"' : ''} aria-hidden="true"></i>${skillIconFallback(k.name)}<b>${esc(k.name)}</b><span>${+k.level}%</span></div>
      <div class="bar" role="progressbar" aria-label="${esc(k.name)} skill level" aria-valuenow="${+k.level}" aria-valuemin="0" aria-valuemax="100"><i data-w="${+k.level}"></i></div></div></div>`;
    }).join('') || empty('No skills added yet.');
    applyDeviconFallbacks();
    $('#projectGrid').innerHTML = DB.projects.map((x, i) => `<div class="col-md-6 col-xl-4 reveal"><article class="pcard h-100">
      <div class="pcard-top">${x.image ? `<img src="${x.image}" alt="${esc(x.title)}">` : `<i class="bi ${esc(x.icon || 'bi-folder2-open')}"></i>`}</div>
      <div class="pcard-body"><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p><div class="tech">${tags(x.tech)}</div>
        <div class="pbtns"><button class="btn btn-grad btn-sm" type="button" data-detail="${i}">View details</button>
        ${projectButtons(x, i)}</div></div></article></div>`).join('') || empty('No projects added yet.');
    $('#timeline').innerHTML = tl(DB.education, 'course', 'institution');
    $('#expList').innerHTML = tl(DB.experience, 'role', 'company');
    $('#certGrid').innerHTML = DB.certifications.map(c => `<div class="col-md-6 col-lg-4 reveal"><div class="glass ach"><i class="bi bi-patch-check"></i><h3>${esc(c.title)}</h3>
      <p>${esc(c.issuer)}${c.date ? ' | ' + esc(c.date) : ''}</p>${c.file && c.file.startsWith('data:image') ? `<img class="cert-img" src="${c.file}" alt="Certificate preview">` : ''}
      ${c.file ? `<a href="#" class="d-inline-block mt-2" data-cert="${c.id}">View certificate</a>` : ''}</div></div>`).join('') || empty('No certifications added yet.');
    $('#achGrid').innerHTML = DB.achievements.map(x => `<div class="col-md-6 col-lg-3 reveal"><div class="glass ach"><i class="bi ${esc(x.icon || 'bi-trophy')}"></i><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p></div></div>`).join('') || empty('No achievements added yet.');
    $('#contactCards').innerHTML = DB.social.filter(x => isLink(x.url)).map(x => `<a class="glass contact-card" href="${esc(x.url)}" ${x.url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener"'}><i class="bi ${esc(x.icon)}"></i><span><b>${esc(x.name)}</b><small>${x.url.startsWith('mailto:') ? 'Write to me' : 'Open my profile'}</small></span></a>`).join('')
      + (p.phone ? `<div class="glass contact-card"><i class="bi bi-telephone-fill"></i><span><b>Phone</b><small>${esc(p.phone)}</small></span></div>` : '')
      + (p.location ? `<div class="glass contact-card"><i class="bi bi-geo-alt-fill"></i><span><b>Location</b><small>${esc(p.location)}</small></span></div>` : '');
    $('#footerText').textContent = `\u00A9 ${new Date().getFullYear()} ${p.name}. ${s.footer}`;
    startTyping(); watch();
  }

  /* Profile photo: show it when it loads, otherwise show initials */
  const img = $('#profileImg'), fb = $('#avatarFallback');
  img.addEventListener('load', () => { img.hidden = false; fb.hidden = true; });
  img.addEventListener('error', () => { img.hidden = true; fb.hidden = false; });

  /* Navbar, back to top, active link */
  addEventListener('scroll', () => { $('#mainNav').classList.toggle('scrolled', scrollY > 20); $('#toTop').classList.toggle('show', scrollY > 450); }, { passive: true });
  $('#toTop').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  $$('#navMenu .nav-link').forEach(a => a.addEventListener('click', () => { const m = bootstrap.Collapse.getInstance($('#navMenu')); if (m && $('#navMenu').classList.contains('show')) m.hide(); }));
  const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && $$('#navMenu .nav-link').forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id))), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section').forEach(s => spy.observe(s));

  /* Project buttons, details popup, certificate viewer (one delegated listener) */
  document.addEventListener('click', async e => {
    const lk = e.target.closest('[data-plink]'), dt = e.target.closest('[data-detail]'), ct = e.target.closest('[data-cert]');
    if (ct) { e.preventDefault(); const c = DB.certifications.find(x => x.id === ct.dataset.cert); if (c && c.file) window.open(await blobUrl(c.file), '_blank'); }
    if (lk) {
      const x = DB.projects[+lk.dataset.i], url = x && (lk.dataset.plink === 'github' ? x.github : x.live);
      if (isProjectUrl(url)) window.open(String(url).trim(), '_blank', 'noopener');
    }
    if (dt) {
      const x = DB.projects[+dt.dataset.detail], obj = lines(x.objectives);
      const links = projectButtons(x, dt.dataset.detail, true);
      $('#detailTitle').textContent = x.title;
      $('#detailBody').innerHTML = `${x.image ? `<img src="${x.image}" alt="${esc(x.title)}">` : ''}<p>${esc(x.description)}</p>${obj.length ? `<h4>Project objectives</h4><ul>${obj.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
        <h4>Technologies used</h4><div class="tech">${tags(x.tech)}</div>${links ? `<div class="pbtns mt-3">${links}</div>` : ''}`;
      bootstrap.Modal.getOrCreateInstance($('#detailModal')).show();
    }
  });

  /* Contact form: validate, save for the admin (same browser only), clear, notify */
  const form = $('#contactForm'), rules = { name: v => v.length >= 2, email: isEmail, subject: v => v.length >= 3, message: v => v.length >= 10 };
  form.addEventListener('submit', e => {
    e.preventDefault(); let ok = true;
    for (const [k, fn] of Object.entries(rules)) { const good = fn(form.elements[k].value.trim()); form.elements[k].classList.toggle('is-invalid', !good); form.elements[k].classList.toggle('is-valid', good); ok = ok && good; }
    if (!ok) return toast('Please fix the highlighted fields.', 'danger');
    const list = getMessages();
    list.unshift({ id: uid(), name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), subject: form.elements.subject.value.trim(), message: form.elements.message.value.trim(), date: new Date().toISOString(), read: false });
    if (!setMessages(list)) return toast('Could not save your message. Please try again.', 'danger');
    form.reset(); $$('.is-valid,.is-invalid', form).forEach(el => el.classList.remove('is-valid', 'is-invalid'));
    toast('Message sent successfully!');
  });
  form.addEventListener('input', e => e.target.classList.remove('is-invalid', 'is-valid'));

  /* Resume: uploaded or bundled PDF first, otherwise a printable resume built from this page */
  $('#dlResume').onclick = async () => {
    const r = DB.resume;
    try {
      let blob = null;
      if (r.data) blob = await (await fetch(r.data)).blob();
      else if (r.path) { const res = await fetch(r.path); if (res.ok && /pdf/i.test(res.headers.get('content-type') || 'pdf')) blob = await res.blob(); }
      if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Kodige_Mounika_Resume.pdf'; a.click(); return; }
    } catch { /* fall through to the printable resume */ }
    const contact = [DB.profile.email, ...DB.social.filter(s => isUrl(s.url)).map(s => s.url)].map(esc).join(' | ');
    $('#printResume').innerHTML = `<h1>${esc(DB.profile.name)}</h1><p class="pr-role">${esc(DB.profile.title)}</p><p class="pr-contact">${contact}</p>
      <h2>Summary</h2><p>${esc(DB.about.summary)}</p><h2>Education</h2>${DB.education.map(e => `<p><b>${esc(e.course)}</b>, ${esc(e.institution)} (${esc(e.duration)})<br>${esc(e.description)}</p>`).join('')}
      <h2>Skills</h2><ul class="pr-skills">${DB.skills.map(s => `<li>${esc(s.name)}</li>`).join('')}</ul>
      <h2>Projects</h2>${DB.projects.map(p => `<p><b>${esc(p.title)}</b><br>${esc(p.description)}<br>Technologies: ${esc(p.tech)}</p>`).join('')}
      <h2>Experience</h2>${DB.experience.map(x => `<p><b>${esc(x.role)}</b>, ${esc(x.company)} (${esc(x.duration)})</p>`).join('')}
      <h2>Certifications</h2><ul>${DB.certifications.map(c => `<li>${esc(c.title)}, ${esc(c.issuer)}</li>`).join('')}</ul>`;
    toast('In the print window, choose "Save as PDF" as the destination.', 'info'); setTimeout(() => print(), 600);
  };

  /* Visitor count (this browser only, one per tab session) and live updates from the admin page */
  if (!sessionStorage.getItem('pf2_counted')) { const v = getVisits(); v.push(Date.now()); store.set(VIS_KEY, v); sessionStorage.setItem('pf2_counted', '1'); }
  addEventListener('storage', e => { if (e.key === KEY) { DB = loadDB(); render(); } });

  /* Loading animation */
  const hideLoader = () => $('#loader').classList.add('done');
  document.readyState === 'complete' ? setTimeout(hideLoader, 300) : addEventListener('load', () => setTimeout(hideLoader, 300));
  setTimeout(hideLoader, 3000);
  render();
}
if (document.body.dataset.page === 'public') initPublic();