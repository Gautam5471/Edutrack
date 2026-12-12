/* ==========================================================================
   EduTrack Analytics Engine
   Configurable calculations, trend comparisons & rule-based insights
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function getMaxTotal(config) {
    return Number(config.maxInternal) + Number(config.maxPractical) + Number(config.maxEndSem);
  }

  function computeGrade(percentage, passPercentage) {
    if (percentage < passPercentage) return 'F';
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B+';
    if (percentage >= 60) return 'B';
    if (percentage >= 50) return 'C';
    return 'D';
  }

  function computeSubjectResult(markObj, config) {
    const maxTotal = getMaxTotal(config);
    const internal = Number(markObj.internal || 0);
    const practical = Number(markObj.practical || 0);
    const endSem = Number(markObj.endSem || 0);
    const total = internal + practical + endSem;
    const percentage = maxTotal > 0 ? round1((total / maxTotal) * 100) : 0;
    const passed = percentage >= Number(config.passPercentage);
    const isWeak = percentage < Number(config.weakSubjectThreshold);
    const grade = computeGrade(percentage, Number(config.passPercentage));

    return {
      internal,
      practical,
      endSem,
      total,
      maxTotal,
      percentage,
      grade,
      passed,
      isWeak,
      gapToMax: round1(maxTotal - total),
      gapToThreshold: isWeak ? round1(Number(config.weakSubjectThreshold) - percentage) : 0
    };
  }

  function computeAttendancePercentage(attended, total) {
    const t = Number(total || 0);
    const a = Number(attended || 0);
    if (t <= 0) return 0;
    return round1((a / t) * 100);
  }

  function getAcademicStatus(overallPct, avgAttendance, failedCount, weakCount, config) {
    if (failedCount > 0 || (overallPct > 0 && overallPct < config.passPercentage)) {
      return { label: 'At Risk', tone: 'danger' };
    }
    if (weakCount > 0 || (avgAttendance > 0 && avgAttendance < config.minAttendanceThreshold)) {
      return { label: 'Needs Attention', tone: 'warning' };
    }
    if (overallPct >= 80) {
      return { label: 'Excellent', tone: 'success' };
    }
    if (overallPct > 0) {
      return { label: 'Good Standing', tone: 'info' };
    }
    return { label: 'No Data', tone: 'neutral' };
  }

  function computeSemesterSummary(student, semester, config) {
    const semKey = String(semester);
    const catalog = ns.Store.getSubjectsForSemester(semester);
    const marksMap = (student.marks && student.marks[semKey]) || {};
    const attMap = (student.attendance && student.attendance[semKey]) || {};

    const subjects = [];
    let sumTotal = 0;
    let sumMax = 0;
    let passedCount = 0;
    let gradedCount = 0;
    let totalAttended = 0;
    let totalClasses = 0;

    // Include catalog subjects + any extra recorded codes
    const seenCodes = new Set();
    const orderedSubjects = [...catalog];
    Object.keys(marksMap).forEach((code) => {
      if (!orderedSubjects.some((s) => s.code === code)) {
        orderedSubjects.push({ code, name: code });
      }
    });

    orderedSubjects.forEach((subj) => {
      seenCodes.add(subj.code);
      const rawMark = marksMap[subj.code];
      const rawAtt = attMap[subj.code];

      const markResult = rawMark ? computeSubjectResult(rawMark, config) : null;
      const attPct = rawAtt ? computeAttendancePercentage(rawAtt.attended, rawAtt.total) : null;
      const lowAttendance = attPct !== null && attPct < Number(config.minAttendanceThreshold);

      if (markResult) {
        gradedCount += 1;
        sumTotal += markResult.total;
        sumMax += markResult.maxTotal;
        if (markResult.passed) passedCount += 1;
      }

      if (rawAtt && Number(rawAtt.total) > 0) {
        totalAttended += Number(rawAtt.attended);
        totalClasses += Number(rawAtt.total);
      }

      if (markResult || rawAtt) {
        subjects.push({
          code: subj.code,
          name: subj.name,
          mark: markResult,
          attendance: rawAtt
            ? {
                attended: Number(rawAtt.attended),
                total: Number(rawAtt.total),
                percentage: attPct,
                isLow: lowAttendance
              }
            : null
        });
      }
    });

    const overallPercentage = sumMax > 0 ? round1((sumTotal / sumMax) * 100) : 0;
    const avgAttendance = totalClasses > 0 ? round1((totalAttended / totalClasses) * 100) : 0;
    const weakSubjects = subjects.filter((s) => s.mark && s.mark.isWeak);
    const failedSubjects = subjects.filter((s) => s.mark && !s.mark.passed);
    const lowAttendanceSubjects = subjects.filter((s) => s.attendance && s.attendance.isLow);

    const status = getAcademicStatus(
      overallPercentage,
      avgAttendance,
      failedSubjects.length,
      weakSubjects.length,
      config
    );

    return {
      semester: Number(semester),
      subjects,
      totalSubjects: gradedCount || subjects.length,
      gradedCount,
      passedCount,
      sumTotal,
      sumMax,
      overallPercentage,
      avgAttendance,
      totalAttended,
      totalClasses,
      weakSubjects,
      failedSubjects,
      lowAttendanceSubjects,
      status
    };
  }

  function computeSemesterHistory(student, config) {
    const semSet = new Set();
    Object.keys(student.marks || {}).forEach((k) => semSet.add(Number(k)));
    Object.keys(student.attendance || {}).forEach((k) => semSet.add(Number(k)));
    if (student.semester) semSet.add(Number(student.semester));

    const sortedSems = Array.from(semSet).sort((a, b) => a - b);
    const history = [];

    sortedSems.forEach((sem) => {
      const summary = computeSemesterSummary(student, sem, config);
      if (summary.gradedCount > 0 || summary.totalClasses > 0) {
        const prev = history.length > 0 ? history[history.length - 1] : null;
        const delta = prev && prev.gradedCount > 0 && summary.gradedCount > 0
          ? round1(summary.overallPercentage - prev.overallPercentage)
          : null;
        history.push({
          ...summary,
          deltaFromPrev: delta
        });
      }
    });

    return history;
  }

  function generateInsights(student, semester, config) {
    const insights = [];
    const summary = computeSemesterSummary(student, semester, config);
    const history = computeSemesterHistory(student, config);
    const currentEntry = history.find((h) => h.semester === Number(semester));

    // 1. Semester-over-semester trend insight
    if (currentEntry && currentEntry.deltaFromPrev !== null) {
      const d = currentEntry.deltaFromPrev;
      if (d > 0) {
        insights.push({
          tone: 'success',
          icon: 'trending-up',
          title: `Performance improved by +${d}%`,
          description: `Your Semester ${semester} aggregate (${summary.overallPercentage}%) is up ${d} percentage points compared to the previous semester.`
        });
      } else if (d < 0) {
        insights.push({
          tone: 'warning',
          icon: 'trending-down',
          title: `Performance declined by ${d}%`,
          description: `Your Semester ${semester} aggregate (${summary.overallPercentage}%) dropped ${Math.abs(d)} percentage points from the previous semester.`
        });
      } else {
        insights.push({
          tone: 'info',
          icon: 'minus',
          title: 'Consistent semester performance',
          description: `Your Semester ${semester} aggregate (${summary.overallPercentage}%) matches your previous semester.`
        });
      }
    }

    // 2. Failed subjects
    summary.failedSubjects.forEach((s) => {
      insights.push({
        tone: 'danger',
        icon: 'alert-octagon',
        title: `Failed in ${s.name} (${s.mark.percentage}%)`,
        description: `Scored ${s.mark.total}/${s.mark.maxTotal}, which is below the ${config.passPercentage}% passing requirement. Immediate remedial focus needed.`
      });
    });

    // 3. Weak subjects (passing or failing, below weak threshold)
    summary.weakSubjects
      .filter((s) => s.mark.passed)
      .forEach((s) => {
        insights.push({
          tone: 'warning',
          icon: 'alert-triangle',
          title: `You need to improve your ${s.name} marks`,
          description: `Currently at ${s.mark.percentage}% (${s.mark.total}/${s.mark.maxTotal}) — ${s.mark.gapToThreshold}% below the ${config.weakSubjectThreshold}% target threshold (${s.mark.gapToMax} marks short of max).`
        });
      });

    // 4. Low attendance warnings
    summary.lowAttendanceSubjects.forEach((s) => {
      insights.push({
        tone: 'danger',
        icon: 'calendar-x',
        title: `Low attendance in ${s.name} (${s.attendance.percentage}%)`,
        description: `Attended ${s.attendance.attended} of ${s.attendance.total} classes, which is below the required ${config.minAttendanceThreshold}% threshold.`
      });
    });

    // 5. Top strength
    const graded = summary.subjects.filter((s) => s.mark);
    if (graded.length > 0) {
      const top = [...graded].sort((a, b) => b.mark.percentage - a.mark.percentage)[0];
      if (top.mark.percentage >= 75) {
        insights.push({
          tone: 'success',
          icon: 'award',
          title: `Strongest subject: ${top.name} (${top.mark.percentage}%)`,
          description: `Earned Grade ${top.mark.grade} (${top.mark.total}/${top.mark.maxTotal}) in ${top.code}.`
        });
      }
    }

    if (insights.length === 0) {
      insights.push({
        tone: 'info',
        icon: 'info',
        title: 'No academic alerts for this semester',
        description: 'Record marks and attendance to generate performance insights.'
      });
    }

    return insights;
  }

  function computeClassAnalytics(students, config) {
    const summaries = students.map((st) => {
      const semSummary = computeSemesterSummary(st, st.semester, config);
      return {
        student: st,
        summary: semSummary
      };
    });

    const withMarks = summaries.filter((x) => x.summary.gradedCount > 0);
    const withAtt = summaries.filter((x) => x.summary.totalClasses > 0);

    const avgPercentage = withMarks.length
      ? round1(withMarks.reduce((acc, x) => acc + x.summary.overallPercentage, 0) / withMarks.length)
      : 0;

    const avgAttendance = withAtt.length
      ? round1(withAtt.reduce((acc, x) => acc + x.summary.avgAttendance, 0) / withAtt.length)
      : 0;

    const passingStudents = withMarks.filter((x) => x.summary.failedSubjects.length === 0);
    const passRate = withMarks.length ? round1((passingStudents.length / withMarks.length) * 100) : 0;

    const atRiskStudents = summaries.filter(
      (x) =>
        x.summary.failedSubjects.length > 0 ||
        x.summary.weakSubjects.length > 0 ||
        (x.summary.totalClasses > 0 && x.summary.avgAttendance < config.minAttendanceThreshold)
    );

    // Branch breakdown
    const branchMap = {};
    withMarks.forEach((x) => {
      const b = x.student.branch;
      if (!branchMap[b]) branchMap[b] = { sumPct: 0, count: 0 };
      branchMap[b].sumPct += x.summary.overallPercentage;
      branchMap[b].count += 1;
    });
    const branchAverages = Object.keys(branchMap).map((branch) => ({
      branch,
      avgPercentage: round1(branchMap[branch].sumPct / branchMap[branch].count),
      count: branchMap[branch].count
    }));

    return {
      totalStudents: students.length,
      avgPercentage,
      avgAttendance,
      passRate,
      atRiskCount: atRiskStudents.length,
      atRiskStudents,
      summaries,
      branchAverages
    };
  }

  ns.Analytics = {
    round1,
    getMaxTotal,
    computeGrade,
    computeSubjectResult,
    computeAttendancePercentage,
    computeSemesterSummary,
    computeSemesterHistory,
    generateInsights,
    computeClassAnalytics
  };
})(window.EduTrack);
