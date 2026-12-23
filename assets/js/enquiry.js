/* Each enquiry goes to WhatsApp (visitor presses Send), to the email below
   (sent automatically by formsubmit.co) and, once Firebase is connected, to the
   admin dashboard. */
(() => {
  const EMAIL = 'Shrutimarathe19@gmail.com';
  const WHATSAPP = '919702009290'; // country code + number, digits only

  const whatsappLink = data => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(
    '*New enquiry from website*\n' + Object.entries(data).filter(([, v]) => v).map(([k, v]) => k + ': ' + v).join('\n'));

  async function email(data) {
    const res = await fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, email: data.Email, _subject: 'New enquiry: ' + (data.Language || 'Website'), _template: 'table' })
    });
    const out = await res.json();
    if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || 'Email not sent');
  }

  async function save(data) {
    const sdk = window.FIREBASE_SDK;
    const { initializeApp, getApps } = await import(sdk + 'firebase-app.js');
    const fs = await import(sdk + 'firebase-firestore.js');
    const app = getApps()[0] || initializeApp(window.FIREBASE_CONFIG);
    const clip = (v, n) => String(v || '').trim().slice(0, n);
    await fs.addDoc(fs.collection(fs.getFirestore(app), 'enquiries'), {
      name: clip(data.Name, 100),
      phone: clip(data.Phone, 20),
      email: clip(data.Email, 150),
      language: clip(data.Language, 30),
      trialType: clip(data['Trial Type'], 30),
      learner: clip(data.Learner, 80),
      message: clip(data.Message, 2000),
      source: clip(location.pathname.split('/').pop() || 'index.html', 100),
      status: 'New',
      createdAt: fs.serverTimestamp()
    });
  }

  const limit = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 10000))]);

  /* Used by the trial popup and the contact page form. Fills the status line. */
  window.sendEnquiry = async (form, note) => {
    const data = Object.fromEntries(new FormData(form));
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;

    // Open WhatsApp first: browsers block new tabs opened after waiting
    const link = whatsappLink(data);
    const tab = window.open(link, '_blank');
    if (tab) tab.opener = null;
    note.textContent = 'Sending…';

    const jobs = [limit(email(data))];
    if (window.firebaseReady && window.firebaseReady()) jobs.push(limit(save(data)));
    const results = await Promise.allSettled(jobs);
    results.forEach(r => { if (r.status === 'rejected') console.error(r.reason); });
    btn.disabled = false;

    const addLink = (text, href) => {
      const a = document.createElement('a');
      a.href = href; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = text;
      a.style.cssText = 'display:inline-block;margin-right:16px;text-decoration:underline;font-weight:700';
      note.append(a);
    };
    const emailed = results[0].status === 'fulfilled';
    note.textContent = (emailed ? 'Thank you! Your enquiry has been emailed to us. ' : 'The email could not be sent. ')
      + 'Please also press Send in WhatsApp. ';
    addLink('Open WhatsApp', link);
    if (!emailed) {
      const body = Object.entries(data).map(([k, v]) => k + ': ' + v).join('\n');
      addLink('Send by email', 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Free trial enquiry') + '&body=' + encodeURIComponent(body));
    } else form.reset();
    // New tab was blocked: open WhatsApp in this tab instead
    if (!tab) location.href = link;
  };
})();
