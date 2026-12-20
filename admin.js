'use strict';
/* =====================================================================
   admin.js - login + full-screen dashboard (uses DB, save, toast ... from script.js)
   DEMO ONLY: frontend login and LocalStorage are NOT secure authentication.
   ===================================================================== */
const AUTH_KEY = 'pf2_auth', SESSION = 'pf2_admin_session';
const sha256 = async t => crypto.subtle ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('') : 'plain:' + t;
async function getAuth() {
  let a = store.get(AUTH_KEY, null);

  if (!a) {
    a = {
      email: 'kodigemounika08@gmail.com',
      hash: await sha256('Admin@123')
    };

    store.set(AUTH_KEY, a);
  }

  return a;
}

const isAuthed = () => sessionStorage.getItem(SESSION) === '1';

/* ---------- Configuration: menu, icon lists, forms, CRUD sections ---------- */
const NAV = [['overview', 'Dashboard overview', 'bi-speedometer2'], ['profile', 'Profile management', 'bi-person'], ['about', 'About management', 'bi-card-text'], ['skills', 'Skills management', 'bi-stars'],
  ['education', 'Education management', 'bi-mortarboard'], ['experience', 'Experience management', 'bi-briefcase'], ['projects', 'Projects management', 'bi-kanban'], ['certifications', 'Certifications management', 'bi-patch-check'],
  ['achievements', 'Achievements management', 'bi-trophy'], ['resume', 'Resume management', 'bi-file-earmark-pdf'], ['social', 'Social links management', 'bi-share'],
  ['settings', 'Theme and website settings', 'bi-gear'], ['messages', 'Contact messages', 'bi-chat-dots'], ['logout', 'Logout', 'bi-box-arrow-left']];
const ICON_SKILL = [['bi-filetype-html', 'HTML'], ['bi-filetype-css', 'CSS'], ['bi-filetype-js', 'JavaScript'], ['bi-bootstrap', 'Bootstrap'], ['bi-filetype-jsx', 'React'], ['bi-filetype-java', 'Java'], ['bi-filetype-py', 'Python'], ['bi-database', 'Database'], ['bi-github', 'Git / GitHub'], ['bi-code-slash', 'Code'], ['bi-terminal', 'Tools'],
  ['devicon-nodejs-plain', 'Node.js'], ['devicon-express-original', 'Express.js'], ['devicon-postgresql-plain', 'PostgreSQL'], ['devicon-prisma-original', 'Prisma ORM']];
