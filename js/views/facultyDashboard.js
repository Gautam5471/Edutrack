/* ==========================================================================
   EduTrack Faculty / Admin Dashboard Views
   Class Analytics, Student CRUD, Marks, Attendance, Reports & Settings
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  let studentSearch = '';
  let filterBranch = 'ALL';
  let filterSem = 'ALL';
  let studentSort = { key: 'name', dir: 'asc' };

  let selectedMarksStudentId = null;
  let selectedMarksSem = null;
  let selectedMarksSubject = null;

  let selectedAttStudentId = null;
  let selectedAttSem = null;
  let selectedAttSubject = null;

  function renderOverview() {
    const config = ns.Store.getConfig();
    const students = ns.Store.getStudents();
    const analytics = ns.Analytics.computeClassAnalytics(students, config);

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="kpi-grid kpi-grid-4">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Students</span>
            <span class="kpi-icon indigo"><i data-lucide="users"></i></span>
          </div>
          <div class="kpi-value mono">${analytics.totalStudents}</div>
          <div class="kpi-meta">Across ${analytics.branchAverages.length} branches</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Class Average</span>
            <span class="kpi-icon indigo"><i data-lucide="bar-chart-2"></i></span>
          </div>
          <div class="kpi-value mono">${analytics.avgPercentage}%</div>
          <div class="kpi-meta">Pass rate: ${analytics.passRate}%</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Avg Attendance</span>
            <span class="kpi-icon ${analytics.avgAttendance < config.minAttendanceThreshold ? 'warning' : 'success'}">
              <i data-lucide="calendar-check"></i>
            </span>
          </div>
          <div class="kpi-value mono">${analytics.avgAttendance}%</div>
          <div class="kpi-meta">Required: ${config.minAttendanceThreshold}%</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Students At Risk</span>
            <span class="kpi-icon ${analytics.atRiskCount > 0 ? 'danger' : 'success'}">
              <i data-lucide="alert-triangle"></i>
            </span>
          </div>
          <div class="kpi-value mono">${analytics.atRiskCount}</div>
          <div class="kpi-meta">Weak marks or low attendance</div>
        </div>
      </div>

      <div class="grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Branch-wise Average Performance</h3>
              <div class="card-subtitle">Current semester aggregate percentage by branch</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container"><canvas id="chart-fac-branch"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Academic Standing Distribution</h3>
              <div class="card-subtitle">Status across all enrolled students</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container"><canvas id="chart-fac-status"></canvas></div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Students Requiring Academic Attention</h3>
            <div class="card-subtitle">Students with failed/weak subjects (&lt;${config.weakSubjectThreshold}%) or attendance below ${config.minAttendanceThreshold}%</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Branch / Sem</th>
                <th>Aggregate</th>
                <th>Attendance</th>
                <th>Alerts</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                analytics.atRiskStudents.length
                  ? analytics.atRiskStudents
                      .map(({ student, summary }) => {
                        const alerts = [];
                        if (summary.failedSubjects.length) alerts.push(`${summary.failedSubjects.length} Failed`);
                        if (summary.weakSubjects.length) alerts.push(`${summary.weakSubjects.length} Weak`);
                        if (summary.lowAttendanceSubjects.length) alerts.push(`${summary.lowAttendanceSubjects.length} Low Att.`);
                        return `
                          <tr class="row-highlight-danger">
                            <td>
                              <div class="student-cell">
                                <div class="avatar">${ns.UI.escapeHtml(ns.UI.getInitials(student.name))}</div>
                                <div>
                                  <div class="student-cell-name">${ns.UI.escapeHtml(student.name)}</div>
                                  <div class="student-cell-sub mono">${ns.UI.escapeHtml(student.rollNo)}</div>
                                </div>
                              </div>
                            </td>
                            <td>${ns.UI.escapeHtml(student.branch)} &bull; Sem ${student.semester}</td>
                            <td class="mono" style="font-weight:600;">${summary.overallPercentage}%</td>
                            <td>${ns.UI.attendanceProgressHtml(summary.avgAttendance, config.minAttendanceThreshold)}</td>
                            <td>${ns.UI.badgeHtml(alerts.join(' • '), 'danger')}</td>
                            <td>
                              <button type="button" class="btn btn-secondary btn-sm btn-view-profile" data-id="${student.id}">
                                View Profile
                              </button>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="6"><div class="empty-state"><h4>All students in good standing</h4><p>No weak subjects or low attendance alerts.</p></div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();
    ns.Charts.renderClassBranchChart('chart-fac-branch', analytics);
    ns.Charts.renderClassStatusDoughnut('chart-fac-status', analytics);

    main.querySelectorAll('.btn-view-profile').forEach((btn) => {
      btn.addEventListener('click', () => ns.UI.openStudentProfileModal(btn.dataset.id));
    });
  }

  function openStudentFormModal(existingStudent = null) {
    const isEdit = Boolean(existingStudent);
    const config = ns.Store.getConfig();

    ns.UI.openModal({
      title: isEdit ? 'Edit Student Record' : 'Register New Student',
      bodyHtml: `
        <form id="student-crud-form" novalidate>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label" for="stu-name">Full Name</label>
              <input type="text" id="stu-name" class="form-input" value="${ns.UI.escapeHtml(existingStudent?.name || '')}" placeholder="e.g. Ishaan Verma" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="stu-roll">University Roll Number</label>
              <input type="text" id="stu-roll" class="form-input mono" value="${ns.UI.escapeHtml(existingStudent?.rollNo || '')}" placeholder="e.g. 2201320100112" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="stu-email">Email Address</label>
            <input type="email" id="stu-email" class="form-input" value="${ns.UI.escapeHtml(existingStudent?.email || '')}" placeholder="e.g. ishaan.verma@aktu.ac.in" required />
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label" for="stu-branch">Branch</label>
              <select id="stu-branch" class="form-select">
                ${['CSE', 'IT', 'ECE', 'ME']
                  .map((b) => `<option value="${b}" ${existingStudent?.branch === b ? 'selected' : ''}>${b}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="stu-sem">Semester</label>
              <select id="stu-sem" class="form-select">
                ${[1, 2, 3, 4, 5, 6, 7, 8]
                  .map((s) => `<option value="${s}" ${(existingStudent?.semester || 5) === s ? 'selected' : ''}>Semester ${s}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="stu-year">Academic Year</label>
              <input type="text" id="stu-year" class="form-input" value="${ns.UI.escapeHtml(existingStudent?.academicYear || config.academicSession)}" required />
            </div>
          </div>
          <p id="stu-form-error" class="form-error hidden"></p>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="stu-form-cancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="stu-form-save">${isEdit ? 'Save Changes' : 'Register Student'}</button>
      `
    });

    document.getElementById('stu-form-cancel').onclick = ns.UI.closeModal;
    document.getElementById('stu-form-save').onclick = () => {
      const name = document.getElementById('stu-name').value.trim();
      const rollNo = document.getElementById('stu-roll').value.trim();
      const email = document.getElementById('stu-email').value.trim();
      const branch = document.getElementById('stu-branch').value;
      const semester = Number(document.getElementById('stu-sem').value);
      const academicYear = document.getElementById('stu-year').value.trim();
      const errEl = document.getElementById('stu-form-error');

      if (!name || !rollNo || !email || !academicYear) {
        errEl.textContent = 'All fields are required.';
        errEl.classList.remove('hidden');
        return;
      }

      const duplicate = ns.Store.getStudents().find(
        (s) => s.rollNo.toLowerCase() === rollNo.toLowerCase() && s.id !== existingStudent?.id
      );
      if (duplicate) {
        errEl.textContent = 'A student with this University Roll Number already exists.';
        errEl.classList.remove('hidden');
        return;
      }

      if (isEdit) {
        ns.Store.updateStudent(existingStudent.id, { name, rollNo, email, branch, semester, academicYear });
        ns.UI.showToast(`Updated ${name}'s profile.`, 'success');
      } else {
        ns.Store.addStudent({ name, rollNo, email, branch, semester, academicYear });
        ns.UI.showToast(`Registered ${name} (${rollNo}).`, 'success');
      }
      ns.UI.closeModal();
      renderStudentsView();
    };
  }

  function renderStudentsView() {
    const config = ns.Store.getConfig();
    const students = ns.Store.getStudents();

    let enriched = students.map((st) => ({
      student: st,
      summary: ns.Analytics.computeSemesterSummary(st, st.semester, config)
    }));

    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase();
      enriched = enriched.filter(
        ({ student }) =>
          student.name.toLowerCase().includes(q) ||
          student.rollNo.toLowerCase().includes(q) ||
          student.email.toLowerCase().includes(q)
      );
    }

    if (filterBranch !== 'ALL') {
      enriched = enriched.filter(({ student }) => student.branch === filterBranch);
    }

    if (filterSem !== 'ALL') {
      enriched = enriched.filter(({ student }) => String(student.semester) === filterSem);
    }

    enriched.sort((a, b) => {
      const dir = studentSort.dir === 'asc' ? 1 : -1;
      if (studentSort.key === 'name') return a.student.name.localeCompare(b.student.name) * dir;
      if (studentSort.key === 'rollNo') return a.student.rollNo.localeCompare(b.student.rollNo) * dir;
      if (studentSort.key === 'pct') return (a.summary.overallPercentage - b.summary.overallPercentage) * dir;
      if (studentSort.key === 'att') return (a.summary.avgAttendance - b.summary.avgAttendance) * dir;
      return 0;
    });

    const sortIcon = (key) =>
      studentSort.key === key ? `<span class="sort-indicator">${studentSort.dir === 'asc' ? '▲' : '▼'}</span>` : '';

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="toolbar-filters">
            <div class="search-box">
              <i data-lucide="search"></i>
              <input type="text" id="fac-stu-search" class="form-input" placeholder="Search by name or roll no..." value="${ns.UI.escapeHtml(studentSearch)}" />
            </div>
            <select id="fac-stu-branch" class="form-select" style="width:auto;">
              <option value="ALL" ${filterBranch === 'ALL' ? 'selected' : ''}>All Branches</option>
              ${['CSE', 'IT', 'ECE', 'ME'].map((b) => `<option value="${b}" ${filterBranch === b ? 'selected' : ''}>${b}</option>`).join('')}
            </select>
            <select id="fac-stu-sem" class="form-select" style="width:auto;">
              <option value="ALL" ${filterSem === 'ALL' ? 'selected' : ''}>All Semesters</option>
              ${[1, 2, 3, 4, 5, 6, 7, 8].map((s) => `<option value="${s}" ${filterSem === String(s) ? 'selected' : ''}>Sem ${s}</option>`).join('')}
            </select>
          </div>
          <button type="button" id="btn-add-student" class="btn btn-primary">
            <i data-lucide="user-plus"></i> Add Student
          </button>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="name">Student ${sortIcon('name')}</th>
                <th class="sortable" data-sort="rollNo">Roll No ${sortIcon('rollNo')}</th>
                <th>Branch / Sem</th>
                <th class="sortable" data-sort="pct">Aggregate ${sortIcon('pct')}</th>
                <th class="sortable" data-sort="att">Attendance ${sortIcon('att')}</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                enriched.length
                  ? enriched
                      .map(({ student, summary }) => `
                        <tr>
                          <td>
                            <div class="student-cell">
                              <div class="avatar">${ns.UI.escapeHtml(ns.UI.getInitials(student.name))}</div>
                              <div>
                                <div class="student-cell-name">${ns.UI.escapeHtml(student.name)}</div>
                                <div class="student-cell-sub">${ns.UI.escapeHtml(student.email)}</div>
                              </div>
                            </div>
                          </td>
                          <td class="mono">${ns.UI.escapeHtml(student.rollNo)}</td>
                          <td>${ns.UI.escapeHtml(student.branch)} &bull; Sem ${student.semester}</td>
                          <td class="mono" style="font-weight:600;">${summary.gradedCount > 0 ? summary.overallPercentage + '%' : '—'}</td>
                          <td>${summary.totalClasses > 0 ? ns.UI.attendanceProgressHtml(summary.avgAttendance, config.minAttendanceThreshold) : '—'}</td>
                          <td>${ns.UI.badgeHtml(summary.status.label, summary.status.tone)}</td>
                          <td style="text-align:right;white-space:nowrap;">
                            <button type="button" class="btn-icon btn-stu-view" data-id="${student.id}" title="View Profile"><i data-lucide="eye"></i></button>
                            <button type="button" class="btn-icon btn-stu-edit" data-id="${student.id}" title="Edit"><i data-lucide="pencil"></i></button>
                            <button type="button" class="btn-icon danger btn-stu-del" data-id="${student.id}" title="Delete"><i data-lucide="trash-2"></i></button>
                          </td>
                        </tr>
                      `)
                      .join('')
                  : `<tr><td colspan="7"><div class="empty-state"><h4>No students found</h4><p>Adjust your search or filter criteria, or add a new student.</p></div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();

    const searchInput = document.getElementById('fac-stu-search');
    searchInput.addEventListener('input', (e) => {
      studentSearch = e.target.value;
      renderStudentsView();
      const nextInput = document.getElementById('fac-stu-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(studentSearch.length, studentSearch.length);
      }
    });

    document.getElementById('fac-stu-branch').addEventListener('change', (e) => {
      filterBranch = e.target.value;
      renderStudentsView();
    });

    document.getElementById('fac-stu-sem').addEventListener('change', (e) => {
      filterSem = e.target.value;
      renderStudentsView();
    });

    document.getElementById('btn-add-student').addEventListener('click', () => openStudentFormModal(null));

    main.querySelectorAll('th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (studentSort.key === key) studentSort.dir = studentSort.dir === 'asc' ? 'desc' : 'asc';
        else studentSort = { key, dir: 'asc' };
        renderStudentsView();
      });
    });

    main.querySelectorAll('.btn-stu-view').forEach((btn) =>
      btn.addEventListener('click', () => ns.UI.openStudentProfileModal(btn.dataset.id))
    );
    main.querySelectorAll('.btn-stu-edit').forEach((btn) =>
      btn.addEventListener('click', () => openStudentFormModal(ns.Store.getStudentById(btn.dataset.id)))
    );
    main.querySelectorAll('.btn-stu-del').forEach((btn) =>
      btn.addEventListener('click', () => {
        const st = ns.Store.getStudentById(btn.dataset.id);
        if (!st) return;
        ns.UI.confirmModal({
          title: 'Delete Student Record',
          message: `Are you sure you want to permanently remove ${st.name} (${st.rollNo}) and all associated marks/attendance?`,
          confirmText: 'Delete Student',
          onConfirm: () => {
            ns.Store.deleteStudent(st.id);
            ns.UI.showToast(`Deleted ${st.name}.`, 'info');
            renderStudentsView();
          }
        });
      })
    );
  }

  function renderMarksManagementView() {
    const config = ns.Store.getConfig();
    const students = ns.Store.getStudents();
    if (!students.length) {
      document.getElementById('main-content').innerHTML = `<div class="card"><div class="empty-state"><h4>No students registered</h4><p>Add a student first to manage marks.</p></div></div>`;
      return;
    }

    if (!selectedMarksStudentId || !ns.Store.getStudentById(selectedMarksStudentId)) {
      selectedMarksStudentId = students[0].id;
    }
    const student = ns.Store.getStudentById(selectedMarksStudentId);
    if (!selectedMarksSem) selectedMarksSem = Number(student.semester);

    const subjects = ns.Store.getSubjectsForSemester(selectedMarksSem);
    if (!selectedMarksSubject || !subjects.some((s) => s.code === selectedMarksSubject)) {
      selectedMarksSubject = subjects[0].code;
    }

    const existingMark = (student.marks[String(selectedMarksSem)] || {})[selectedMarksSubject] || {
      internal: 0,
      practical: 0,
      endSem: 0
    };
    const summary = ns.Analytics.computeSemesterSummary(student, selectedMarksSem, config);
    const maxTotal = ns.Analytics.getMaxTotal(config);

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Enter / Update Subject Marks</h3>
            <div class="card-subtitle">Configurable Max Marks: Internal (${config.maxInternal}) + Practical (${config.maxPractical}) + End-Sem (${config.maxEndSem}) = ${maxTotal}</div>
          </div>
        </div>
        <div class="card-body">
          <div class="form-grid-3" style="margin-bottom:1rem;">
            <div class="form-group">
              <label class="form-label" for="marks-student">Student</label>
              <select id="marks-student" class="form-select">
                ${students.map((s) => `<option value="${s.id}" ${s.id === student.id ? 'selected' : ''}>${ns.UI.escapeHtml(s.name)} (${ns.UI.escapeHtml(s.rollNo)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="marks-sem">Semester</label>
              <select id="marks-sem" class="form-select">
                ${[1, 2, 3, 4, 5, 6, 7, 8].map((s) => `<option value="${s}" ${s === selectedMarksSem ? 'selected' : ''}>Semester ${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="marks-subject">Subject</label>
              <select id="marks-subject" class="form-select">
                ${subjects.map((sub) => `<option value="${sub.code}" ${sub.code === selectedMarksSubject ? 'selected' : ''}>${sub.code} — ${ns.UI.escapeHtml(sub.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <form id="marks-entry-form" novalidate>
            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label" for="inp-internal">Internal Marks (0–${config.maxInternal})</label>
                <input type="number" id="inp-internal" class="form-input mono" min="0" max="${config.maxInternal}" step="1" value="${existingMark.internal}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-practical">Practical Marks (0–${config.maxPractical})</label>
                <input type="number" id="inp-practical" class="form-input mono" min="0" max="${config.maxPractical}" step="1" value="${existingMark.practical}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-endsem">End-Sem Marks (0–${config.maxEndSem})</label>
                <input type="number" id="inp-endsem" class="form-input mono" min="0" max="${config.maxEndSem}" step="1" value="${existingMark.endSem}" required />
              </div>
            </div>

            <div id="marks-live-preview" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;padding:0.875rem 1rem;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:var(--radius-md);margin-top:0.5rem;">
              <!-- Live calculation -->
            </div>

            <p id="marks-form-error" class="form-error hidden" style="margin-top:0.5rem;"></p>

            <div style="margin-top:1rem;display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">
                <i data-lucide="save"></i> Save Marks
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>${ns.UI.escapeHtml(student.name)} — Semester ${selectedMarksSem} Marks Summary</h3>
            <div class="card-subtitle">Overall: ${summary.overallPercentage}% &bull; Passed: ${summary.passedCount}/${summary.totalSubjects}</div>
          </div>
          <div>${ns.UI.badgeHtml(summary.status.label, summary.status.tone)}</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Subject</th>
                <th>Internal</th>
                <th>Practical</th>
                <th>End-Sem</th>
                <th>Total</th>
                <th>%</th>
                <th>Grade</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                summary.subjects.filter((s) => s.mark).length
                  ? summary.subjects
                      .filter((s) => s.mark)
                      .map((s) => {
                        const m = s.mark;
                        return `
                          <tr class="${!m.passed || m.isWeak ? 'row-highlight-danger' : ''}">
                            <td class="mono" style="font-weight:600;">${ns.UI.escapeHtml(s.code)}</td>
                            <td>${ns.UI.escapeHtml(s.name)}</td>
                            <td class="mono">${m.internal}</td>
                            <td class="mono">${m.practical}</td>
                            <td class="mono">${m.endSem}</td>
                            <td class="mono" style="font-weight:600;">${m.total}/${m.maxTotal}</td>
                            <td class="mono">${m.percentage}%</td>
                            <td>${ns.UI.badgeHtml(m.grade, m.passed ? (m.isWeak ? 'warning' : 'success') : 'danger')}</td>
                            <td>
                              <button type="button" class="btn btn-secondary btn-sm btn-pick-subj" data-code="${s.code}">Edit</button>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No marks recorded for Semester ${selectedMarksSem} yet.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();

    function updatePreview() {
      const i = Number(document.getElementById('inp-internal').value || 0);
      const p = Number(document.getElementById('inp-practical').value || 0);
      const e = Number(document.getElementById('inp-endsem').value || 0);
      const res = ns.Analytics.computeSubjectResult({ internal: i, practical: p, endSem: e }, config);
      const previewEl = document.getElementById('marks-live-preview');
      previewEl.innerHTML = `
        <div style="display:flex;gap:1.5rem;flex-wrap:wrap;font-size:var(--text-sm);">
          <span>Total: <strong class="mono">${res.total} / ${res.maxTotal}</strong></span>
          <span>Percentage: <strong class="mono">${res.percentage}%</strong></span>
          <span>Grade: <strong>${res.grade}</strong></span>
        </div>
        <div>${res.passed ? (res.isWeak ? ns.UI.badgeHtml('Pass (Weak Subject)', 'warning') : ns.UI.badgeHtml('Pass', 'success')) : ns.UI.badgeHtml('Fail', 'danger')}</div>
      `;
    }

    updatePreview();
    ['inp-internal', 'inp-practical', 'inp-endsem'].forEach((id) => {
      document.getElementById(id).addEventListener('input', updatePreview);
    });

    document.getElementById('marks-student').addEventListener('change', (e) => {
      selectedMarksStudentId = e.target.value;
      const st = ns.Store.getStudentById(selectedMarksStudentId);
      selectedMarksSem = st ? Number(st.semester) : 5;
      renderMarksManagementView();
    });

    document.getElementById('marks-sem').addEventListener('change', (e) => {
      selectedMarksSem = Number(e.target.value);
      selectedMarksSubject = null;
      renderMarksManagementView();
    });

    document.getElementById('marks-subject').addEventListener('change', (e) => {
      selectedMarksSubject = e.target.value;
      renderMarksManagementView();
    });

    main.querySelectorAll('.btn-pick-subj').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMarksSubject = btn.dataset.code;
        renderMarksManagementView();
      });
    });

    document.getElementById('marks-entry-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const internal = Number(document.getElementById('inp-internal').value);
      const practical = Number(document.getElementById('inp-practical').value);
      const endSem = Number(document.getElementById('inp-endsem').value);
      const errEl = document.getElementById('marks-form-error');

      if (
        Number.isNaN(internal) || internal < 0 || internal > config.maxInternal ||
        Number.isNaN(practical) || practical < 0 || practical > config.maxPractical ||
        Number.isNaN(endSem) || endSem < 0 || endSem > config.maxEndSem
      ) {
        errEl.textContent = `Invalid marks. Please stay within 0–${config.maxInternal} (Internal), 0–${config.maxPractical} (Practical), and 0–${config.maxEndSem} (End-Sem).`;
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      ns.Store.upsertMark(student.id, selectedMarksSem, selectedMarksSubject, { internal, practical, endSem });
      ns.UI.showToast(`Saved marks for ${student.name} (${selectedMarksSubject}).`, 'success');
      renderMarksManagementView();
    });
  }

  function renderAttendanceManagementView() {
    const config = ns.Store.getConfig();
    const students = ns.Store.getStudents();
    if (!students.length) {
      document.getElementById('main-content').innerHTML = `<div class="card"><div class="empty-state"><h4>No students registered</h4></div></div>`;
      return;
    }

    if (!selectedAttStudentId || !ns.Store.getStudentById(selectedAttStudentId)) {
      selectedAttStudentId = students[0].id;
    }
    const student = ns.Store.getStudentById(selectedAttStudentId);
    if (!selectedAttSem) selectedAttSem = Number(student.semester);

    const subjects = ns.Store.getSubjectsForSemester(selectedAttSem);
    if (!selectedAttSubject || !subjects.some((s) => s.code === selectedAttSubject)) {
      selectedAttSubject = subjects[0].code;
    }

    const existingAtt = (student.attendance[String(selectedAttSem)] || {})[selectedAttSubject] || {
      attended: 0,
      total: 40
    };
    const summary = ns.Analytics.computeSemesterSummary(student, selectedAttSem, config);

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Record / Update Attendance</h3>
            <div class="card-subtitle">Formula: (Classes Attended / Total Classes) &times; 100 &bull; Warning below ${config.minAttendanceThreshold}%</div>
          </div>
        </div>
        <div class="card-body">
          <div class="form-grid-3" style="margin-bottom:1rem;">
            <div class="form-group">
              <label class="form-label" for="att-student">Student</label>
              <select id="att-student" class="form-select">
                ${students.map((s) => `<option value="${s.id}" ${s.id === student.id ? 'selected' : ''}>${ns.UI.escapeHtml(s.name)} (${ns.UI.escapeHtml(s.rollNo)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="att-sem">Semester</label>
              <select id="att-sem" class="form-select">
                ${[1, 2, 3, 4, 5, 6, 7, 8].map((s) => `<option value="${s}" ${s === selectedAttSem ? 'selected' : ''}>Semester ${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="att-subject">Subject</label>
              <select id="att-subject" class="form-select">
                ${subjects.map((sub) => `<option value="${sub.code}" ${sub.code === selectedAttSubject ? 'selected' : ''}>${sub.code} — ${ns.UI.escapeHtml(sub.name)}</option>`).join('')}
              </select>
            </div>
          </div>

          <form id="att-entry-form" novalidate>
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label" for="inp-att-attended">Classes Attended</label>
                <input type="number" id="inp-att-attended" class="form-input mono" min="0" step="1" value="${existingAtt.attended}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="inp-att-total">Total Classes Conducted</label>
                <input type="number" id="inp-att-total" class="form-input mono" min="1" step="1" value="${existingAtt.total}" required />
              </div>
            </div>

            <p id="att-form-error" class="form-error hidden"></p>

            <div style="margin-top:1rem;display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">
                <i data-lucide="save"></i> Update Attendance
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>${ns.UI.escapeHtml(student.name)} — Semester ${selectedAttSem} Attendance</h3>
            <div class="card-subtitle">Overall Attendance: ${summary.avgAttendance}%</div>
          </div>
          <div>${ns.UI.badgeHtml(summary.avgAttendance < config.minAttendanceThreshold ? 'Below Threshold' : 'Eligible', summary.avgAttendance < config.minAttendanceThreshold ? 'danger' : 'success')}</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Subject</th>
                <th>Attended</th>
                <th>Total</th>
                <th style="min-width:200px;">Percentage</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                summary.subjects.filter((s) => s.attendance).length
                  ? summary.subjects
                      .filter((s) => s.attendance)
                      .map((s) => {
                        const a = s.attendance;
                        return `
                          <tr class="${a.isLow ? 'row-highlight-danger' : ''}">
                            <td class="mono" style="font-weight:600;">${ns.UI.escapeHtml(s.code)}</td>
                            <td>${ns.UI.escapeHtml(s.name)}</td>
                            <td class="mono">${a.attended}</td>
                            <td class="mono">${a.total}</td>
                            <td>${ns.UI.attendanceProgressHtml(a.percentage, config.minAttendanceThreshold)}</td>
                            <td>${a.isLow ? ns.UI.badgeHtml('Low Attendance', 'danger') : ns.UI.badgeHtml('Eligible', 'success')}</td>
                            <td><button type="button" class="btn btn-secondary btn-sm btn-pick-att" data-code="${s.code}">Edit</button></td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:1.5rem;">No attendance recorded for Semester ${selectedAttSem}.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();

    document.getElementById('att-student').addEventListener('change', (e) => {
      selectedAttStudentId = e.target.value;
      const st = ns.Store.getStudentById(selectedAttStudentId);
      selectedAttSem = st ? Number(st.semester) : 5;
      renderAttendanceManagementView();
    });

    document.getElementById('att-sem').addEventListener('change', (e) => {
      selectedAttSem = Number(e.target.value);
      selectedAttSubject = null;
      renderAttendanceManagementView();
    });

    document.getElementById('att-subject').addEventListener('change', (e) => {
      selectedAttSubject = e.target.value;
      renderAttendanceManagementView();
    });

    main.querySelectorAll('.btn-pick-att').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAttSubject = btn.dataset.code;
        renderAttendanceManagementView();
      });
    });

    document.getElementById('att-entry-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const attended = Number(document.getElementById('inp-att-attended').value);
      const total = Number(document.getElementById('inp-att-total').value);
      const errEl = document.getElementById('att-form-error');

      if (Number.isNaN(attended) || Number.isNaN(total) || total <= 0 || attended < 0 || attended > total) {
        errEl.textContent = 'Invalid attendance: Classes attended must be between 0 and Total classes (Total > 0).';
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      ns.Store.upsertAttendance(student.id, selectedAttSem, selectedAttSubject, attended, total);
      ns.UI.showToast(`Updated attendance for ${student.name} (${selectedAttSubject}).`, 'success');
      renderAttendanceManagementView();
    });
  }

  function renderReportsAndSettingsView() {
    const config = ns.Store.getConfig();
    const students = ns.Store.getStudents();
    const analytics = ns.Analytics.computeClassAnalytics(students, config);
    const today = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card no-print">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Configurable Grading &amp; Threshold Rules</h3>
            <div class="card-subtitle">Customize maximum marks and alert thresholds (persisted in LocalStorage)</div>
          </div>
          <button type="button" id="btn-reset-demo" class="btn btn-secondary btn-sm">
            <i data-lucide="rotate-ccw"></i> Reset Demo Data
          </button>
        </div>
        <div class="card-body">
          <form id="config-form">
            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label" for="cfg-internal">Max Internal Marks</label>
                <input type="number" id="cfg-internal" class="form-input mono" min="1" value="${config.maxInternal}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-practical">Max Practical Marks</label>
                <input type="number" id="cfg-practical" class="form-input mono" min="0" value="${config.maxPractical}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-endsem">Max End-Sem Marks</label>
                <input type="number" id="cfg-endsem" class="form-input mono" min="1" value="${config.maxEndSem}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-pass">Pass Percentage (%)</label>
                <input type="number" id="cfg-pass" class="form-input mono" min="1" max="100" value="${config.passPercentage}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-weak">Weak Subject Threshold (%)</label>
                <input type="number" id="cfg-weak" class="form-input mono" min="1" max="100" value="${config.weakSubjectThreshold}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="cfg-att">Min Attendance Threshold (%)</label>
                <input type="number" id="cfg-att" class="form-input mono" min="1" max="100" value="${config.minAttendanceThreshold}" required />
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:0.75rem;">
              <button type="submit" class="btn btn-primary">
                <i data-lucide="check"></i> Save Configuration
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="toolbar no-print">
        <div style="font-size:var(--text-sm);color:var(--text-muted);">
          Class Performance Summary Report (${analytics.totalStudents} students)
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" id="btn-export-class-csv" class="btn btn-secondary">
            <i data-lucide="download"></i> Export Class CSV
          </button>
          <button type="button" id="btn-print-class-report" class="btn btn-primary">
            <i data-lucide="printer"></i> Print / Save PDF
          </button>
        </div>
      </div>

      <div class="report-sheet">
        <div class="report-header">
          <div>
            <div style="font-size:var(--text-xs);font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-indigo-600);">
              EduTrack Class Performance Summary
            </div>
            <h2 style="font-size:var(--text-xl);font-weight:700;margin-top:4px;">AKTU B.Tech Consolidated Academic Report</h2>
            <div style="font-size:var(--text-xs);color:var(--text-muted);margin-top:2px;">
              Session ${ns.UI.escapeHtml(config.academicSession)} &bull; Pass: ${config.passPercentage}% &bull; Weak Threshold: ${config.weakSubjectThreshold}% &bull; Min Attendance: ${config.minAttendanceThreshold}%
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Generated On</div>
            <div class="mono" style="font-size:var(--text-sm);font-weight:600;">${today}</div>
          </div>
        </div>

        <div class="report-meta-grid">
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Total Enrolled</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${analytics.totalStudents}</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Class Aggregate Avg</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${analytics.avgPercentage}%</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Class Attendance Avg</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${analytics.avgAttendance}%</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Overall Pass Rate</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${analytics.passRate}%</div>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student Name</th>
                <th>Branch</th>
                <th>Sem</th>
                <th>Aggregate %</th>
                <th>Attendance %</th>
                <th>Passed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${analytics.summaries
                .map(({ student, summary }) => `
                  <tr>
                    <td class="mono">${ns.UI.escapeHtml(student.rollNo)}</td>
                    <td>${ns.UI.escapeHtml(student.name)}</td>
                    <td>${ns.UI.escapeHtml(student.branch)}</td>
                    <td class="mono">${student.semester}</td>
                    <td class="mono" style="font-weight:600;">${summary.overallPercentage}%</td>
                    <td class="mono">${summary.avgAttendance}%</td>
                    <td class="mono">${summary.passedCount}/${summary.totalSubjects}</td>
                    <td>${ns.UI.badgeHtml(summary.status.label, summary.status.tone)}</td>
                  </tr>
                `)
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();

    document.getElementById('config-form').addEventListener('submit', (e) => {
      e.preventDefault();
      ns.Store.updateConfig({
        maxInternal: Number(document.getElementById('cfg-internal').value),
        maxPractical: Number(document.getElementById('cfg-practical').value),
        maxEndSem: Number(document.getElementById('cfg-endsem').value),
        passPercentage: Number(document.getElementById('cfg-pass').value),
        weakSubjectThreshold: Number(document.getElementById('cfg-weak').value),
        minAttendanceThreshold: Number(document.getElementById('cfg-att').value)
      });
      ns.UI.showToast('Academic rules & thresholds updated.', 'success');
      renderReportsAndSettingsView();
    });

    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      ns.UI.confirmModal({
        title: 'Reset Demo Data',
        message: 'This will restore all sample students, marks, attendance, and default settings in LocalStorage. Continue?',
        confirmText: 'Reset Data',
        onConfirm: () => {
          ns.Store.resetDemoData();
          ns.UI.showToast('Demo data restored.', 'info');
          renderReportsAndSettingsView();
        }
      });
    });

    document.getElementById('btn-print-class-report').addEventListener('click', () => window.print());

    document.getElementById('btn-export-class-csv').addEventListener('click', () => {
      const header = ['Roll No', 'Name', 'Email', 'Branch', 'Semester', 'Aggregate %', 'Attendance %', 'Subjects Passed', 'Total Subjects', 'Status'];
      const rows = [header];
      analytics.summaries.forEach(({ student, summary }) => {
        rows.push([
          student.rollNo,
          student.name,
          student.email,
          student.branch,
          student.semester,
          summary.overallPercentage,
          summary.avgAttendance,
          summary.passedCount,
          summary.totalSubjects,
          summary.status.label
        ]);
      });
      ns.UI.downloadCsv('EduTrack_Class_Performance_Report.csv', rows);
      ns.UI.showToast('Class performance report exported as CSV.', 'success');
    });
  }

  function render(viewKey) {
    ns.Charts.destroyAll();

    const titles = {
      overview: ['Class Analytics Overview', 'Department-wide academic & attendance intelligence'],
      students: ['Student Management', 'Register, search, filter, sort & inspect student records'],
      marks: ['Marks Management', 'Record internal, practical & end-semester marks with live validation'],
      attendance: ['Attendance Management', 'Track subject-wise attendance and low-attendance alerts'],
      reports: ['Reports & Academic Settings', 'Configure grading rules, print PDFs & export CSV']
    };

    const [title, sub] = titles[viewKey] || titles.overview;
    document.getElementById('topbar-title').textContent = title;
    document.getElementById('topbar-subtitle').textContent = sub;
    document.getElementById('topbar-actions').innerHTML = '';

    if (viewKey === 'students') renderStudentsView();
    else if (viewKey === 'marks') renderMarksManagementView();
    else if (viewKey === 'attendance') renderAttendanceManagementView();
    else if (viewKey === 'reports') renderReportsAndSettingsView();
    else renderOverview();
  }

  ns.FacultyDashboard = {
    render
  };
})(window.EduTrack);
