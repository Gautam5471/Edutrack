/* ==========================================================================
   EduTrack Data Store & Realistic AKTU B.Tech Seed Data
   Persisted in Browser LocalStorage (No Backend)
   ========================================================================== */

window.EduTrack = window.EduTrack || {};

(function (ns) {
  const STORAGE_KEY = 'edutrack_state_v2';
  const SESSION_KEY = 'edutrack_session_v1';

  const DEFAULT_CONFIG = {
    maxInternal: 30,
    maxPractical: 20,
    maxEndSem: 50,
    passPercentage: 40,
    weakSubjectThreshold: 55,
    minAttendanceThreshold: 75,
    academicSession: '2025-26'
  };

  // Realistic AKTU-aligned subjects by semester
  const SUBJECT_CATALOG = {
    1: [
      { code: 'KAS101T', name: 'Engineering Physics' },
      { code: 'KAS103T', name: 'Engineering Mathematics-I' },
      { code: 'KEE101T', name: 'Basic Electrical Engineering' },
      { code: 'KCS101T', name: 'Programming for Problem Solving' },
      { code: 'KWS101P', name: 'Engineering Graphics & Design' }
    ],
    2: [
      { code: 'KAS202T', name: 'Engineering Chemistry' },
      { code: 'KAS203T', name: 'Engineering Mathematics-II' },
      { code: 'KEC201T', name: 'Emerging Domain in Electronics' },
      { code: 'KME201T', name: 'Fundamentals of Mechanical Engg' },
      { code: 'KCS201P', name: 'Problem Solving Lab' }
    ],
    3: [
      { code: 'KCS301', name: 'Data Structures' },
      { code: 'KCS302', name: 'Computer Organization & Architecture' },
      { code: 'KCS303', name: 'Discrete Structures & Logic' },
      { code: 'KAS302', name: 'Mathematics-IV' },
      { code: 'KOE034', name: 'Python Programming' }
    ],
    4: [
      { code: 'KCS401', name: 'Operating Systems' },
      { code: 'KCS402', name: 'Theory of Automata & Formal Languages' },
      { code: 'KCS403', name: 'Microprocessor' },
      { code: 'KAS401', name: 'Technical Communication' },
      { code: 'KVE401', name: 'Universal Human Values' }
    ],
    5: [
      { code: 'KCS501', name: 'Database Management System' },
      { code: 'KCS502', name: 'Compiler Design' },
      { code: 'KCS503', name: 'Design & Analysis of Algorithms' },
      { code: 'KCS052', name: 'Web Designing' },
      { code: 'KCS055', name: 'Machine Learning Techniques' }
    ],
    6: [
      { code: 'KCS601', name: 'Software Engineering' },
      { code: 'KCS602', name: 'Web Technology' },
      { code: 'KCS603', name: 'Computer Networks' },
      { code: 'KCS061', name: 'Big Data' },
      { code: 'KNC602', name: 'Indian Tradition & Culture' }
    ],
    7: [
      { code: 'KCS701', name: 'Artificial Intelligence' },
      { code: 'KCS071', name: 'Cloud Computing' },
      { code: 'KOE074', name: 'Renewable Energy Resources' },
      { code: 'KCS751', name: 'Project Phase-I' }
    ],
    8: [
      { code: 'KCS801', name: 'Distributed Systems' },
      { code: 'KOE083', name: 'Entrepreneurship Development' },
      { code: 'KCS851', name: 'Major Project' }
    ]
  };

  function createSeedData() {
    return {
      config: { ...DEFAULT_CONFIG },
      faculty: [
        {
          id: 'fac-1',
          name: 'Dr. Rajeshwar Verma',
          email: 'faculty@aktu.ac.in',
          password: 'faculty123',
          department: 'Computer Science & Engineering',
          designation: 'Associate Professor'
        }
      ],
      students: [
        {
          id: 'stu-1',
          name: 'Aarav Sharma',
          rollNo: '2201320100041',
          email: 'aarav.sharma@aktu.ac.in',
          password: 'student123',
          branch: 'CSE',
          semester: 5,
          academicYear: '2025-26',
          marks: {
            1: {
              KAS101T: { internal: 22, practical: 15, endSem: 33 },
              KAS103T: { internal: 23, practical: 16, endSem: 35 },
              KEE101T: { internal: 20, practical: 14, endSem: 30 },
              KCS101T: { internal: 25, practical: 17, endSem: 38 },
              KWS101P: { internal: 24, practical: 17, endSem: 36 }
            },
            2: {
              KAS202T: { internal: 21, practical: 15, endSem: 32 },
              KAS203T: { internal: 24, practical: 16, endSem: 36 },
              KEC201T: { internal: 22, practical: 15, endSem: 34 },
              KME201T: { internal: 20, practical: 14, endSem: 31 },
              KCS201P: { internal: 26, practical: 18, endSem: 40 }
            },
            3: {
              KCS301: { internal: 22, practical: 16, endSem: 36 },
              KCS302: { internal: 20, practical: 15, endSem: 31 },
              KCS303: { internal: 24, practical: 16, endSem: 35 },
              KAS302: { internal: 19, practical: 14, endSem: 28 },
              KOE034: { internal: 25, practical: 18, endSem: 40 }
            },
            4: {
              KCS401: { internal: 24, practical: 17, endSem: 38 },
              KCS402: { internal: 21, practical: 15, endSem: 34 },
              KCS403: { internal: 22, practical: 16, endSem: 33 },
              KAS401: { internal: 25, practical: 17, endSem: 39 },
              KVE401: { internal: 26, practical: 18, endSem: 41 }
            },
            5: {
              KCS501: { internal: 26, practical: 18, endSem: 42 },
              KCS502: { internal: 18, practical: 13, endSem: 21 }, // Weak subject (52%)
              KCS503: { internal: 25, practical: 17, endSem: 39 },
              KCS052: { internal: 27, practical: 19, endSem: 43 },
              KCS055: { internal: 24, practical: 17, endSem: 38 }
            }
          },
          attendance: {
            1: {
              KAS101T: { attended: 34, total: 40 },
              KAS103T: { attended: 36, total: 42 },
              KEE101T: { attended: 32, total: 40 },
              KCS101T: { attended: 37, total: 40 },
              KWS101P: { attended: 35, total: 40 }
            },
            2: {
              KAS202T: { attended: 35, total: 42 },
              KAS203T: { attended: 37, total: 42 },
              KEC201T: { attended: 33, total: 40 },
              KME201T: { attended: 31, total: 40 },
              KCS201P: { attended: 38, total: 40 }
            },
            3: {
              KCS301: { attended: 36, total: 42 },
              KCS302: { attended: 34, total: 42 },
              KCS303: { attended: 35, total: 40 },
              KAS302: { attended: 31, total: 42 },
              KOE034: { attended: 38, total: 40 }
            },
            4: {
              KCS401: { attended: 38, total: 44 },
              KCS402: { attended: 35, total: 44 },
              KCS403: { attended: 34, total: 42 },
              KAS401: { attended: 39, total: 42 },
              KVE401: { attended: 36, total: 40 }
            },
            5: {
              KCS501: { attended: 38, total: 42 },
              KCS502: { attended: 27, total: 40 }, // 67.5% - below 75%
              KCS503: { attended: 35, total: 42 },
              KCS052: { attended: 37, total: 40 },
              KCS055: { attended: 33, total: 42 }
            }
          }
        },
        {
          id: 'stu-2',
          name: 'Priya Verma',
          rollNo: '2201320100089',
          email: 'priya.verma@aktu.ac.in',
          password: 'student123',
          branch: 'CSE',
          semester: 5,
          academicYear: '2025-26',
          marks: {
            1: {
              KAS101T: { internal: 19, practical: 14, endSem: 28 },
              KAS103T: { internal: 18, practical: 13, endSem: 25 },
              KEE101T: { internal: 17, practical: 13, endSem: 24 },
              KCS101T: { internal: 21, practical: 15, endSem: 31 },
              KWS101P: { internal: 20, practical: 14, endSem: 29 }
            },
            2: {
              KAS202T: { internal: 18, practical: 13, endSem: 26 },
              KAS203T: { internal: 17, practical: 12, endSem: 23 },
              KEC201T: { internal: 19, practical: 14, endSem: 27 },
              KME201T: { internal: 18, practical: 13, endSem: 25 },
              KCS201P: { internal: 22, practical: 15, endSem: 32 }
            },
            3: {
              KCS301: { internal: 20, practical: 14, endSem: 29 },
              KCS302: { internal: 18, practical: 13, endSem: 26 },
              KCS303: { internal: 19, practical: 14, endSem: 28 },
              KAS302: { internal: 16, practical: 12, endSem: 22 },
              KOE034: { internal: 22, practical: 16, endSem: 34 }
            },
            4: {
              KCS401: { internal: 19, practical: 14, endSem: 25 },
              KCS402: { internal: 17, practical: 12, endSem: 20 },
              KCS403: { internal: 18, practical: 13, endSem: 23 },
              KAS401: { internal: 21, practical: 15, endSem: 31 },
              KVE401: { internal: 22, practical: 16, endSem: 33 }
            },
            5: {
              KCS501: { internal: 18, practical: 13, endSem: 22 },
              KCS502: { internal: 12, practical: 10, endSem: 14 }, // Fail (36%)
              KCS503: { internal: 16, practical: 12, endSem: 21 }, // Weak (49%)
              KCS052: { internal: 23, practical: 16, endSem: 32 },
              KCS055: { internal: 19, practical: 14, endSem: 25 }
            }
          },
          attendance: {
            4: {
              KCS401: { attended: 30, total: 44 },
              KCS402: { attended: 28, total: 44 },
              KCS403: { attended: 29, total: 42 },
              KAS401: { attended: 33, total: 42 },
              KVE401: { attended: 32, total: 40 }
            },
            5: {
              KCS501: { attended: 29, total: 42 },
              KCS502: { attended: 24, total: 40 },
              KCS503: { attended: 28, total: 42 },
              KCS052: { attended: 32, total: 40 },
              KCS055: { attended: 27, total: 42 }
            }
          }
        },
        {
          id: 'stu-3',
          name: 'Rohan Malhotra',
          rollNo: '2201320100104',
          email: 'rohan.malhotra@aktu.ac.in',
          password: 'student123',
          branch: 'CSE',
          semester: 5,
          academicYear: '2025-26',
          marks: {
            4: {
              KCS401: { internal: 27, practical: 18, endSem: 43 },
              KCS402: { internal: 26, practical: 18, endSem: 41 },
              KCS403: { internal: 25, practical: 17, endSem: 40 },
              KAS401: { internal: 27, practical: 18, endSem: 42 },
              KVE401: { internal: 28, practical: 19, endSem: 44 }
            },
            5: {
              KCS501: { internal: 28, practical: 19, endSem: 45 },
              KCS502: { internal: 26, practical: 18, endSem: 42 },
              KCS503: { internal: 27, practical: 19, endSem: 44 },
              KCS052: { internal: 28, practical: 19, endSem: 43 },
              KCS055: { internal: 27, practical: 18, endSem: 44 }
            }
          },
          attendance: {
            4: {
              KCS401: { attended: 41, total: 44 },
              KCS402: { attended: 40, total: 44 },
              KCS403: { attended: 39, total: 42 },
              KAS401: { attended: 40, total: 42 },
              KVE401: { attended: 38, total: 40 }
            },
            5: {
              KCS501: { attended: 40, total: 42 },
              KCS502: { attended: 37, total: 40 },
              KCS503: { attended: 39, total: 42 },
              KCS052: { attended: 38, total: 40 },
              KCS055: { attended: 39, total: 42 }
            }
          }
        },
        {
          id: 'stu-4',
          name: 'Ananya Gupta',
          rollNo: '2201320130018',
          email: 'ananya.gupta@aktu.ac.in',
          password: 'student123',
          branch: 'IT',
          semester: 5,
          academicYear: '2025-26',
          marks: {
            4: {
              KCS401: { internal: 23, practical: 16, endSem: 36 },
              KCS402: { internal: 22, practical: 15, endSem: 33 },
              KCS403: { internal: 21, practical: 15, endSem: 32 },
              KAS401: { internal: 26, practical: 18, endSem: 40 },
              KVE401: { internal: 25, practical: 17, endSem: 39 }
            },
            5: {
              KCS501: { internal: 25, practical: 17, endSem: 38 },
              KCS502: { internal: 22, practical: 16, endSem: 35 },
              KCS503: { internal: 24, practical: 17, endSem: 37 },
              KCS052: { internal: 26, practical: 18, endSem: 41 },
              KCS055: { internal: 23, practical: 16, endSem: 35 }
            }
          },
          attendance: {
            5: {
              KCS501: { attended: 36, total: 42 },
              KCS502: { attended: 33, total: 40 },
              KCS503: { attended: 34, total: 42 },
              KCS052: { attended: 36, total: 40 },
              KCS055: { attended: 35, total: 42 }
            }
          }
        },
        {
          id: 'stu-5',
          name: 'Kabir Singhania',
          rollNo: '2301320310027',
          email: 'kabir.singhania@aktu.ac.in',
          password: 'student123',
          branch: 'ECE',
          semester: 3,
          academicYear: '2025-26',
          marks: {
            2: {
              KAS202T: { internal: 22, practical: 16, endSem: 34 },
              KAS203T: { internal: 24, practical: 17, endSem: 37 },
              KEC201T: { internal: 25, practical: 18, endSem: 39 },
              KME201T: { internal: 20, practical: 15, endSem: 30 },
              KCS201P: { internal: 23, practical: 17, endSem: 36 }
            },
            3: {
              KCS301: { internal: 21, practical: 15, endSem: 32 },
              KCS302: { internal: 23, practical: 16, endSem: 36 },
              KCS303: { internal: 17, practical: 13, endSem: 21 }, // Weak (51%)
              KAS302: { internal: 24, practical: 17, endSem: 38 },
              KOE034: { internal: 22, practical: 16, endSem: 35 }
            }
          },
          attendance: {
            3: {
              KCS301: { attended: 33, total: 42 },
              KCS302: { attended: 35, total: 42 },
              KCS303: { attended: 28, total: 40 }, // 70%
              KAS302: { attended: 36, total: 42 },
              KOE034: { attended: 34, total: 40 }
            }
          }
        },
        {
          id: 'stu-6',
          name: 'Sneha Patel',
          rollNo: '2301320100052',
          email: 'sneha.patel@aktu.ac.in',
          password: 'student123',
          branch: 'CSE',
          semester: 3,
          academicYear: '2025-26',
          marks: {
            2: {
              KAS202T: { internal: 25, practical: 18, endSem: 40 },
              KAS203T: { internal: 26, practical: 18, endSem: 42 },
              KEC201T: { internal: 24, practical: 17, endSem: 38 },
              KME201T: { internal: 23, practical: 16, endSem: 36 },
              KCS201P: { internal: 27, practical: 19, endSem: 43 }
            },
            3: {
              KCS301: { internal: 27, practical: 18, endSem: 43 },
              KCS302: { internal: 25, practical: 17, endSem: 40 },
              KCS303: { internal: 26, practical: 18, endSem: 41 },
              KAS302: { internal: 25, practical: 17, endSem: 39 },
              KOE034: { internal: 28, practical: 19, endSem: 45 }
            }
          },
          attendance: {
            3: {
              KCS301: { attended: 39, total: 42 },
              KCS302: { attended: 38, total: 42 },
              KCS303: { attended: 37, total: 40 },
              KAS302: { attended: 38, total: 42 },
              KOE034: { attended: 39, total: 40 }
            }
          }
        },
        {
          id: 'stu-7',
          name: 'Vikramaditya Rao',
          rollNo: '2201320400019',
          email: 'vikram.rao@aktu.ac.in',
          password: 'student123',
          branch: 'ME',
          semester: 5,
          academicYear: '2025-26',
          marks: {
            4: {
              KCS401: { internal: 20, practical: 14, endSem: 30 },
              KCS402: { internal: 19, practical: 14, endSem: 28 },
              KCS403: { internal: 21, practical: 15, endSem: 31 },
              KAS401: { internal: 22, practical: 16, endSem: 33 },
              KVE401: { internal: 24, practical: 17, endSem: 36 }
            },
            5: {
              KCS501: { internal: 21, practical: 15, endSem: 32 },
              KCS502: { internal: 19, practical: 14, endSem: 29 },
              KCS503: { internal: 17, practical: 12, endSem: 20 }, // Weak (49%)
              KCS052: { internal: 22, practical: 16, endSem: 34 },
              KCS055: { internal: 20, practical: 15, endSem: 31 }
            }
          },
          attendance: {
            5: {
              KCS501: { attended: 33, total: 42 },
              KCS502: { attended: 31, total: 40 },
              KCS503: { attended: 29, total: 42 }, // 69%
              KCS052: { attended: 34, total: 40 },
              KCS055: { attended: 32, total: 42 }
            }
          }
        }
      ]
    };
  }

  let state = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students) && parsed.config) {
          state = parsed;
          return state;
        }
      }
    } catch (err) {
      console.warn('Failed to parse EduTrack state, resetting to seed:', err);
    }
    state = createSeedData();
    save();
    return state;
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function getConfig() {
    return getState().config;
  }

  function updateConfig(partial) {
    const s = getState();
    s.config = { ...s.config, ...partial };
    save();
    return s.config;
  }

  function getStudents() {
    return getState().students;
  }

  function getStudentById(id) {
    return getStudents().find((st) => st.id === id) || null;
  }

  function addStudent(payload) {
    const s = getState();
    const id = 'stu-' + Date.now();
    const newStudent = {
      id,
      name: payload.name.trim(),
      rollNo: payload.rollNo.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password || 'student123',
      branch: payload.branch,
      semester: Number(payload.semester),
      academicYear: payload.academicYear || s.config.academicSession,
      marks: {},
      attendance: {}
    };
    s.students.unshift(newStudent);
    save();
    return newStudent;
  }

  function updateStudent(id, payload) {
    const s = getState();
    const idx = s.students.findIndex((st) => st.id === id);
    if (idx === -1) return null;
    s.students[idx] = {
      ...s.students[idx],
      name: payload.name.trim(),
      rollNo: payload.rollNo.trim(),
      email: payload.email.trim().toLowerCase(),
      branch: payload.branch,
      semester: Number(payload.semester),
      academicYear: payload.academicYear || s.students[idx].academicYear
    };
    save();
    return s.students[idx];
  }

  function deleteStudent(id) {
    const s = getState();
    s.students = s.students.filter((st) => st.id !== id);
    save();
  }

  function getSubjectsForSemester(semester) {
    return SUBJECT_CATALOG[Number(semester)] || SUBJECT_CATALOG[5];
  }

  function upsertMark(studentId, semester, subjectCode, markObj) {
    const student = getStudentById(studentId);
    if (!student) return null;
    const semKey = String(semester);
    if (!student.marks[semKey]) student.marks[semKey] = {};
    student.marks[semKey][subjectCode] = {
      internal: Number(markObj.internal),
      practical: Number(markObj.practical),
      endSem: Number(markObj.endSem)
    };
    save();
    return student.marks[semKey][subjectCode];
  }

  function upsertAttendance(studentId, semester, subjectCode, attended, total) {
    const student = getStudentById(studentId);
    if (!student) return null;
    const semKey = String(semester);
    if (!student.attendance[semKey]) student.attendance[semKey] = {};
    student.attendance[semKey][subjectCode] = {
      attended: Number(attended),
      total: Number(total)
    };
    save();
    return student.attendance[semKey][subjectCode];
  }

  function resetDemoData() {
    state = createSeedData();
    save();
    return state;
  }

  ns.Store = {
    STORAGE_KEY,
    SESSION_KEY,
    SUBJECT_CATALOG,
    load,
    getState,
    getConfig,
    updateConfig,
    getStudents,
    getStudentById,
    addStudent,
    updateStudent,
    deleteStudent,
    getSubjectsForSemester,
    upsertMark,
    upsertAttendance,
    resetDemoData
  };
})(window.EduTrack);
