/* ==========================================================================
   EduTrack UI Helpers: Modals, Toasts, Escaping, CSV Export, Profile Modal
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/);
    if (!parts.length || !parts[0]) return 'ST';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const iconName = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-circle' : 'info';
    toast.innerHTML = `<i data-lucide="${iconName}" style="width:16px;height:16px;flex-shrink:0;"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    refreshIcons();
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'all 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 3200);
  }

  function openModal({ title, bodyHtml, footerHtml = '', size = 'md' }) {
    const root = document.getElementById('modal-root');
    const dialog = document.getElementById('modal-dialog');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const footerEl = document.getElementById('modal-footer');

    dialog.className = size === 'lg' ? 'modal modal-lg' : 'modal';
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml;
    footerEl.classList.toggle('hidden', !footerHtml);

    root.classList.remove('hidden');
    refreshIcons();
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.classList.add('hidden');
  }

  function confirmModal({ title, message, confirmText = 'Confirm', confirmTone = 'danger', onConfirm }) {
    openModal({
      title,
      bodyHtml: `<p style="color:var(--text-secondary);font-size:var(--text-sm);">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
        <button type="button" class="btn btn-${confirmTone}" id="modal-confirm-btn">${escapeHtml(confirmText)}</button>
      `
    });
    document.getElementById('modal-cancel-btn').onclick = closeModal;
    document.getElementById('modal-confirm-btn').onclick = () => {
      closeModal();
      if (onConfirm) onConfirm();
    };
  }

  function downloadCsv(filename, rows) {
    const escapeCell = (val) => {
      const s = String(val ?? '');
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const csv = rows.map((r) => r.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function badgeHtml(label, tone = 'neutral') {
    return `<span class="badge badge-${tone}">${escapeHtml(label)}</span>`;
  }

  function attendanceProgressHtml(pct, threshold) {
    const tone = pct < threshold ? 'danger' : pct < threshold + 7 ? 'warning' : 'success';
    return `
      <div class="progress-wrap">
        <div class="progress-track">
          <div class="progress-fill ${tone}" style="width: ${Math.min(100, Math.max(0, pct))}%"></div>
        </div>
        <span class="mono" style="font-size:var(--text-xs);font-weight:600;min-width:44px;text-align:right;">${pct}%</span>
      </div>
    `;
  }

  function openStudentProfileModal(studentId) {
    const student = ns.Store.getStudentById(studentId);
    if (!student) return;
    const config = ns.Store.getConfig();
    const summary = ns.Analytics.computeSemesterSummary(student, student.semester, config);
    const history = ns.Analytics.computeSemesterHistory(student, config);
    const insights = ns.Analytics.generateInsights(student, student.semester, config);

    const strengths = summary.subjects.filter((s) => s.mark && s.mark.percentage >= 75);
    const weak = summary.weakSubjects;

    const historyRows = history
      .map((h) => {
        const deltaStr =
          h.deltaFromPrev === null
            ? '—'
            : h.deltaFromPrev > 0
            ? `<span style="color:var(--status-success);font-weight:600;">+${h.deltaFromPrev}%</span>`
            : h.deltaFromPrev < 0
            ? `<span style="color:var(--status-danger);font-weight:600;">${h.deltaFromPrev}%</span>`
            : '0%';
        return `
          <tr>
            <td>Semester ${h.semester}</td>
            <td class="mono">${h.gradedCount > 0 ? h.overallPercentage + '%' : '—'}</td>
            <td class="mono">${h.totalClasses > 0 ? h.avgAttendance + '%' : '—'}</td>
            <td class="mono">${deltaStr}</td>
            <td>${badgeHtml(h.status.label, h.status.tone)}</td>
          </tr>
        `;
      })
      .join('');

    const subjectRows = summary.subjects
      .map((s) => {
        const m = s.mark;
        const a = s.attendance;
        return `
          <tr class="${m && (!m.passed || m.isWeak) ? 'row-highlight-danger' : ''}">
            <td><span class="mono" style="font-weight:600;">${escapeHtml(s.code)}</span><div style="font-size:var(--text-xs);color:var(--text-muted);">${escapeHtml(s.name)}</div></td>
            <td class="mono">${m ? `${m.internal} / ${m.practical} / ${m.endSem}` : '—'}</td>
            <td class="mono">${m ? `${m.total} / ${m.maxTotal} (${m.percentage}%)` : '—'}</td>
            <td>${m ? badgeHtml(m.grade, m.passed ? (m.isWeak ? 'warning' : 'success') : 'danger') : '—'}</td>
            <td>${a ? attendanceProgressHtml(a.percentage, config.minAttendanceThreshold) : '—'}</td>
          </tr>
        `;
      })
      .join('');

    openModal({
      title: 'Student Academic Profile',
      size: 'lg',
      bodyHtml: `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-bottom:1rem;border-bottom:1px solid var(--border-subtle);margin-bottom:1.25rem;">
          <div style="display:flex;align-items:center;gap:0.875rem;">
            <div class="avatar avatar-lg">${escapeHtml(getInitials(student.name))}</div>
            <div>
              <h4 style="font-size:var(--text-lg);font-weight:600;">${escapeHtml(student.name)}</h4>
              <div style="font-size:var(--text-xs);color:var(--text-muted);">
                Roll No: <span class="mono">${escapeHtml(student.rollNo)}</span> &bull; ${escapeHtml(student.branch)} &bull; Semester ${student.semester} &bull; ${escapeHtml(student.email)}
              </div>
            </div>
          </div>
          <div>${badgeHtml(summary.status.label, summary.status.tone)}</div>
        </div>

        <div class="kpi-grid kpi-grid-4" style="margin-bottom:1.25rem;">
          <div class="kpi-card">
            <span class="kpi-label">Aggregate</span>
            <span class="kpi-value mono">${summary.overallPercentage}%</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Attendance</span>
            <span class="kpi-value mono">${summary.avgAttendance}%</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Passed</span>
            <span class="kpi-value mono">${summary.passedCount}/${summary.totalSubjects}</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Weak Subjects</span>
            <span class="kpi-value mono">${weak.length}</span>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:1.25rem;">
          <div class="card">
            <div class="card-header"><div class="card-title-group"><h3>Academic Strengths</h3></div></div>
            <div class="card-body-compact">
              ${
                strengths.length
                  ? strengths.map((s) => `<div style="display:flex;justify-content:space-between;padding:0.35rem 0;font-size:var(--text-xs);"><span>${escapeHtml(s.name)}</span><span class="mono" style="font-weight:600;color:var(--status-success);">${s.mark.percentage}% (${s.mark.grade})</span></div>`).join('')
                  : '<p style="font-size:var(--text-xs);color:var(--text-muted);">No subjects above 75% in current semester.</p>'
              }
            </div>
          </div>
          <div class="card">
            <div class="card-header"><div class="card-title-group"><h3>Areas Requiring Improvement</h3></div></div>
            <div class="card-body-compact">
              ${
                weak.length
                  ? weak.map((s) => `<div style="display:flex;justify-content:space-between;padding:0.35rem 0;font-size:var(--text-xs);"><span>${escapeHtml(s.name)}</span><span class="mono" style="font-weight:600;color:var(--status-danger);">${s.mark.percentage}% (-${s.mark.gapToThreshold}% target)</span></div>`).join('')
                  : '<p style="font-size:var(--text-xs);color:var(--status-success);">All graded subjects meet the target threshold.</p>'
              }
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:1.25rem;">
          <div class="card-header"><div class="card-title-group"><h3>Semester ${student.semester} Subject Breakdown</h3></div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Int / Prac / End</th>
                  <th>Total</th>
                  <th>Grade</th>
                  <th>Attendance</th>
                </tr>
              </thead>
              <tbody>${subjectRows || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">No records for this semester.</td></tr>'}</tbody>
            </table>
          </div>
        </div>

        <div class="card" style="margin-bottom:1.25rem;">
          <div class="card-header"><div class="card-title-group"><h3>Semester History</h3></div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Semester</th><th>Aggregate</th><th>Attendance</th><th>Change</th><th>Status</th></tr>
              </thead>
              <tbody>${historyRows || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">No history available.</td></tr>'}</tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title-group"><h3>Rule-Based Insights</h3></div></div>
          <div class="card-body-compact">
            <div class="insight-list">
              ${insights
                .map(
                  (ins) => `
                  <div class="insight-item ${ins.tone}">
                    <i data-lucide="${ins.icon}" class="insight-icon"></i>
                    <div>
                      <div class="insight-title">${escapeHtml(ins.title)}</div>
                      <div class="insight-desc">${escapeHtml(ins.description)}</div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" id="profile-close-btn">Close</button>`
    });
    document.getElementById('profile-close-btn').onclick = closeModal;
  }

  ns.UI = {
    escapeHtml,
    getInitials,
    refreshIcons,
    showToast,
    openModal,
    closeModal,
    confirmModal,
    downloadCsv,
    badgeHtml,
    attendanceProgressHtml,
    openStudentProfileModal
  };
})(window.EduTrack);
