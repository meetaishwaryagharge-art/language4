(async () => {
  const $ = id => document.getElementById(id);
  const form = $('login'), msg = $('msg'), btn = form.querySelector('[type=submit]');
  const fail = text => { msg.textContent = text; };
  form.addEventListener('submit', e => e.preventDefault());

  if (!firebaseReady()) { btn.disabled = true; return fail('Firebase is not connected yet. Follow SETUP.md.'); }

  let auth, A;
  try {
    const sdk = window.FIREBASE_SDK;
    const { initializeApp } = await import(sdk + 'firebase-app.js');
    A = await import(sdk + 'firebase-auth.js');
    auth = A.getAuth(initializeApp(window.FIREBASE_CONFIG));
  } catch (err) {
    console.error(err);
    return fail('Could not load Firebase. Check your internet connection.');
  }

  if (new URLSearchParams(location.search).has('denied')) fail('This account does not have admin access.');
  A.onAuthStateChanged(auth, user => { if (user) location.replace('dashboard.html'); });

  form.addEventListener('submit', async () => {
    btn.disabled = true; fail('');
    try {
      await A.signInWithEmailAndPassword(auth, form.elements.email.value.trim(), form.elements.password.value);
    } catch (err) {
      console.error(err);
      fail(err.code === 'auth/too-many-requests' ? 'Too many attempts. Please try again later.'
        : err.code === 'auth/network-request-failed' ? 'Network error. Check your connection.'
        : 'Login failed. Check your email and password.');
      btn.disabled = false;
    }
  });

  $('forgot').addEventListener('click', async () => {
    const email = form.elements.email.value.trim();
    if (!email) return fail('Enter your email first, then click "Forgot password?".');
    try {
      await A.sendPasswordResetEmail(auth, email);
      fail('If this email has an account, a reset link has been sent.');
    } catch (err) { console.error(err); fail('Could not send the reset link.'); }
  });
})();
