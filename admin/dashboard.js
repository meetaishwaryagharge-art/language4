(async () => {
  const $ = id => document.getElementById(id);
  const STATUSES = ['New', 'Contacted', 'Trial Booked', 'Enrolled', 'Closed'];
  if (!firebaseReady()) return location.replace('login.html');

  let auth, db, A, F;
  try {
    const sdk = window.FIREBASE_SDK;
    const { initializeApp } = await import(sdk + 'firebase-app.js');
    A = await import(sdk + 'firebase-auth.js');
    F = await import(sdk + 'firebase-firestore.js');
    const app = initializeApp(window.FIREBASE_CONFIG);
    auth = A.getAuth(app);
    db = F.getFirestore(app);
  } catch (err) {
    console.error(err);
    $('boot').textContent = 'Could not load Firebase. Check your internet connection and refresh.';
    return;
  }

  let all = [], current = null, stop = null;
  const msg = text => { $('msg').textContent = text || ''; };
  const date = e => e.createdAt ? e.createdAt.toDate() : new Date();
  const fmt = d => d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  // Visitor-supplied text is always set with textContent, never as HTML
  const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? '' }, props);

  A.onAuthStateChanged(auth, async user => {
    if (stop) { stop(); stop = null; }
    if (!user) return location.replace('login.html');
    try {
      const admin = await F.getDoc(F.doc(db, 'admins', user.uid));
      if (!admin.exists()) { await A.signOut(auth); return location.replace('login.html?denied=1'); }
    } catch (err) {
      console.error(err);
      $('boot').textContent = 'Could not verify admin access. Check that the Firestore rules are published, then refresh.';
      return;
    }
    $('boot').hidden = true;
    $('app').hidden = false;
    $('who').textContent = user.email;
    stop = F.onSnapshot(F.query(F.collection(db, 'enquiries'), F.orderBy('createdAt', 'desc')), snap => {
      all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      render();
    }, err => { console.error(err); msg('Could not load enquiries: ' + err.code); });
  });

  function filtered() {
    const q = $('q').value.trim().toLowerCase();
    const s = $('f-status').value, l = $('f-lang').value, t = $('f-type').value;
    return all.filter(e =>
      (!s || e.status === s) && (!l || e.language === l) && (!t || e.trialType === t) &&
      (!q || [e.name, e.phone, e.email].join(' ').toLowerCase().includes(q)));
  }

  function render() {
    const now = new Date();
    $('s-total').textContent = all.length;
    $('s-new').textContent = all.filter(e => e.status === 'New').length;
    $('s-month').textContent = all.filter(e => date(e).getMonth() === now.getMonth() && date(e).getFullYear() === now.getFullYear()).length;
    $('s-enrolled').textContent = all.filter(e => e.status === 'Enrolled').length;

    const list = filtered();
    $('rows').replaceChildren(...list.map(e => {
      const tr = el('tr');
      const name = el('td', e.name); name.append(el('small', e.learner));
      const contact = el('td');
      contact.append(el('a', e.phone, { href: 'tel:' + String(e.phone).replace(/[^\d+]/g, '') }));
      contact.append(el('small', e.email));
      const course = el('td', e.language); course.append(el('small', e.trialType));
      const select = el('select', '', { ariaLabel: 'Status of ' + e.name });
      STATUSES.forEach(s => select.append(el('option', s)));
      select.value = e.status;
      select.addEventListener('change', () => update(e.id, { status: select.value }));
      const status = el('td'); status.append(select);
      const view = el('button', 'View', { className: 'btn ghost small' });
      view.addEventListener('click', () => open(e));
      const action = el('td'); action.append(view);
      tr.append(el('td', fmt(date(e))), name, contact, course, status, action);
      return tr;
    }));
    $('empty').hidden = list.length > 0;
    $('empty').textContent = all.length ? 'No enquiries match these filters.' : 'No enquiries yet.';
  }

  async function update(id, data) {
    msg('');
    try { await F.updateDoc(F.doc(db, 'enquiries', id), data); return true; }
    catch (err) { console.error(err); msg('Could not save the change: ' + err.code); render(); return false; }
  }

  function open(e) {
    current = e;
    const rows = { Date: fmt(date(e)), Name: e.name, Phone: e.phone, Email: e.email, Language: e.language,
      'Trial type': e.trialType, Learner: e.learner, Message: e.message, 'Sent from': e.source, Status: e.status };
    $('details').replaceChildren(...Object.entries(rows).flatMap(([k, v]) => [el('dt', k), el('dd', v || '-')]));
    $('notes').value = e.notes || '';
    $('view').showModal();
  }

  ['q', 'f-status', 'f-lang', 'f-type'].forEach(id => $(id).addEventListener('input', render));
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $('logout').addEventListener('click', () => A.signOut(auth));
  $('save').addEventListener('click', async () => { await update(current.id, { notes: $('notes').value.trim() }); $('view').close(); });
  $('del').addEventListener('click', async () => {
    if (!confirm('Delete the enquiry from ' + current.name + '? This cannot be undone.')) return;
    try { await F.deleteDoc(F.doc(db, 'enquiries', current.id)); }
    catch (err) { console.error(err); msg('Could not delete: ' + err.code); }
    $('view').close();
  });

  $('add').addEventListener('click', () => { $('new-form').reset(); $('new').showModal(); });
  $('new-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    try {
      const saving = F.addDoc(F.collection(db, 'enquiries'), { ...data, source: 'Added by admin', status: 'New', createdAt: F.serverTimestamp() });
      $('new').close();
      await saving;
    } catch (err) { console.error(err); msg('Could not add the enquiry: ' + err.code); }
  });

  $('export').addEventListener('click', () => {
    // A leading tab stops Excel from running visitor text as a formula
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = '\t' + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const head = ['Date', 'Name', 'Phone', 'Email', 'Language', 'Trial Type', 'Learner', 'Message', 'Source', 'Status', 'Notes'];
    const lines = filtered().map(e => [fmt(date(e)), e.name, e.phone, e.email, e.language, e.trialType, e.learner, e.message, e.source, e.status, e.notes].map(cell).join(','));
    const blob = new Blob(['\ufeff' + [head.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = el('a', '', { href: URL.createObjectURL(blob), download: 'enquiries.csv' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
})();
