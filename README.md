# EduTrack — Student Performance Analytics System

EduTrack is a responsive, client-side academic performance management and analytics web application built for an **AKTU (Dr. A.P.J. Abdul Kalam Technical University) B.Tech Mini Project**. It provides dedicated **Student** and **Faculty / Admin** dashboards to track subject-wise marks, monitor attendance thresholds, identify weak subjects, surface rule-based academic insights, and generate print-ready PDF and CSV reports.

---

## Tech Stack

- **Core:** HTML5, CSS3 (custom design tokens via CSS variables), Vanilla JavaScript (ES6+)
- **Libraries (CDN):**
  - [Chart.js](https://www.chartjs.org/) (`v4.4.4`) for interactive charts
  - [Lucide Icons](https://lucide.dev/) (`v0.454.0`) for UI iconography
  - [Google Fonts](https://fonts.google.com/) (`Inter` and `JetBrains Mono`)
- **Persistence & Export:**
  - Browser `localStorage` for all application state, configurable rules, and simulated sessions
  - Browser Print API (`window.print()`) with `@media print` styling for A4 PDF reports
  - Client-side `Blob` CSV export

> **Note on Authentication:** Authentication is simulated client-side using `localStorage` because this project has no backend server. It is intended for academic demonstration purposes and is not production security.

---

## Project Structure

```text
EduTrack/
├── index.html                  # Application shell, login view, modals, and toasts
├── README.md                   # Project documentation
├── css/
│   ├── tokens.css              # Design tokens (colors, spacing, typography, radii)
│   ├── layout.css              # Login layout, sidebar, topbar, responsive grids
│   ├── components.css          # Cards, KPIs, tables, badges, progress bars, modals
│   └── print.css               # Print-friendly A4 report stylesheet
└── js/
    ├── data.js                 # LocalStorage store, AKTU subject catalog, seed data
    ├── analytics.js            # Marks/attendance calculations & rule-based insights
    ├── charts.js               # Chart.js lifecycle and dynamic chart renderers
    ├── ui.js                   # Modals, toasts, CSV export, student profile modal
    ├── auth.js                 # Simulated role-based login & session persistence
    ├── app.js                  # Router, sidebar navigation, and initialization
    └── views/
        ├── studentDashboard.js # Student dashboard, marks, attendance, and report views
        └── facultyDashboard.js # Faculty analytics, student CRUD, marks, attendance, settings
```

---

## Features

### 1. Simulated Role-Based Authentication
- Student and Faculty/Admin login tabs with form validation and `localStorage` session persistence.
- One-click demo credential auto-fill buttons on the login screen.

### 2. Student Dashboard
- **Performance Overview:** 5 KPI cards (Total Subjects, Overall Percentage, Average Attendance, Subjects Passed, Academic Status) and a semester selector.
- **Interactive Charts:** Subject-wise Marks Comparison, Semester Performance Trend, Attendance Distribution, and Marks Component Breakdown (Internal + Practical + End-Sem).
- **Rule-Based Academic Insights:** Deterministic JavaScript rules highlighting semester-over-semester percentage changes, weak subjects, failed subjects, low attendance warnings, and top-performing subjects.
- **Subject Marks & Attendance Monitor:** Searchable and sortable marks table, plus attendance progress bars using `(Classes Attended / Total Classes) × 100`.
- **Academic Report:** Official-format statement of marks & attendance with **Print / Save PDF** and **Export CSV**.

### 3. Faculty / Admin Dashboard
- **Class Analytics Overview:** Class-wide KPIs, branch-wise average performance chart, academic standing distribution doughnut chart, and an at-risk students watchlist.
- **Student Management:** Register, edit, and delete student records; search by name, roll number, or email; filter by branch and semester; sort columns; and inspect detailed Individual Student Profiles.
- **Marks Management:** Select student, semester, and subject to enter/update Internal, Practical, and End-Sem marks with live total/percentage/grade preview and range validation.
- **Attendance Management:** Record and update subject-wise classes attended and total classes conducted with validation and low-attendance indicators.
- **Configurable Rules & Reports:** Customize maximum marks (Internal, Practical, End-Sem), pass percentage, weak subject threshold, and minimum attendance threshold; reset demo data; print consolidated class reports; and export class CSVs.

---

## Getting Started

Because EduTrack uses classic `<script defer>` tags with zero build steps, you can run it in either of two ways:

1. **Direct File Open:** Double-click `index.html` to open it directly in your browser.
2. **Local HTTP Server:**
   ```bash
   python3 -m http.server 8080
   ```
   Then open [http://localhost:8080](http://localhost:8080) in your browser.

---

## Demo Credentials

| Role | Identifier | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Student** | `2201320100041` | `student123` | Aarav Sharma (Sem 5 CSE — Good Standing) |
| **Student** | `2201320100089` | `student123` | Priya Verma (Sem 5 CSE — Weak Subject & Low Attendance Alerts) |
| **Faculty / Admin** | `faculty@aktu.ac.in` | `faculty123` | Dr. Rajeshwar Verma (Full Faculty/Admin Portal) |