const ICON_GEN = [['bi-folder2-open', 'Folder'], ['bi-fire', 'Fire'], ['bi-egg-fried', 'Food'], ['bi-cart', 'Shop'], ['bi-window', 'Web page'], ['bi-cpu', 'Hardware'], ['bi-trophy', 'Trophy'], ['bi-mortarboard', 'Education'], ['bi-code-square', 'Code'], ['bi-briefcase', 'Briefcase'], ['bi-award', 'Award']];
const ICON_SOC = [['bi-linkedin', 'LinkedIn'], ['bi-github', 'GitHub'], ['bi-envelope-fill', 'Email'], ['bi-twitter-x', 'X'], ['bi-instagram', 'Instagram'], ['bi-globe', 'Website']];
const FORMS = {                                             // single-record pages
  profile: { obj: () => DB.profile, fields: [{ k: 'name', l: 'Profile name', req: 1 }, { k: 'title', l: 'Professional title', req: 1 }, { k: 'roles', l: 'Typing roles on the home page (comma separated)' },
    { k: 'email', l: 'Email address', type: 'email', req: 1 }, { k: 'phone', l: 'Phone number' }, { k: 'location', l: 'Location' }, { k: 'photo', l: 'Profile photo (max 1 MB)', type: 'file', accept: 'image/*', mb: 1 }] },
  about: { obj: () => DB.about, fields: [{ k: 'summary', l: 'Home page introduction', type: 'textarea', req: 1 }, { k: 'text', l: 'About me (leave a blank line between paragraphs)', type: 'textarea', req: 1 },
    { k: 'objective', l: 'Career objective', type: 'textarea' }, { k: 'interests', l: 'Technical interests', type: 'textarea' }, { k: 'goals', l: 'Career goals', type: 'textarea' }, { k: 'cgpa', l: 'CGPA (shown in the About stats)' }, { k: 'gradYear', l: 'Graduation year (shown in the About stats)' }] },
  settings: { obj: () => DB.settings, fields: [{ k: 'siteTitle', l: 'Website title', req: 1 }, { k: 'footer', l: 'Footer text' }, { k: 'theme', l: 'Default website theme', type: 'select', opts: [['dark', 'Dark'], ['light', 'Light']] }] }
};
const CRUD = {
  skills: { one: 'skill', uniq: 'name', cols: [['name', 'Skill'], ['level', 'Level %']], fields: [{ k: 'name', l: 'Skill name', req: 1 }, { k: 'level', l: 'Percentage (0 to 100)', type: 'number', req: 1 }, { k: 'icon', l: 'Icon', type: 'select', opts: ICON_SKILL }] },
  education: { one: 'education', uniq: 'course', cols: [['course', 'Course'], ['institution', 'Institution'], ['duration', 'Duration']], fields: [{ k: 'course', l: 'Course', req: 1 }, { k: 'institution', l: 'Institution', req: 1 }, { k: 'duration', l: 'Duration' }, { k: 'description', l: 'Description or percentage', type: 'textarea' }] },
  experience: { one: 'experience', cols: [['role', 'Role'], ['company', 'Company'], ['duration', 'Duration']], fields: [{ k: 'company', l: 'Company or organization', req: 1 }, { k: 'role', l: 'Designation', req: 1 }, { k: 'duration', l: 'Duration' }, { k: 'description', l: 'Description', type: 'textarea' }] },
  projects: { one: 'project', uniq: 'title', cols: [['title', 'Title'], ['tech', 'Technologies']], fields: [{ k: 'title', l: 'Title', req: 1 }, { k: 'icon', l: 'Icon (shown when there is no image)', type: 'select', opts: ICON_GEN }, { k: 'description', l: 'Description', type: 'textarea', req: 1 },
    { k: 'tech', l: 'Technologies (comma separated)', req: 1 }, { k: 'objectives', l: 'Objectives (one per line, optional)', type: 'textarea' }, { k: 'github', l: 'GitHub repository link', type: 'url' }, { k: 'live', l: 'Live demo link', type: 'url' }, { k: 'image', l: 'Project image (max 1 MB)', type: 'file', accept: 'image/*', mb: 1 }] },
  certifications: { one: 'certificate', uniq: 'title', cols: [['title', 'Title'], ['issuer', 'Issuer'], ['date', 'Completion']], fields: [{ k: 'title', l: 'Certificate name', req: 1 }, { k: 'issuer', l: 'Issuing organization', req: 1 }, { k: 'date', l: 'Completion details' }, { k: 'file', l: 'Certificate image or PDF (max 1.5 MB)', type: 'file', accept: 'image/*,application/pdf', mb: 1.5 }] },
  achievements: { one: 'achievement', uniq: 'title', cols: [['title', 'Title'], ['description', 'Description']], fields: [{ k: 'title', l: 'Title', req: 1 }, { k: 'icon', l: 'Icon', type: 'select', opts: ICON_GEN }, { k: 'description', l: 'Description', type: 'textarea' }] },
  social: { one: 'social link', uniq: 'name', cols: [['name', 'Name'], ['url', 'Link']], fields: [{ k: 'name', l: 'Name (for example LinkedIn)', req: 1 }, { k: 'icon', l: 'Icon', type: 'select', opts: ICON_SOC }, { k: 'url', l: 'Link (https://... or mailto:you@example.com)', type: 'link', req: 1 }] }
};
let current = 'overview', msgQuery = '', msgFilter = 'all';

