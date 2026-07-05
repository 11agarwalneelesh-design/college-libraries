// Node.js Express server with SQLite / PostgreSQL database support

const express = require('express');
const cors = require('cors');
const path = require('path');
const { Client } = require('pg');
const sqlite3 = require('sqlite3');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Serve static frontend files from current directory
app.use(express.static(__dirname));

// Database connection Setup
let isPostgres = false;
let pgClient = null;
let sqliteClient = null;

const dbUrl = process.env.DATABASE_URL;

if (dbUrl) {
    console.log('Connecting to PostgreSQL database on Render...');
    isPostgres = true;
    pgClient = new Client({
        connectionString: dbUrl,
        ssl: {
            rejectUnauthorized: false
        }
    });
    pgClient.connect()
        .then(() => console.log('Successfully connected to PostgreSQL'))
        .catch(err => {
            console.error('PostgreSQL connection error, falling back to local SQLite:', err.message);
            isPostgres = false;
            connectSQLite();
        });
} else {
    connectSQLite();
}

function connectSQLite() {
    console.log('Connecting to local SQLite database...');
    sqliteClient = new sqlite3.Database(path.join(__dirname, 'library.db'), (err) => {
        if (err) {
            console.error('SQLite connection error:', err.message);
        } else {
            console.log('Successfully connected to SQLite: library.db');
        }
    });
}

