/* ==========================================================================
   EduTrack Student Dashboard Views
   Overview, Subject Marks & Analytics, Attendance Monitor, Reports & Profile
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  let activeSemester = null;
  let marksSearch = '';
  let marksSort = { key: 'code', dir: 'asc' };

  function getAvailableSemesters(student) {
    const set = new Set([Number(student.semester)]);
    Object.keys(student.marks || {}).forEach((s) => set.add(Number(s)));
    Object.keys(student.attendance || {}).forEach((s) => set.add(Number(s)));
    return Array.from(set).sort((a, b) => a - b);
  }

  function renderSemesterSelector(student) {
    const sems = getAvailableSemesters(student);
    return `
      <select id="student-sem-select" class="form-select" style="width:auto;min-width:140px;" aria-label="Select Semester">
        ${sems
          .map(
            (s) =>
              `<option value="${s}" ${s === activeSemester ? 'selected' : ''}>Semester ${s}${
                s === Number(student.semester) ? ' (Current)' : ''
              }</option>`
          )
          .join('')}
      </select>
    `;
  }

  function bindSemesterSelector(rerender) {
    const sel = document.getElementById('student-sem-select');
    if (sel) {
      sel.addEventListener('change', (e) => {
        activeSemester = Number(e.target.value);
        rerender();
      });
    }
  }

  function renderOverview(student) {
    const config = ns.Store.getConfig();
    const summary = ns.Analytics.computeSemesterSummary(student, activeSemester, config);
    const history = ns.Analytics.computeSemesterHistory(student, config);
    const insights = ns.Analytics.generateInsights(student, activeSemester, config);

    const statusIconTone =
      summary.status.tone === 'success'
        ? 'success'
        : summary.status.tone === 'danger'
        ? 'danger'
        : summary.status.tone === 'warning'
        ? 'warning'
        : 'indigo';

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Subjects</span>
            <span class="kpi-icon indigo"><i data-lucide="book-open"></i></span>
          </div>
          <div class="kpi-value mono">${summary.totalSubjects}</div>
          <div class="kpi-meta">Semester ${activeSemester} &bull; ${ns.UI.escapeHtml(student.branch)}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Overall Percentage</span>
            <span class="kpi-icon indigo"><i data-lucide="percent"></i></span>
          </div>
          <div class="kpi-value mono">${summary.overallPercentage}%</div>
          <div class="kpi-meta">${summary.sumTotal} / ${summary.sumMax} marks</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Average Attendance</span>
            <span class="kpi-icon ${summary.avgAttendance < config.minAttendanceThreshold ? 'danger' : 'success'}">
              <i data-lucide="calendar-check"></i>
            </span>
          </div>
          <div class="kpi-value mono">${summary.avgAttendance}%</div>
          <div class="kpi-meta">Min required: ${config.minAttendanceThreshold}%</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Subjects Passed</span>
            <span class="kpi-icon success"><i data-lucide="check-circle-2"></i></span>
          </div>
          <div class="kpi-value mono">${summary.passedCount} / ${summary.totalSubjects}</div>
          <div class="kpi-meta">${summary.failedSubjects.length} failed &bull; ${summary.weakSubjects.length} weak</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Academic Status</span>
            <span class="kpi-icon ${statusIconTone}"><i data-lucide="activity"></i></span>
          </div>
          <div style="margin-top:0.25rem;">${ns.UI.badgeHtml(summary.status.label, summary.status.tone)}</div>
          <div class="kpi-meta" style="margin-top:auto;">Roll: <span class="mono">${ns.UI.escapeHtml(student.rollNo)}</span></div>
        </div>
      </div>

      <div class="grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Subject-wise Marks Comparison</h3>
              <div class="card-subtitle">Indigo: Target met &bull; Amber: Below ${config.weakSubjectThreshold}% &bull; Red: Below ${config.passPercentage}%</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container"><canvas id="chart-subject-marks"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Academic Insights</h3>
              <div class="card-subtitle">Rule-based evaluation for Semester ${activeSemester}</div>
            </div>
          </div>
          <div class="card-body">
            <div class="insight-list">
              ${insights
                .map(
                  (ins) => `
                  <div class="insight-item ${ins.tone}">
                    <i data-lucide="${ins.icon}" class="insight-icon"></i>
                    <div>
                      <div class="insight-title">${ns.UI.escapeHtml(ins.title)}</div>
                      <div class="insight-desc">${ns.UI.escapeHtml(ins.description)}</div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-3">
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Semester Performance Trend</h3>
              <div class="card-subtitle">Academic % vs Attendance %</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container chart-container-sm"><canvas id="chart-sem-trend"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Attendance Distribution</h3>
              <div class="card-subtitle">Subject-wise attendance (%)</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container chart-container-sm"><canvas id="chart-att-dist"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Marks Component Breakdown</h3>
              <div class="card-subtitle">Internal + Practical + End-Sem</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container chart-container-sm"><canvas id="chart-subj-breakdown"></canvas></div>
          </div>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();
    ns.Charts.renderSubjectMarksChart('chart-subject-marks', summary);
    ns.Charts.renderSemesterTrendChart('chart-sem-trend', history);
    ns.Charts.renderAttendanceChart('chart-att-dist', summary);
    ns.Charts.renderSubjectBreakdownChart('chart-subj-breakdown', summary);
  }

  function renderMarksView(student) {
    const config = ns.Store.getConfig();
    const summary = ns.Analytics.computeSemesterSummary(student, activeSemester, config);

    let rows = summary.subjects.filter((s) => {
      if (!marksSearch.trim()) return true;
      const q = marksSearch.toLowerCase();
      return s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
    });

    rows.sort((a, b) => {
      const dir = marksSort.dir === 'asc' ? 1 : -1;
      if (marksSort.key === 'code') return a.code.localeCompare(b.code) * dir;
      if (marksSort.key === 'name') return a.name.localeCompare(b.name) * dir;
      if (marksSort.key === 'total') return ((a.mark?.total || 0) - (b.mark?.total || 0)) * dir;
      if (marksSort.key === 'percentage') return ((a.mark?.percentage || 0) - (b.mark?.percentage || 0)) * dir;
      return 0;
    });

    const sortIcon = (key) =>
      marksSort.key === key ? `<span class="sort-indicator">${marksSort.dir === 'asc' ? '▲' : '▼'}</span>` : '';

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Semester ${activeSemester} Subject Marks</h3>
            <div class="card-subtitle">Max Marks: Internal (${config.maxInternal}) + Practical (${config.maxPractical}) + End-Sem (${config.maxEndSem}) = ${ns.Analytics.getMaxTotal(config)}</div>
          </div>
          <div class="search-box">
            <i data-lucide="search"></i>
            <input type="text" id="stu-marks-search" class="form-input" placeholder="Search subject code or name..." value="${ns.UI.escapeHtml(marksSearch)}" />
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="code">Code ${sortIcon('code')}</th>
                <th class="sortable" data-sort="name">Subject Name ${sortIcon('name')}</th>
                <th>Internal (${config.maxInternal})</th>
                <th>Practical (${config.maxPractical})</th>
                <th>End-Sem (${config.maxEndSem})</th>
                <th class="sortable" data-sort="total">Total ${sortIcon('total')}</th>
                <th class="sortable" data-sort="percentage">Percentage ${sortIcon('percentage')}</th>
                <th>Grade</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows.length
                  ? rows
                      .map((s) => {
                        const m = s.mark;
                        if (!m) {
                          return `<tr><td class="mono">${ns.UI.escapeHtml(s.code)}</td><td>${ns.UI.escapeHtml(s.name)}</td><td colspan="7" style="color:var(--text-muted);">Marks not yet recorded</td></tr>`;
                        }
                        const rowCls = !m.passed || m.isWeak ? 'row-highlight-danger' : '';
                        const statusBadge = !m.passed
                          ? ns.UI.badgeHtml('Fail', 'danger')
                          : m.isWeak
                          ? ns.UI.badgeHtml(`Weak (-${m.gapToMax} from max)`, 'warning')
                          : ns.UI.badgeHtml('Pass', 'success');
                        return `
                          <tr class="${rowCls}">
                            <td class="mono" style="font-weight:600;">${ns.UI.escapeHtml(s.code)}</td>
                            <td>${ns.UI.escapeHtml(s.name)}</td>
                            <td class="mono">${m.internal}</td>
                            <td class="mono">${m.practical}</td>
                            <td class="mono">${m.endSem}</td>
                            <td class="mono" style="font-weight:600;">${m.total} / ${m.maxTotal}</td>
                            <td class="mono">${m.percentage}%</td>
                            <td>${ns.UI.badgeHtml(m.grade, m.passed ? (m.isWeak ? 'warning' : 'success') : 'danger')}</td>
                            <td>${statusBadge}</td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="9"><div class="empty-state"><h4>No matching subjects</h4><p>Try clearing your search filter.</p></div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();
    const searchInput = document.getElementById('stu-marks-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        marksSearch = e.target.value;
        renderMarksView(student);
      });
      searchInput.focus();
      searchInput.setSelectionRange(marksSearch.length, marksSearch.length);
    }

    main.querySelectorAll('th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const key = th.dataset.sort;
        if (marksSort.key === key) {
          marksSort.dir = marksSort.dir === 'asc' ? 'desc' : 'asc';
        } else {
          marksSort = { key, dir: 'asc' };
        }
        renderMarksView(student);
      });
    });
  }

  function renderAttendanceView(student) {
    const config = ns.Store.getConfig();
    const summary = ns.Analytics.computeSemesterSummary(student, activeSemester, config);

    const main = document.getElementById('main-content');
    main.innerHTML = `
      ${
        summary.lowAttendanceSubjects.length
          ? `
        <div class="insight-item danger">
          <i data-lucide="alert-triangle" class="insight-icon"></i>
          <div>
            <div class="insight-title">Attendance Warning — ${summary.lowAttendanceSubjects.length} subject(s) below ${config.minAttendanceThreshold}%</div>
            <div class="insight-desc">
              ${summary.lowAttendanceSubjects.map((s) => `${ns.UI.escapeHtml(s.name)} (${s.attendance.percentage}%)`).join(', ')}
            </div>
          </div>
        </div>`
          : `
        <div class="insight-item success">
          <i data-lucide="check-circle-2" class="insight-icon"></i>
          <div>
            <div class="insight-title">Attendance Requirement Met</div>
            <div class="insight-desc">All recorded subjects in Semester ${activeSemester} meet or exceed the ${config.minAttendanceThreshold}% requirement.</div>
          </div>
        </div>`
      }

      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Subject-wise Attendance — Semester ${activeSemester}</h3>
            <div class="card-subtitle">Formula: (Classes Attended / Total Classes) &times; 100 &bull; Required: ${config.minAttendanceThreshold}%</div>
          </div>
          <div>${ns.UI.badgeHtml(`Overall: ${summary.avgAttendance}%`, summary.avgAttendance < config.minAttendanceThreshold ? 'danger' : 'success')}</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Classes Attended</th>
                <th>Total Classes</th>
                <th style="min-width:200px;">Attendance %</th>
                <th>Status</th>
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
                            <td>${a.isLow ? ns.UI.badgeHtml('Below Threshold', 'danger') : ns.UI.badgeHtml('Eligible', 'success')}</td>
                          </tr>
                        `;
                      })
                      .join('')
                  : `<tr><td colspan="6"><div class="empty-state"><h4>No attendance records</h4><p>Attendance for Semester ${activeSemester} has not been logged yet.</p></div></td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
    ns.UI.refreshIcons();
  }

  function renderReportView(student) {
    const config = ns.Store.getConfig();
    const summary = ns.Analytics.computeSemesterSummary(student, activeSemester, config);
    const insights = ns.Analytics.generateInsights(student, activeSemester, config);
    const generatedDate = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });

    const main = document.getElementById('main-content');
    main.innerHTML = `
      <div class="toolbar no-print">
        <div style="font-size:var(--text-sm);color:var(--text-muted);">
          Preview your official-format academic report below. Use Print / Save as PDF for a clean A4 export.
        </div>
        <div style="display:flex;gap:0.5rem;">
          <button type="button" id="btn-export-student-csv" class="btn btn-secondary">
            <i data-lucide="download"></i> Export CSV
          </button>
          <button type="button" id="btn-print-student-report" class="btn btn-primary">
            <i data-lucide="printer"></i> Print / Save PDF
          </button>
        </div>
      </div>

      <div class="report-sheet">
        <div class="report-header">
          <div>
            <div style="font-size:var(--text-xs);font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--color-indigo-600);">
              EduTrack Academic Performance Report
            </div>
            <h2 style="font-size:var(--text-xl);font-weight:700;margin-top:4px;">Dr. A.P.J. Abdul Kalam Technical University (B.Tech)</h2>
            <div style="font-size:var(--text-xs);color:var(--text-muted);margin-top:2px;">
              Semester ${activeSemester} Statement of Marks &amp; Attendance &bull; Session ${ns.UI.escapeHtml(student.academicYear)}
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Generated On</div>
            <div class="mono" style="font-size:var(--text-sm);font-weight:600;">${generatedDate}</div>
          </div>
        </div>

        <div class="report-meta-grid">
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Student Name</div>
            <div style="font-weight:600;">${ns.UI.escapeHtml(student.name)}</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">University Roll No</div>
            <div class="mono" style="font-weight:600;">${ns.UI.escapeHtml(student.rollNo)}</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Branch &amp; Semester</div>
            <div style="font-weight:600;">${ns.UI.escapeHtml(student.branch)} &bull; Sem ${activeSemester}</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Overall Result</div>
            <div>${ns.UI.badgeHtml(`${summary.overallPercentage}% • ${summary.status.label}`, summary.status.tone)}</div>
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom:1.5rem;">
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
                <th>Attendance</th>
              </tr>
            </thead>
            <tbody>
              ${summary.subjects
                .map((s) => {
                  const m = s.mark;
                  const a = s.attendance;
                  return `
                    <tr>
                      <td class="mono">${ns.UI.escapeHtml(s.code)}</td>
                      <td>${ns.UI.escapeHtml(s.name)}</td>
                      <td class="mono">${m ? m.internal : '—'}</td>
                      <td class="mono">${m ? m.practical : '—'}</td>
                      <td class="mono">${m ? m.endSem : '—'}</td>
                      <td class="mono">${m ? `${m.total}/${m.maxTotal}` : '—'}</td>
                      <td class="mono">${m ? m.percentage + '%' : '—'}</td>
                      <td>${m ? m.grade : '—'}</td>
                      <td class="mono">${a ? a.percentage + '%' : '—'}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;padding:1rem;background:var(--bg-canvas);border:1px solid var(--border-subtle);border-radius:var(--radius-md);margin-bottom:1.25rem;">
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Total Marks Obtained</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${summary.sumTotal} / ${summary.sumMax}</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Aggregate Percentage</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${summary.overallPercentage}%</div>
          </div>
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);">Overall Attendance</div>
            <div class="mono" style="font-size:var(--text-lg);font-weight:700;">${summary.avgAttendance}%</div>
          </div>
        </div>

        <div>
          <h4 style="font-size:var(--text-sm);font-weight:600;margin-bottom:0.5rem;">Performance Summary &amp; Recommendations</h4>
          <ul style="display:grid;gap:0.35rem;font-size:var(--text-xs);color:var(--text-secondary);">
            ${insights.map((i) => `<li>&bull; <strong>${ns.UI.escapeHtml(i.title)}:</strong> ${ns.UI.escapeHtml(i.description)}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;

    ns.UI.refreshIcons();

    document.getElementById('btn-print-student-report').addEventListener('click', () => {
      window.print();
    });

    document.getElementById('btn-export-student-csv').addEventListener('click', () => {
      const header = ['Roll No', 'Name', 'Branch', 'Semester', 'Subject Code', 'Subject Name', 'Internal', 'Practical', 'End-Sem', 'Total', 'Max', 'Percentage', 'Grade', 'Attendance %'];
      const csvRows = [header];
      summary.subjects.forEach((s) => {
        csvRows.push([
          student.rollNo,
          student.name,
          student.branch,
          activeSemester,
          s.code,
          s.name,
          s.mark ? s.mark.internal : '',
          s.mark ? s.mark.practical : '',
          s.mark ? s.mark.endSem : '',
          s.mark ? s.mark.total : '',
          s.mark ? s.mark.maxTotal : '',
          s.mark ? s.mark.percentage : '',
          s.mark ? s.mark.grade : '',
          s.attendance ? s.attendance.percentage : ''
        ]);
      });
      ns.UI.downloadCsv(`EduTrack_${student.rollNo}_Sem${activeSemester}.csv`, csvRows);
      ns.UI.showToast('Student report exported as CSV.', 'success');
    });
  }

  function render(viewKey, session) {
    const student = ns.Store.getStudentById(session.userId);
    if (!student) return;
    if (activeSemester === null) activeSemester = Number(student.semester);

    ns.Charts.destroyAll();

    const titles = {
      overview: ['Performance Dashboard', `Semester ${activeSemester} Analytics & Insights`],
      marks: ['Subject Marks & Analytics', 'Detailed breakdown, grades & weak subject detection'],
      attendance: ['Attendance Monitor', 'Subject-wise attendance tracking & threshold alerts'],
      report: ['Academic Report & Profile', 'Print-ready transcript and CSV export']
    };

    const [title, sub] = titles[viewKey] || titles.overview;
    document.getElementById('topbar-title').textContent = title;
    document.getElementById('topbar-subtitle').textContent = sub;
    document.getElementById('topbar-actions').innerHTML = renderSemesterSelector(student);

    const rerender = () => render(viewKey, session);
    bindSemesterSelector(rerender);

    if (viewKey === 'marks') renderMarksView(student);
    else if (viewKey === 'attendance') renderAttendanceView(student);
    else if (viewKey === 'report') renderReportView(student);
    else renderOverview(student);
  }

  ns.StudentDashboard = {
    render,
    resetState: () => {
      activeSemester = null;
      marksSearch = '';
    }
  };
})(window.EduTrack);