/* ---------- Login / logout ---------- */
function showView(v) { $('#loginView').hidden = v !== 'login'; $('#dashView').hidden = v !== 'dash'; if (v === 'login') { $('#loginForm').hidden = false; $('#resetBox').hidden = true; } }
function openDash() { showView('dash'); $('#sideNav').innerHTML = NAV.map(([k, l, i]) => `<button type="button" data-v="${k}"><i class="bi ${i}"></i>${l}</button>`).join(''); go('overview'); }
function logout() { sessionStorage.removeItem(SESSION); showView('login'); toast('Logged out.'); }
function initAuth() {
  $('#showPass').onclick = () => { const i = $('#lPass'); i.type = i.type === 'password' ? 'text' : 'password'; $('#showPass i').className = 'bi ' + (i.type === 'password' ? 'bi-eye' : 'bi-eye-slash'); };
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const a = await getAuth(), err = $('#loginError');
    if (!$('#lEmail').value.trim() || !$('#lPass').value) { err.textContent = 'Enter your email and password.'; return; }
    if ($('#lEmail').value.trim().toLowerCase() === a.email && await sha256($('#lPass').value) === a.hash) { sessionStorage.setItem(SESSION, '1'); err.textContent = ''; $('#lPass').value = ''; openDash(); }
    else err.textContent = 'Wrong email or password.';
  });
  $('#forgotBtn').onclick = () => { $('#loginForm').hidden = true; $('#resetBox').hidden = false; };
  $('#backLogin').onclick = () => showView('login');
  $('#resetBtn').onclick = async () => {
    if (!confirm('Restore the default admin login? Portfolio data is not changed. (A real site needs an emailed reset link.)')) return;
    localStorage.removeItem(AUTH_KEY); await getAuth(); toast('Default login restored.', 'warning'); showView('login');
  };
}

/* ---------- Views ---------- */
function go(v) {
  if (v === 'logout') return logout();
  current = v; $$('#sideNav button').forEach(b => b.classList.toggle('active', b.dataset.v === v));
  $('#viewTitle').textContent = NAV.find(n => n[0] === v)[1]; $('#sidebar').classList.remove('open');
  const html = FORMS[v] ? formCard(v) : CRUD[v] ? crudList(v) : { overview, resume, messages: messagesView }[v]();
  $('#adminMain').innerHTML = html + (v === 'settings' ? authForm() : ''); $('#adminMain').scrollTop = 0;
  if (v === 'messages') { $('#msgSearch').value = msgQuery; $('#msgFilter').value = msgFilter; drawMessages(); }
}
const stat = (i, n, l) => `<div class="col-6 col-xl-3"><div class="glass stat"><i class="bi ${i}"></i><div><b>${n}</b><small class="text-muted-2">${l}</small></div></div></div>`;
function overview() {
  const v = getVisits(), now = Date.now(), d0 = new Date().setHours(0, 0, 0, 0), m0 = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime(), m = getMessages();
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return [d.toLocaleDateString(undefined, { weekday: 'short' }), v.filter(t => t >= +d && t < +d + 864e5).length]; });
  const mx = Math.max(1, ...days.map(d => d[1]));
  return `<div class="alert alert-warning">Visitor numbers are <b>estimates</b> counted in this browser only. They are not verified website-wide analytics.</div>
  <div class="row g-3">${stat('bi-people', v.length, 'Total visitors')}${stat('bi-calendar-day', v.filter(t => t >= d0).length, "Today's visitors")}${stat('bi-calendar-week', v.filter(t => t >= now - 6048e5).length, 'Last 7 days')}${stat('bi-calendar-month', v.filter(t => t >= m0).length, 'This month')}
  ${stat('bi-kanban', DB.projects.length, 'Projects')}${stat('bi-stars', DB.skills.length, 'Skills')}${stat('bi-chat-dots', m.length, 'Messages')}${stat('bi-envelope-exclamation', m.filter(x => !x.read).length, 'Unread messages')}</div>
  <div class="glass p-4 mt-4"><h2 class="h6">Visitors, last 7 days (estimate)</h2><div class="chart">${days.map(([l, n]) => `<div><span style="height:${n / mx * 80}%"></span><small>${l} ${n}</small></div>`).join('')}</div></div>`;
}