// Database query wrapper that translates '?' to '$1, $2' for PostgreSQL
function dbQuery(sql, params = []) {
    if (isPostgres) {
        let index = 1;
        const pgSql = sql.replace(/\?/g, () => `$${index++}`);
        return pgClient.query(pgSql, params).then(res => res.rows);
    } else {
        return new Promise((resolve, reject) => {
            sqliteClient.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }
}

// Database tables creation & seeding
async function initializeDBSchema() {
    try {
        console.log('Initializing database schema...');
        
        // Admins Table
        await dbQuery(`
            CREATE TABLE IF NOT EXISTS admins (
                username VARCHAR(100) PRIMARY KEY,
                password VARCHAR(100) NOT NULL,
                name VARCHAR(100) NOT NULL
            )
        `);

        // Students Table
        await dbQuery(`
            CREATE TABLE IF NOT EXISTS students (
                id VARCHAR(100) PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                roll VARCHAR(100) NOT NULL,
                course VARCHAR(100) NOT NULL,
                class VARCHAR(100) NOT NULL,
                dept VARCHAR(100) NOT NULL,
                hod VARCHAR(100) NOT NULL,
                college VARCHAR(100) NOT NULL
            )
        `);

        // Books Table
        await dbQuery(`
            CREATE TABLE IF NOT EXISTS books (
                serial VARCHAR(100) PRIMARY KEY,
                title VARCHAR(200) NOT NULL,
                author VARCHAR(100) NOT NULL,
                dept VARCHAR(100) NOT NULL,
                qty INTEGER NOT NULL
            )
        `);

        // Borrowings Table
        await dbQuery(`
            CREATE TABLE IF NOT EXISTS borrowings (
                id VARCHAR(100) PRIMARY KEY,
                studentId VARCHAR(100) NOT NULL,
                bookSerial VARCHAR(100) NOT NULL,
                issueDate VARCHAR(100) NOT NULL,
                durationDays INTEGER NOT NULL,
                approval VARCHAR(100) NOT NULL,
                status VARCHAR(100) NOT NULL
            )
        `);

        // Clearances (No Dues) Table
        await dbQuery(`
            CREATE TABLE IF NOT EXISTS clearances (
                studentId VARCHAR(100) PRIMARY KEY,
                activeBooksCount INTEGER NOT NULL,
                hasOverdue INTEGER NOT NULL,
                hodStatus VARCHAR(100) NOT NULL,
                status VARCHAR(100) NOT NULL,
                remarks VARCHAR(250) NOT NULL
            )
        `);

        console.log('DB Schema verified.');
        await seedDefaultData();
    } catch (err) {
        console.error('Schema initialization error:', err.message);
    }
}

async function seedDefaultData() {
    try {
        // Seed Admin
        const admins = await dbQuery('SELECT * FROM admins');
        if (admins.length === 0) {
            await dbQuery('INSERT INTO admins (username, password, name) VALUES (?, ?, ?)', ['admin', 'adminpassword', 'Administrator']);
            console.log('Seeded default admin user.');
        }

        // Seed Students
        const students = await dbQuery('SELECT * FROM students');
        if (students.length === 0) {
            const seedStudents = [
                ['S101', 'Aarav Sharma', 'VU/2026/UG/042', 'UG', 'B.Tech 3rd Year', 'Computer Science', 'Dr. Rajesh Sharma', 'Vikrant University'],
                ['S102', 'Ishita Verma', 'VU/2026/PG/018', 'PG', 'M.Tech 1st Year', 'Data Science', 'Dr. Anjali Mehta', 'Vikrant University'],
                ['S103', 'Kabir Mehta', 'VU/2026/PHD/005', 'PhD', 'Research Scholar', 'Artificial Intelligence', 'Dr. Vikram Malhotra', 'Vikrant University'],
                ['S104', 'Riya Gupta', 'VU/2026/DIP/089', 'Diploma', 'Diploma 2nd Year', 'Mechanical Eng.', 'Prof. S. K. Verma', 'Vikrant University'],
                ['S105', 'Devansh Singh', 'VU/2026/UG/105', 'UG', 'B.Sc 2nd Year', 'Physics', 'Dr. Amit Patwardhan', 'Vikrant University']
            ];
            for (const s of seedStudents) {
                await dbQuery('INSERT INTO students (id, name, roll, course, class, dept, hod, college) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', s);
            }
            console.log('Seeded initial student profiles.');
        }

        // Seed Books
        const books = await dbQuery('SELECT * FROM books');
        if (books.length === 0) {
            const seedBooks = [
                ['BK-9021', 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 5],
                ['BK-4589', 'Deep Learning', 'Ian Goodfellow', 'Artificial Intelligence', 3],
                ['BK-1102', 'Quantum Mechanics Concepts', 'Nouredine Zettili', 'Physics', 2],
                ['BK-7845', 'Engineering Thermodynamics', 'P.K. Nag', 'Mechanical Eng.', 4],
                ['BK-3391', 'Data Structures and Algorithms in Java', 'Robert Lafore', 'Computer Science', 6]
            ];
            for (const b of seedBooks) {
                await dbQuery('INSERT INTO books (serial, title, author, dept, qty) VALUES (?, ?, ?, ?, ?)', b);
            }
            console.log('Seeded book catalog.');
        }

        // Seed Borrowings
        const borrowings = await dbQuery('SELECT * FROM borrowings');
        if (borrowings.length === 0) {
            const seedBorrowings = [
                ['TX-1001', 'S101', 'BK-9021', '2026-06-20', 14, 'Approved', 'Borrowed'],
                ['TX-1002', 'S102', 'BK-4589', '2026-07-01', 7, 'Pending', 'Borrowed'],
                ['TX-1003', 'S103', 'BK-1102', '2026-06-15', 30, 'Approved', 'Returned']
            ];
            for (const b of seedBorrowings) {
                await dbQuery('INSERT INTO borrowings (id, studentId, bookSerial, issueDate, durationDays, approval, status) VALUES (?, ?, ?, ?, ?, ?, ?)', b);
            }
            console.log('Seeded transaction logs.');
        }

        // Refresh clearances dynamically on initialization
        await refreshClearancesTable();
        console.log('Database seeding complete.');
    } catch (err) {
        console.error('Seeding database error:', err.message);
    }
}

async function refreshClearancesTable() {
    const studentsList = await dbQuery('SELECT * FROM students');
    const borrowingsList = await dbQuery('SELECT * FROM borrowings');
    
    for (const student of studentsList) {
        const studentId = student.id;
        const activeIssues = borrowingsList.filter(b => b.studentId === studentId && b.status === 'Borrowed');
        const count = activeIssues.length;
        const isBlocked = count > 0;
        
        // Calculate overdue status
        let hasOverdue = 0;
        for (const b of activeIssues) {
            const issue = new Date(b.issueDate);
            const due = new Date(issue);
            due.setDate(due.getDate() + parseInt(b.durationDays));
            if (new Date() > due) {
                hasOverdue = 1;
                break;
            }
        }

        const existing = await dbQuery('SELECT * FROM clearances WHERE studentId = ?', [studentId]);
        
        let hodStatus = 'Pending Clearance Request';
        let status = isBlocked ? 'Blocked' : 'Pending Request';
        let remarks = isBlocked ? 'Active borrowed items in possession' : 'No outstanding library dues';
        
        if (existing.length > 0) {
            // Preserve the HOD status if it is already in progress, approved, or rejected
            hodStatus = existing[0].hodStatus;
            
            if (isBlocked) {
                status = 'Blocked';
                remarks = `Outstanding books: ${count}`;
            } else {
                if (existing[0].status === 'Blocked') {
                    status = 'Pending Request';
                    remarks = 'No outstanding library dues';
                    if (hodStatus === 'Cleared by HOD') status = 'Cleared';
                } else {
                    status = existing[0].status;
                    remarks = existing[0].remarks;
                }
            }
        }

        if (existing.length > 0) {
            await dbQuery(`
                UPDATE clearances 
                SET activeBooksCount = ?, hasOverdue = ?, hodStatus = ?, status = ?, remarks = ?
                WHERE studentId = ?
            `, [count, hasOverdue, hodStatus, status, remarks, studentId]);
        } else {
            await dbQuery(`
                INSERT INTO clearances (studentId, activeBooksCount, hasOverdue, hodStatus, status, remarks)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [studentId, count, hasOverdue, hodStatus, status, remarks]);
        }
    }
}

// Trigger initial startup checks after 1 second to give PG time to connect if applicable
setTimeout(initializeDBSchema, 1000);

// API Endpoints: Auth
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password, name } = req.body;
        const exists = await dbQuery('SELECT * FROM admins WHERE username = ?', [username.toLowerCase()]);
        if (exists.length > 0) {
            return res.status(400).json({ error: 'Username already registered.' });
        }
        await dbQuery('INSERT INTO admins (username, password, name) VALUES (?, ?, ?)', [username.toLowerCase(), password, name]);
        res.status(201).json({ message: 'Admin account created successfully.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const result = await dbQuery('SELECT * FROM admins WHERE username = ? AND password = ?', [username.toLowerCase(), password]);
        if (result.length > 0) {
            res.json({ username: result[0].username, name: result[0].name });
        } else {
            res.status(401).json({ error: 'Invalid username or password.' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API Endpoints: Students
app.get('/api/students', async (req, res) => {
    try {
        const list = await dbQuery('SELECT * FROM students');
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/students', async (req, res) => {
    try {
        const { id, name, roll, course, class: className, dept, hod, college } = req.body;
        const exists = await dbQuery('SELECT * FROM students WHERE id = ?', [id]);
        if (exists.length > 0) {
            return res.status(400).json({ error: 'Student ID already exists.' });
        }
        await dbQuery(`
            INSERT INTO students (id, name, roll, course, class, dept, hod, college)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [id, name, roll, course, className, dept, hod, college]);
        
        // Create clearance baseline
        await refreshClearancesTable();
        
        res.status(201).json({ message: 'Student registered.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/students/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, roll, course, class: className, dept, hod } = req.body;
        await dbQuery(`
            UPDATE students
            SET name = ?, roll = ?, course = ?, class = ?, dept = ?, hod = ?
            WHERE id = ?
        `, [name, roll, course, className, dept, hod, id]);
        
        await refreshClearancesTable();
        res.json({ message: 'Student details updated.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/students/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await dbQuery('DELETE FROM students WHERE id = ?', [id]);
        await dbQuery('DELETE FROM clearances WHERE studentId = ?', [id]);
        res.json({ message: 'Student deleted successfully.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API Endpoints: Books
app.get('/api/books', async (req, res) => {
    try {
        const list = await dbQuery('SELECT * FROM books');
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/books', async (req, res) => {
    try {
        const { serial, title, author, dept, qty } = req.body;
        const exists = await dbQuery('SELECT * FROM books WHERE serial = ?', [serial]);
        if (exists.length > 0) {
            return res.status(400).json({ error: 'Book serial already exists.' });
        }
        await dbQuery('INSERT INTO books (serial, title, author, dept, qty) VALUES (?, ?, ?, ?, ?)', [serial, title, author, dept, qty]);
        res.status(201).json({ message: 'Book cataloged.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/books/:serial', async (req, res) => {
    try {
        const { serial } = req.params;
        const { title, author, dept, qty } = req.body;
        await dbQuery('UPDATE books SET title = ?, author = ?, dept = ?, qty = ? WHERE serial = ?', [title, author, dept, qty, serial]);
        res.json({ message: 'Book updated.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/books/:serial', async (req, res) => {
    try {
        const { serial } = req.params;
        await dbQuery('DELETE FROM books WHERE serial = ?', [serial]);
        res.json({ message: 'Book deleted.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API Endpoints: Borrowings
app.get('/api/borrowings', async (req, res) => {
    try {
        const list = await dbQuery('SELECT * FROM borrowings');
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/borrowings', async (req, res) => {
    try {
        const { id, studentId, bookSerial, issueDate, durationDays, approval, status } = req.body;
        await dbQuery(`
            INSERT INTO borrowings (id, studentId, bookSerial, issueDate, durationDays, approval, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [id, studentId, bookSerial, issueDate, durationDays, approval, status]);
        
        await refreshClearancesTable();
        res.status(201).json({ message: 'Book borrowing record created.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/borrowings/:id/return', async (req, res) => {
    try {
        const { id } = req.params;
        await dbQuery("UPDATE borrowings SET status = 'Returned' WHERE id = ?", [id]);
        await refreshClearancesTable();
        res.json({ message: 'Book returned.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/borrowings/:id/approve', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // Approved / Rejected
        await dbQuery('UPDATE borrowings SET approval = ? WHERE id = ?', [status, id]);
        res.json({ message: 'Approval status updated.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/borrowings/:id/forward', async (req, res) => {
    try {
        const { id } = req.params;
        await dbQuery("UPDATE borrowings SET approval = 'Forwarded to HOD' WHERE id = ?", [id]);
        res.json({ message: 'Request forwarded to HOD.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/borrowings/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await dbQuery('DELETE FROM borrowings WHERE id = ?', [id]);
        await refreshClearancesTable();
        res.json({ message: 'Borrowing transaction deleted.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API Endpoints: Clearances (Exam No Dues)
app.get('/api/clearances', async (req, res) => {
    try {
        await refreshClearancesTable();
        const list = await dbQuery('SELECT * FROM clearances');
        res.json(list);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/clearances/:studentId/forward', async (req, res) => {
    try {
        const { studentId } = req.params;
        const student = await dbQuery('SELECT * FROM students WHERE id = ?', [studentId]);
        if (student.length === 0) return res.status(404).json({ error: 'Student not found.' });
        
        const hod = getHODForDept(student[0].dept);
        await dbQuery(`
            UPDATE clearances
            SET hodStatus = 'Forwarded to HOD', status = 'In Progress', remarks = ?
            WHERE studentId = ?
        `, [`Awaiting clearance signature from ${hod}`, studentId]);
        
        res.json({ message: 'No dues request forwarded.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/clearances/:studentId/approve', async (req, res) => {
    try {
        const { studentId } = req.params;
        const { action } = req.body; // 'Cleared by HOD' or 'Rejected by HOD'
        
        const status = action === 'Cleared by HOD' ? 'Cleared' : 'Blocked';
        const remarks = action === 'Cleared by HOD' 
            ? 'No Dues approved. All books returned and cleared.' 
            : 'Clearance rejected by Department HOD.';
            
        await dbQuery(`
            UPDATE clearances
            SET hodStatus = ?, status = ?, remarks = ?
            WHERE studentId = ?
        `, [action, status, remarks, studentId]);
        
        res.json({ message: 'Clearance status updated.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/reset', async (req, res) => {
    try {
        await dbQuery('DROP TABLE IF EXISTS clearances');
        await dbQuery('DROP TABLE IF EXISTS borrowings');
        await dbQuery('DROP TABLE IF EXISTS books');
        await dbQuery('DROP TABLE IF EXISTS students');
        await dbQuery('DROP TABLE IF EXISTS admins');
        await initializeDBSchema();
        res.json({ message: 'Database reset and seeded.' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Express server running on port http://localhost:${PORT}`);
});
