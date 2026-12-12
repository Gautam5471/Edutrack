/* ==========================================================================
   EduTrack Chart.js Wrapper
   Manages lifecycle & dynamic updates for all dashboard charts
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  const instances = {};

  function destroyChart(canvasId) {
    if (instances[canvasId]) {
      instances[canvasId].destroy();
      delete instances[canvasId];
    }
  }

  function destroyAll() {
    Object.keys(instances).forEach(destroyChart);
  }

  function getCtx(canvasId) {
    if (typeof window.Chart === 'undefined') return null;
    const el = document.getElementById(canvasId);
    if (!el) return null;
    destroyChart(canvasId);
    return el.getContext('2d');
  }

  const baseFont = {
    family: "'Inter', -apple-system, sans-serif",
    size: 12
  };

  function renderSubjectMarksChart(canvasId, summary) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const graded = summary.subjects.filter((s) => s.mark);
    const labels = graded.map((s) => s.code);
    const data = graded.map((s) => s.mark.percentage);
    const colors = graded.map((s) => {
      if (!s.mark.passed) return '#ef4444';
      if (s.mark.isWeak) return '#f59e0b';
      return '#4f46e5';
    });

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Percentage (%)',
            data,
            backgroundColor: colors,
            borderRadius: 6,
            maxBarThickness: 42
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0].dataIndex;
                return `${graded[idx].code} — ${graded[idx].name}`;
              },
              label: (item) => {
                const m = graded[item.dataIndex].mark;
                return ` ${m.percentage}% (${m.total}/${m.maxTotal}) • Grade ${m.grade}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#f1f5f9' },
            ticks: { font: baseFont, callback: (v) => v + '%' }
          },
          x: {
            grid: { display: false },
            ticks: { font: baseFont }
          }
        }
      }
    });
  }

  function renderSemesterTrendChart(canvasId, history) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const withMarks = history.filter((h) => h.gradedCount > 0);
    const labels = withMarks.map((h) => `Sem ${h.semester}`);
    const marksData = withMarks.map((h) => h.overallPercentage);
    const attData = withMarks.map((h) => h.avgAttendance);

    instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Academic %',
            data: marksData,
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.1)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.3,
            pointRadius: 4,
            pointBackgroundColor: '#4f46e5'
          },
          {
            label: 'Attendance %',
            data: attData,
            borderColor: '#059669',
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderDash: [5, 4],
            tension: 0.3,
            pointRadius: 3.5,
            pointBackgroundColor: '#059669'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { boxWidth: 10, font: baseFont }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#f1f5f9' },
            ticks: { font: baseFont, callback: (v) => v + '%' }
          },
          x: {
            grid: { display: false },
            ticks: { font: baseFont }
          }
        }
      }
    });
  }

  function renderAttendanceChart(canvasId, summary) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const withAtt = summary.subjects.filter((s) => s.attendance);
    const labels = withAtt.map((s) => s.code);
    const data = withAtt.map((s) => s.attendance.percentage);
    const colors = withAtt.map((s) => (s.attendance.isLow ? '#ef4444' : '#10b981'));

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Attendance (%)',
            data,
            backgroundColor: colors,
            borderRadius: 6,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => {
                const s = withAtt[items[0].dataIndex];
                return `${s.code} — ${s.name}`;
              },
              label: (item) => {
                const a = withAtt[item.dataIndex].attendance;
                return ` ${a.percentage}% (${a.attended}/${a.total} classes)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#f1f5f9' },
            ticks: { font: baseFont, callback: (v) => v + '%' }
          },
          y: {
            grid: { display: false },
            ticks: { font: baseFont }
          }
        }
      }
    });
  }

  function renderSubjectBreakdownChart(canvasId, summary) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const graded = summary.subjects.filter((s) => s.mark);
    const labels = graded.map((s) => s.code);

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Internal',
            data: graded.map((s) => s.mark.internal),
            backgroundColor: '#6366f1',
            borderRadius: 3
          },
          {
            label: 'Practical',
            data: graded.map((s) => s.mark.practical),
            backgroundColor: '#10b981',
            borderRadius: 3
          },
          {
            label: 'End-Sem',
            data: graded.map((s) => s.mark.endSem),
            backgroundColor: '#0f172a',
            borderRadius: 3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { boxWidth: 10, font: baseFont }
          }
        },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { font: baseFont } },
          y: { stacked: true, beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { font: baseFont } }
        }
      }
    });
  }

  function renderClassBranchChart(canvasId, classAnalytics) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const labels = classAnalytics.branchAverages.map((b) => b.branch);
    const data = classAnalytics.branchAverages.map((b) => b.avgPercentage);

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Avg Percentage (%)',
            data,
            backgroundColor: '#4f46e5',
            borderRadius: 6,
            maxBarThickness: 48
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: '#f1f5f9' },
            ticks: { font: baseFont, callback: (v) => v + '%' }
          },
          x: { grid: { display: false }, ticks: { font: baseFont } }
        }
      }
    });
  }

  function renderClassStatusDoughnut(canvasId, classAnalytics) {
    const ctx = getCtx(canvasId);
    if (!ctx) return;

    const counts = { Excellent: 0, 'Good Standing': 0, 'Needs Attention': 0, 'At Risk': 0 };
    classAnalytics.summaries.forEach((x) => {
      const label = x.summary.status.label;
      if (counts[label] !== undefined) counts[label] += 1;
    });

    instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(counts),
        datasets: [
          {
            data: Object.values(counts),
            backgroundColor: ['#10b981', '#4f46e5', '#f59e0b', '#ef4444'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 10, padding: 14, font: baseFont }
          }
        }
      }
    });
  }

  ns.Charts = {
    destroyAll,
    renderSubjectMarksChart,
    renderSemesterTrendChart,
    renderAttendanceChart,
    renderSubjectBreakdownChart,
    renderClassBranchChart,
    renderClassStatusDoughnut
  };
})(window.EduTrack);
