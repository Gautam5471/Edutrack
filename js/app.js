/* ==========================================================================
   EduTrack Application Entry Point & Router
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  const STUDENT_NAV = [
    { key: 'overview', label: 'Dashboard', icon: 'layout-dashboard' },
    { key: 'marks', label: 'Marks & Analytics', icon: 'bar-chart-3' },
    { key: 'attendance', label: 'Attendance', icon: 'calendar-check' },
    { key: 'report', label: 'Academic Report', icon: 'file-text' }
  ];

  const FACULTY_NAV = [
    { key: 'overview', label: 'Class Analytics', icon: 'layout-dashboard' },
    { key: 'students', label: 'Students', icon: 'users' },
    { key: 'marks', label: 'Marks Entry', icon: 'clipboard-check' },
    { key: 'attendance', label: 'Attendance', icon: 'calendar-check' },
    { key: 'reports', label: 'Reports & Settings', icon: 'sliders-horizontal' }
  ];

  let currentView = 'overview';
  let currentSession = null;

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.remove('open');
  }

  function renderSidebar() {
    const navItems = currentSession.role === 'faculty' ? FACULTY_NAV : STUDENT_NAV;
    const navEl = document.getElementById('sidebar-nav');
    const rolePill = document.getElementById('sidebar-role-pill');

    rolePill.textContent = currentSession.role === 'faculty' ? 'Faculty' : 'Student';

    if (currentSession.role === 'student') {
      const st = ns.Store.getStudentById(currentSession.userId);
      document.getElementById('sidebar-avatar').textContent = ns.UI.getInitials(st?.name || currentSession.name);
      document.getElementById('sidebar-user-name').textContent = st?.name || currentSession.name;
      document.getElementById('sidebar-user-sub').textContent = st ? `${st.rollNo} • ${st.branch}` : 'Student';
    } else {
      document.getElementById('sidebar-avatar').textContent = ns.UI.getInitials(currentSession.name);
      document.getElementById('sidebar-user-name').textContent = currentSession.name;
      document.getElementById('sidebar-user-sub').textContent = 'Faculty / Admin';
    }

    navEl.innerHTML = `
      <div class="nav-section-label">Workspace</div>
      ${navItems
        .map(
          (item) => `
          <button type="button" class="nav-item ${item.key === currentView ? 'active' : ''}" data-view="${item.key}">
            <i data-lucide="${item.icon}"></i>
            <span>${item.label}</span>
          </button>`
        )
        .join('')}
    `;

    navEl.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        closeMobileSidebar();
        renderApp();
      });
    });

    ns.UI.refreshIcons();
  }

  function renderApp() {
    if (!currentSession) return;
    renderSidebar();
    if (currentSession.role === 'faculty') {
      ns.FacultyDashboard.render(currentView);
    } else {
      ns.StudentDashboard.render(currentView, currentSession);
    }
  }

  function enterApp(session) {
    currentSession = session;
    currentView = 'overview';
    if (session.role === 'student') {
      ns.StudentDashboard.resetState();
    }
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    renderApp();
  }

  function exitApp() {
    ns.Charts.destroyAll();
    ns.Auth.clearSession();
    currentSession = null;
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-screen').classList.remove('hidden');
    ns.UI.refreshIcons();
  }

  function init() {
    ns.Store.load();

    // Modal close handlers
    document.getElementById('modal-close-btn').addEventListener('click', ns.UI.closeModal);
    document.getElementById('modal-root').addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') ns.UI.closeModal();
    });

    // Mobile sidebar drawer
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebar-backdrop').classList.add('open');
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Logout
    document.getElementById('logout-btn').addEventListener('click', exitApp);

    // Auth listeners
    ns.Auth.initLoginListeners((session) => {
      ns.UI.showToast(`Welcome back, ${session.name}`, 'success');
      enterApp(session);
    });

    // Restore session if present
    const existing = ns.Auth.getSession();
    if (existing) {
      if (existing.role === 'student' && !ns.Store.getStudentById(existing.userId)) {
        ns.Auth.clearSession();
      } else {
        enterApp(existing);
      }
    }

    ns.UI.refreshIcons();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.EduTrack);
