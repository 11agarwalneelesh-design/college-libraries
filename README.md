# Vikrant University Library Management Portal

A premium, full-stack library services portal built with **Node.js, Express, and SQL Database** to manage student courses, book inventories, borrowing requests, and exam-time clearance certificates. It features a professional slate/navy glassmorphic theme and automates Head of Department (HOD) approval workflows.

Live Repository: [https://github.com/11agarwalneelesh-design/college-libraries](https://github.com/11agarwalneelesh-design/college-libraries)

---

## Key Features

- 🔐 **Admin Access Controls**: Multi-admin system featuring secure Sign In / Sign Up panels and browser session preservation.
- 🎓 **Student Directory**: Add, update, and manage student profiles categorized by Course Type (**UG Course**, **PG Course**, **PhD Course**, and **Diploma**).
- 📚 **Book Inventory**: Keep track of book titles, authors, subject departments, serial numbers (ISBNs), and real-time stock quantities.
- 🔄 **Borrowing Tracker**: Logs transaction IDs, issue dates, custom durations (7, 14, 30, 90 days), and status logs (Borrowed, Returned, Overdue).
- 🚀 **HOD Routing**: Route book approval permissions and No Dues clearance to respective department HODs:
  - Computer Science $\rightarrow$ *Dr. Rajesh Sharma*
  - Data Science $\rightarrow$ *Dr. Anjali Mehta*
  - Artificial Intelligence $\rightarrow$ *Dr. Vikram Malhotra*
  - Mechanical Eng. $\rightarrow$ *Prof. S. K. Verma*
  - Physics $\rightarrow$ *Dr. Amit Patwardhan*
  - Information Technology $\rightarrow$ *Prof. Neha Gupta*
- 📄 **Exam Time No Dues Clearance**: Automates clearance checks. Checks outstanding books and allows admins to print verified **No Dues Library Slips** signed off by HODs.
- 🔍 **Dynamic Search Hub**: Dynamic search box to instantly search records by **Student Name** or **Book Serial Number** simultaneously.

---

## Technologies Used

- **Frontend**: HTML5, Vanilla CSS (Glassmorphism, Responsive Grid layouts), JavaScript (ES6 Fetch APIs).
- **Backend**: Node.js, Express (REST API endpoints).
- **Database**: 
  - **SQLite3** (`library.db`) for lightweight local development.
  - **PostgreSQL** for cloud production database servers (e.g., Render Postgres).