/* Generic form builder */
const fieldHTML = (f, v) => {
  const id = 'f_' + f.k, a = `class="form-control" id="${id}" name="${f.k}"`;
  const c = f.type === 'textarea' ? `<textarea ${a} rows="4">${esc(v)}</textarea>`
    : f.type === 'select' ? `<select class="form-select" id="${id}" name="${f.k}">${f.opts.map(([o, l]) => `<option value="${o}" ${o === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`
    : f.type === 'file' ? `<input type="file" ${a} accept="${f.accept}">${v ? (v.startsWith('data:image') ? `<img class="pv mt-2 rounded" style="max-height:140px" src="${v}" alt="Current image">` : '<div class="form-text">A file is saved. Choose another to replace it.</div>') : ''}`
    : `<input ${a} type="${f.type === 'link' || f.type === 'url' ? 'text' : f.type || 'text'}" value="${esc(v)}" ${f.type === 'number' ? 'min="0" max="100"' : ''}>`;
  return `<div class="mb-3"><label class="form-label" for="${id}">${f.l}${f.req ? ' *' : ''}</label>${c}</div>`;
};
async function collect(form, fields, old = {}) {            // read + validate; throws a readable Error
  const out = {};
  for (const f of fields) {
    const el = form.elements[f.k];
    if (f.type === 'file') { out[f.k] = old[f.k] || ''; if (el.files[0]) out[f.k] = await readFile(el.files[0], f.mb); continue; }
    const v = el.value.trim();
    if (f.req && !v) throw new Error(`${f.l.replace(/ \(.*/, '')} is required.`);
    if (f.type === 'url' && v && !isUrl(v)) throw new Error('Links must start with http:// or https://');
    if (f.type === 'link' && !isLink(v)) throw new Error('Use an https:// link or mailto:you@example.com');
    if (f.type === 'email' && !isEmail(v)) throw new Error('Enter a valid email address.');
    if (f.type === 'number') { const n = Number(v); if (v === '' || !(n >= 0 && n <= 100)) throw new Error('Percentage must be between 0 and 100.'); out[f.k] = n; continue; }
    out[f.k] = v;
  }
  return out;
}
function commit(mutator) {                                   // change data, save, roll back if saving fails
  const snap = JSON.stringify(DB); mutator();
  if (!save()) { DB = JSON.parse(snap); return false; }
  return true;
}
const formCard = k => `<form class="glass p-4" data-form="${k}" novalidate style="max-width:760px">${FORMS[k].fields.map(f => fieldHTML(f, FORMS[k].obj()[f.k])).join('')}
  <button class="btn btn-accent" type="submit">Save changes</button> <button class="btn btn-outline-accent" type="button" data-act="cancel">Cancel</button></form>`;
const authForm = () => `<form class="glass p-4 mt-4" data-form="auth" novalidate style="max-width:760px"><h2 class="h6">Change admin login (demo only)</h2>
  <label class="form-label" for="nEmail">Admin email</label><input class="form-control mb-2" id="nEmail" type="email" autocomplete="username">
  <label class="form-label" for="nPass">New password (at least 8 characters)</label><input class="form-control mb-3" id="nPass" type="password" autocomplete="new-password"><button class="btn btn-accent">Update login</button></form>`;
function crudList(key) {
  const c = CRUD[key], r = DB[key];
  return `<div class="d-flex justify-content-between mb-3"><h2 class="h5 m-0">${r.length} ${c.one}${r.length === 1 ? '' : 's'}</h2><button class="btn btn-accent" data-act="add"><i class="bi bi-plus-lg me-1"></i>Add ${c.one}</button></div>
  <div class="glass table-responsive"><table class="table align-middle m-0"><thead><tr>${c.cols.map(x => `<th>${x[1]}</th>`).join('')}<th class="text-end">Actions</th></tr></thead><tbody>
  ${r.map(x => `<tr>${c.cols.map(y => `<td>${esc(String(x[y[0]] ?? '').slice(0, 70))}</td>`).join('')}<td class="text-end text-nowrap" data-id="${x.id}"><button class="btn btn-sm btn-outline-accent" data-act="edit">Edit</button> <button class="btn btn-sm btn-outline-danger" data-act="del">Delete</button></td></tr>`).join('') || `<tr><td colspan="9" class="empty">Nothing here yet. Click "Add ${c.one}".</td></tr>`}</tbody></table></div>`;
}
function openForm(key, id) {
  const c = CRUD[key], old = id ? DB[key].find(r => r.id === id) : {};
  $('#crudModal .modal-content').innerHTML = `<form novalidate><div class="modal-header"><h2 class="modal-title h5">${id ? 'Edit' : 'Add'} ${c.one}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>
  <div class="modal-body">${c.fields.map(f => fieldHTML(f, old[f.k] ?? '')).join('')}</div><div class="modal-footer"><button type="button" class="btn btn-outline-accent" data-bs-dismiss="modal">Cancel</button><button class="btn btn-accent" type="submit">Save ${c.one}</button></div></form>`;
  const m = bootstrap.Modal.getOrCreateInstance('#crudModal'); m.show();
  $('#crudModal form').onsubmit = async e => {
    e.preventDefault();
    try {
      const v = await collect(e.target, c.fields, old);
      if (c.uniq && DB[key].some(r => r.id !== id && String(r[c.uniq]).toLowerCase() === String(v[c.uniq]).toLowerCase())) throw new Error(`A ${c.one} with this ${c.uniq} already exists.`);
      if (commit(() => id ? Object.assign(DB[key].find(r => r.id === id), v) : DB[key].push({ id: uid(), ...v }))) { m.hide(); go(key); toast('Saved. The website is updated.'); }
    } catch (err) { toast(err.message, 'danger'); }
  };
}

/* Resume */
const hasResume = () => !!(DB.resume.data || DB.resume.path);
function resume() {
  const r = DB.resume;
  return `<div class="glass p-4" style="max-width:640px"><p>${hasResume() ? `Active resume: <b>${esc(r.name)}</b> ${r.data ? '(uploaded)' : '(bundled file)'}` : 'No active resume. The Download Resume button will build a printable resume instead.'}</p>
  <label class="form-label" for="resumeFile">Upload or replace resume (PDF, max 2 MB)</label><input class="form-control mb-3" type="file" id="resumeFile" accept="application/pdf">
  <div class="d-flex gap-2 flex-wrap"><button class="btn btn-accent" data-act="resumeSave">Save resume</button>${hasResume() ? '<button class="btn btn-outline-accent" data-act="resumeView">Preview</button><button class="btn btn-outline-accent" data-act="resumeDl">Download</button><button class="btn btn-outline-danger" data-act="resumeDel">Delete</button>' : ''}</div></div>`;
}
async function resumeUrl() { return DB.resume.data ? blobUrl(DB.resume.data) : DB.resume.path; }

/* Messages (read fresh from storage every time, because visitors write to them) */
const messagesView = () => `<div class="d-flex gap-2 mb-3"><span class="badge text-bg-secondary fs-6" id="mTotal"></span><span class="badge text-bg-warning fs-6" id="mUnread"></span></div>
  <p class="small text-muted-2">Only messages sent from this same browser appear here (LocalStorage is per browser).</p>
  <div class="row g-2 mb-3"><div class="col-md-8"><input id="msgSearch" class="form-control" placeholder="Search name, email, subject or message" aria-label="Search messages"></div>
  <div class="col-md-4"><select id="msgFilter" class="form-select" aria-label="Filter messages"><option value="all">All messages</option><option value="unread">Unread only</option><option value="read">Read only</option></select></div></div><div id="msgList"></div>`;
function drawMessages() {
  const all = getMessages(), q = msgQuery.toLowerCase();
  $('#mTotal').textContent = `Total ${all.length}`; $('#mUnread').textContent = `Unread ${all.filter(m => !m.read).length}`;
  const list = all.filter(m => (msgFilter === 'all' || (msgFilter === 'read') === m.read) && (!q || [m.name, m.email, m.subject, m.message].some(x => String(x).toLowerCase().includes(q))));
  $('#msgList').innerHTML = list.map(m => `<div class="glass msg ${m.read ? '' : 'unread'}" data-id="${m.id}"><div class="d-flex justify-content-between flex-wrap gap-2"><b>${esc(m.name)}</b><span class="badge ${m.read ? 'text-bg-secondary' : 'text-bg-success'}">${m.read ? 'Read' : 'Unread'}</span></div>
    <div class="small text-muted-2 mb-2"><a href="mailto:${esc(m.email)}">${esc(m.email)}</a> | ${esc(new Date(m.date).toLocaleString())}</div><div class="fw-semibold">${esc(m.subject)}</div><p style="white-space:pre-wrap" class="mb-3">${esc(m.message)}</p>
    <button class="btn btn-sm btn-outline-accent" data-act="msgtoggle">Mark as ${m.read ? 'unread' : 'read'}</button> <button class="btn btn-sm btn-outline-danger" data-act="msgdel">Delete</button></div>`).join('') || '<p class="empty">No messages to show.</p>';
}

/* ---------- Listeners (each registered once) ---------- */
function initDashboard() {
  const main = $('#adminMain');
  $('#sideNav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.v); });
  $('#sideToggle').onclick = () => $('#sidebar').classList.toggle('open');
  const setTheme = t => { document.documentElement.dataset.bsTheme = t; store.set('pf2_admin_theme', t); $('#adminTheme i').className = 'bi ' + (t === 'dark' ? 'bi-sun' : 'bi-moon-stars'); };
  setTheme(store.get('pf2_admin_theme', 'dark')); $('#adminTheme').onclick = () => setTheme(document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark');
  $('#resumeModal').addEventListener('hidden.bs.modal', () => { $('#resumeFrame').src = 'about:blank'; });
  document.addEventListener('change', e => {                 // image preview before saving
    const i = e.target, f = i.type === 'file' && i.files[0]; if (!f || !f.type.startsWith('image/')) return;
    let p = i.parentNode.querySelector('.pv'); if (!p) { p = document.createElement('img'); p.className = 'pv mt-2 rounded'; p.style.maxHeight = '140px'; i.after(p); }
    p.src = URL.createObjectURL(f); p.alt = 'Preview of the selected image';
  });
  main.addEventListener('input', e => { if (e.target.id === 'msgSearch') { msgQuery = e.target.value; drawMessages(); } });
  main.addEventListener('change', e => { if (e.target.id === 'msgFilter') { msgFilter = e.target.value; drawMessages(); } });
  main.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, k = f.dataset.form; if (!k) return;
    try {
      if (k === 'auth') {
        const em = $('#nEmail').value.trim().toLowerCase(), pw = $('#nPass').value;
        if (!isEmail(em) || pw.length < 8) throw new Error('Enter a valid email and a password of at least 8 characters.');
        store.set(AUTH_KEY, { email: em, hash: await sha256(pw) }); f.reset(); return toast('Admin login updated.');
      }
      const v = await collect(f, FORMS[k].fields, FORMS[k].obj());
      if (commit(() => Object.assign(FORMS[k].obj(), v))) { toast('Saved. The website is updated.'); go(k); }
    } catch (err) { toast(err.message, 'danger'); }
  });
  main.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, id = b.closest('[data-id]')?.dataset.id;
    if (act === 'cancel') return go(current);
    if (act === 'add') return openForm(current);
    if (act === 'edit') return openForm(current, id);
    if (act === 'del') { if (confirm('Delete this item? This cannot be undone.') && commit(() => DB[current] = DB[current].filter(r => r.id !== id))) { go(current); toast('Deleted.'); } return; }
    if (act === 'msgtoggle' || act === 'msgdel') {
      let all = getMessages();
      if (act === 'msgdel') { if (!confirm('Delete this message?')) return; all = all.filter(m => m.id !== id); } else all = all.map(m => m.id === id ? { ...m, read: !m.read } : m);
      setMessages(all); return drawMessages();
    }
    if (act === 'resumeSave') {
      const f = $('#resumeFile').files[0]; if (!f || f.type !== 'application/pdf') return toast('Choose a PDF file.', 'danger');
      if (hasResume() && !confirm('Replace the current resume? The old one will no longer be used.')) return;
      try { const data = await readFile(f, 2); if (commit(() => DB.resume = { name: f.name, data, path: '' })) { go('resume'); toast('Resume replaced. Visitors now get the new file.'); } } catch (err) { toast(err.message, 'danger'); } return;
    }
    if (act === 'resumeView') { $('#resumeFrame').src = await resumeUrl(); return bootstrap.Modal.getOrCreateInstance('#resumeModal').show(); }
    if (act === 'resumeDl') { const a = document.createElement('a'); a.href = await resumeUrl(); a.download = 'Kodige_Mounika_Resume.pdf'; a.click(); return; }
    if (act === 'resumeDel' && confirm('Delete the active resume? Visitors will get a printable resume instead.') && commit(() => DB.resume = { name: '', data: '', path: '' })) go('resume');
  });
  addEventListener('storage', e => {                         // a visitor message or visit arrived in another tab
    if (!isAuthed()) return;
    if (e.key === MSG_KEY && current === 'messages') drawMessages(); else if ((e.key === MSG_KEY || e.key === VIS_KEY) && current === 'overview') go('overview');
  });
}

initAuth(); initDashboard();
getAuth().then(() => isAuthed() ? openDash() : showView('login'));