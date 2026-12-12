/* ==========================================================================
   EduTrack Simulated Authentication (LocalStorage Session)
   Note: Client-side simulation only — not production authentication.
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  let selectedRole = 'student';

  function getSession() {
    try {
      const raw = localStorage.getItem(ns.Store.SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(session) {
    localStorage.setItem(ns.Store.SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(ns.Store.SESSION_KEY);
  }

  function authenticate(role, identifier, password) {
    const idClean = String(identifier || '').trim().toLowerCase();
    const pass = String(password || '');

    if (!idClean || !pass) {
      return { ok: false, error: 'Please enter both your identifier and password.' };
    }

    const state = ns.Store.getState();

    if (role === 'student') {
      const student = state.students.find(
        (s) => s.rollNo.toLowerCase() === idClean || s.email.toLowerCase() === idClean
      );
      if (!student || student.password !== pass) {
        return { ok: false, error: 'Invalid student roll number/email or password.' };
      }
      const session = { role: 'student', userId: student.id, name: student.name };
      setSession(session);
      return { ok: true, session };
    }

    if (role === 'faculty') {
      const fac = state.faculty.find((f) => f.email.toLowerCase() === idClean);
      if (!fac || fac.password !== pass) {
        return { ok: false, error: 'Invalid faculty email or password.' };
      }
      const session = { role: 'faculty', userId: fac.id, name: fac.name };
      setSession(session);
      return { ok: true, session };
    }

    return { ok: false, error: 'Unsupported role.' };
  }

  function renderDemoCredentials() {
    const container = document.getElementById('demo-cred-list');
    if (!container) return;

    const creds =
      selectedRole === 'student'
        ? [
            { label: 'Aarav Sharma (Sem 5 CSE)', id: '2201320100041', pass: 'student123' },
            { label: 'Priya Verma (Needs Attention)', id: '2201320100089', pass: 'student123' }
          ]
        : [{ label: 'Dr. Rajeshwar Verma (Faculty)', id: 'faculty@aktu.ac.in', pass: 'faculty123' }];

    container.innerHTML = creds
      .map(
        (c) => `
      <button type="button" class="demo-cred-btn" data-demo-id="${ns.UI.escapeHtml(c.id)}" data-demo-pass="${ns.UI.escapeHtml(c.pass)}">
        <span><strong>${ns.UI.escapeHtml(c.label)}</strong></span>
        <span class="mono" style="color:var(--color-indigo-600);">Fill &rarr;</span>
      </button>
    `
      )
      .join('');

    container.querySelectorAll('.demo-cred-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('login-identifier').value = btn.dataset.demoId;
        document.getElementById('login-password').value = btn.dataset.demoPass;
        document.getElementById('login-error').classList.add('hidden');
      });
    });
  }

  function initLoginListeners(onLoginSuccess) {
    const roleTabs = document.querySelectorAll('[data-login-role]');
    const labelEl = document.getElementById('login-identifier-label');
    const inputEl = document.getElementById('login-identifier');
    const errorEl = document.getElementById('login-error');
    const form = document.getElementById('login-form');

    roleTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        selectedRole = tab.dataset.loginRole;
        roleTabs.forEach((t) => {
          const active = t.dataset.loginRole === selectedRole;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        if (selectedRole === 'student') {
          labelEl.textContent = 'University Roll Number or Email';
          inputEl.placeholder = 'e.g. 2201320100041 or aarav.sharma@aktu.ac.in';
        } else {
          labelEl.textContent = 'Faculty Email Address';
          inputEl.placeholder = 'e.g. faculty@aktu.ac.in';
        }
        inputEl.value = '';
        document.getElementById('login-password').value = '';
        errorEl.classList.add('hidden');
        renderDemoCredentials();
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = inputEl.value;
      const pass = document.getElementById('login-password').value;
      const result = authenticate(selectedRole, id, pass);
      if (!result.ok) {
        errorEl.textContent = result.error;
        errorEl.classList.remove('hidden');
        return;
      }
      errorEl.classList.add('hidden');
      onLoginSuccess(result.session);
    });

    renderDemoCredentials();
  }

  ns.Auth = {
    getSession,
    clearSession,
    authenticate,
    initLoginListeners
  };
})(window.EduTrack);
