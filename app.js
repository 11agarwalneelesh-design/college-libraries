// Executive Application State & Logic for Vikrant University Library Management Portal

// Department HOD Mappings
const DEPT_HOD_MAP = {
    'Computer Science': 'Dr. Rajesh Sharma',
    'Data Science': 'Dr. Anjali Mehta',
    'Artificial Intelligence': 'Dr. Vikram Malhotra',
    'Mechanical Eng.': 'Prof. S. K. Verma',
    'Physics': 'Dr. Amit Patwardhan',
    'Information Technology': 'Prof. Neha Gupta'
};

function getHODForDept(dept) {
    return DEPT_HOD_MAP[dept] || 'Dr. Devendra Vyas (Dean Academics)';
}

// Initial Mock Databases
const DEFAULT_STUDENTS = [
    { id: 'S101', name: 'Aarav Sharma', roll: 'VU/2026/UG/042', course: 'UG', class: 'B.Tech 3rd Year', dept: 'Computer Science', college: 'Vikrant University' },
    { id: 'S102', name: 'Ishita Verma', roll: 'VU/2026/PG/018', course: 'PG', class: 'M.Tech 1st Year', dept: 'Data Science', college: 'Vikrant University' },
    { id: 'S103', name: 'Kabir Mehta', roll: 'VU/2026/PHD/005', course: 'PhD', class: 'Research Scholar', dept: 'Artificial Intelligence', college: 'Vikrant University' },
    { id: 'S104', name: 'Riya Gupta', roll: 'VU/2026/DIP/089', course: 'Diploma', class: 'Diploma 2nd Year', dept: 'Mechanical Eng.', college: 'Vikrant University' },
    { id: 'S105', name: 'Devansh Singh', roll: 'VU/2026/UG/105', course: 'UG', class: 'B.Sc 2nd Year', dept: 'Physics', college: 'Vikrant University' }
];

const DEFAULT_BOOKS = [
    { serial: 'BK-9021', title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', dept: 'Computer Science', qty: 5 },
    { serial: 'BK-4589', title: 'Deep Learning', author: 'Ian Goodfellow', dept: 'Artificial Intelligence', qty: 3 },
    { serial: 'BK-1102', title: 'Quantum Mechanics Concepts', author: 'Nouredine Zettili', dept: 'Physics', qty: 2 },
    { serial: 'BK-7845', title: 'Engineering Thermodynamics', author: 'P.K. Nag', dept: 'Mechanical Eng.', qty: 4 },
    { serial: 'BK-3391', title: 'Data Structures and Algorithms in Java', author: 'Robert Lafore', dept: 'Computer Science', qty: 6 }
];

const DEFAULT_BORROWINGS = [
    {
        id: 'TX-1001',
        studentId: 'S101',
        bookSerial: 'BK-9021',
        issueDate: '2026-06-20',
        durationDays: 14,
        approval: 'Approved',
        status: 'Borrowed'
    },
    {
        id: 'TX-1002',
        studentId: 'S102',
        bookSerial: 'BK-4589',
        issueDate: '2026-07-01',
        durationDays: 7,
        approval: 'Pending',
        status: 'Borrowed'
    },
    {
        id: 'TX-1003',
        studentId: 'S103',
        bookSerial: 'BK-1102',
        issueDate: '2026-06-15',
        durationDays: 30,
        approval: 'Approved',
        status: 'Returned'
    }
];

const DEFAULT_ADMIN = {
    username: 'admin',
    password: 'adminpassword',
    name: 'Administrator'
};

// App State
let state = {
    admins: [],
    activeSession: null,
    students: [],
    books: [],
    borrowings: [],
    clearanceRequests: []
};

// Initialize State
function initAppState() {
    const localAdmins = localStorage.getItem('vu_admins');
    const localSession = localStorage.getItem('vu_active_session');
    const localStudents = localStorage.getItem('vu_students');
    const localBooks = localStorage.getItem('vu_books');
    const localBorrowings = localStorage.getItem('vu_borrowings');
    const localClearances = localStorage.getItem('vu_clearances');

    // Admins array initialization
    if (localAdmins) {
        state.admins = JSON.parse(localAdmins);
    } else {
        state.admins = [DEFAULT_ADMIN];
        localStorage.setItem('vu_admins', JSON.stringify(state.admins));
    }

    // Session initialization
    if (localSession) {
        state.activeSession = JSON.parse(localSession);
    } else {
        state.activeSession = null;
    }

    if (localStudents && localBooks && localBorrowings) {
        state.students = JSON.parse(localStudents);
        state.books = JSON.parse(localBooks);
        state.borrowings = JSON.parse(localBorrowings);
        state.clearanceRequests = localClearances ? JSON.parse(localClearances) : [];
    } else {
        state.students = [...DEFAULT_STUDENTS];
        state.books = [...DEFAULT_BOOKS];
        state.borrowings = [...DEFAULT_BORROWINGS];
        state.clearanceRequests = state.students.map(s => generateClearanceObject(s.id));
        saveStateToLocalStorage();
    }
    
    state.students.forEach(s => {
        if (!s.hod) {
            s.hod = getHODForDept(s.dept);
        }
    });

    checkAuthSession();
}

function saveStateToLocalStorage() {
    localStorage.setItem('vu_students', JSON.stringify(state.students));
    localStorage.setItem('vu_books', JSON.stringify(state.books));
    localStorage.setItem('vu_borrowings', JSON.stringify(state.borrowings));
    localStorage.setItem('vu_clearances', JSON.stringify(state.clearanceRequests));
    localStorage.setItem('vu_admins', JSON.stringify(state.admins));
}

// Generate clearance objects
function generateClearanceObject(studentId) {
    const student = state.students.find(s => s.id === studentId);
    if (!student) return null;
    
    const activeIssues = state.borrowings.filter(b => b.studentId === studentId && b.status === 'Borrowed');
    const isBlocked = activeIssues.length > 0;
    
    return {
        studentId: studentId,
        activeBooksCount: activeIssues.length,
        hasOverdue: activeIssues.some(b => {
            const due = new Date(b.issueDate);
            due.setDate(due.getDate() + parseInt(b.durationDays));
            return new Date() > due;
        }),
        hodStatus: 'Pending Clearance Request',
        status: isBlocked ? 'Blocked' : 'Pending Request',
        remarks: isBlocked ? 'Active borrowed items in possession' : 'No outstanding library dues'
    };
}

function updateAllClearanceStatuses() {
    state.students.forEach(student => {
        const existingIdx = state.clearanceRequests.findIndex(c => c.studentId === student.id);
        const refreshedClearance = generateClearanceObject(student.id);
        
        if (existingIdx !== -1) {
            const currentRequest = state.clearanceRequests[existingIdx];
            if (refreshedClearance.status === 'Blocked') {
                currentRequest.status = 'Blocked';
                currentRequest.activeBooksCount = refreshedClearance.activeBooksCount;
                currentRequest.hasOverdue = refreshedClearance.hasOverdue;
                currentRequest.remarks = 'Outstanding books: ' + refreshedClearance.activeBooksCount;
            } else {
                if (currentRequest.status === 'Blocked') {
                    currentRequest.status = 'Pending Request';
                    currentRequest.remarks = 'No outstanding library dues';
                    currentRequest.activeBooksCount = 0;
                    currentRequest.hasOverdue = false;
                }
            }
        } else {
            state.clearanceRequests.push(refreshedClearance);
        }
    });
    saveStateToLocalStorage();
}

// Dialog helpers
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    const form = document.querySelector(`#${modalId} form`);
    if (form) form.reset();
}

// Toast
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    
    toast.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Auth Logic
function checkAuthSession() {
    const authWrapper = document.getElementById('authContainer');
    const appWrapper = document.getElementById('appContainer');
    
    if (state.activeSession) {
        // Authenticated
        if (authWrapper) authWrapper.style.display = 'none';
        if (appWrapper) appWrapper.style.display = 'flex';
        
        // Update user profile fields in UI
        const nameNode = document.getElementById('activeAdminName');
        const avatarNode = document.getElementById('activeAdminAvatar');
        
        if (nameNode) nameNode.innerText = state.activeSession.name;
        if (avatarNode) avatarNode.innerText = state.activeSession.name.charAt(0).toUpperCase();
        
        updateDashboardStats();
        renderStudents();
        renderBooks();
        renderBorrowings();
    } else {
        // Unauthenticated
        if (authWrapper) authWrapper.style.display = 'flex';
        if (appWrapper) appWrapper.style.display = 'none';
        showSignInView();
    }
}

function showSignInView() {
    const signinForm = document.getElementById('signinFormWrapper');
    const signupForm = document.getElementById('signupFormWrapper');
    if (signinForm) signinForm.style.display = 'block';
    if (signupForm) signupForm.style.display = 'none';
}

function showSignUpView() {
    const signinForm = document.getElementById('signinFormWrapper');
    const signupForm = document.getElementById('signupFormWrapper');
    if (signinForm) signinForm.style.display = 'none';
    if (signupForm) signupForm.style.display = 'block';
}

function handleSignIn(event) {
    event.preventDefault();
    const userVal = document.getElementById('signinUser').value.trim().toLowerCase();
    const passVal = document.getElementById('signinPass').value.trim();
    
    const adminAccount = state.admins.find(a => a.username === userVal && a.password === passVal);
    
    if (adminAccount) {
        state.activeSession = {
            username: adminAccount.username,
            name: adminAccount.name
        };
        localStorage.setItem('vu_active_session', JSON.stringify(state.activeSession));
        showToast(`Logged in successfully as ${adminAccount.name}!`, 'success');
        checkAuthSession();
    } else {
        showToast('Invalid administrator username or password!', 'error');
    }
}

function handleSignUp(event) {
    event.preventDefault();
    const nameVal = document.getElementById('signupName').value.trim();
    const userVal = document.getElementById('signupUser').value.trim().toLowerCase();
    const passVal = document.getElementById('signupPass').value.trim();
    
    if (state.admins.some(a => a.username === userVal)) {
        showToast('Username already registered!', 'error');
        return;
    }
    
    const newAdmin = {
        username: userVal,
        password: passVal,
        name: nameVal
    };
    
    state.admins.push(newAdmin);
    saveStateToLocalStorage();
    showToast('Administrator registered successfully! You can sign in now.', 'success');
    showSignInView();
    // Clear registration fields
    document.getElementById('signupForm').reset();
}

function handleLogout() {
    state.activeSession = null;
    localStorage.removeItem('vu_active_session');
    showToast('Logged out successfully.', 'info');
    checkAuthSession();
}

// Update stats
function updateDashboardStats() {
    if (!state.activeSession) return;
    document.getElementById('statTotalStudents').innerText = state.students.length;
    document.getElementById('statTotalBooks').innerText = state.books.length;
    
    const activeBorrowings = state.borrowings.filter(b => b.status === 'Borrowed').length;
    document.getElementById('statActiveBorrowings').innerText = activeBorrowings;
    
    const pendingClearances = state.clearanceRequests.filter(c => c.hodStatus === 'Forwarded to HOD').length;
    const pendingIssues = state.borrowings.filter(b => b.approval === 'Pending' || b.approval === 'Forwarded to HOD').length;
    document.getElementById('statPendingApprovals').innerText = pendingClearances + pendingIssues;
}

// Render lists
function renderStudents(studentsToRender = state.students) {
    if (!state.activeSession) return;
    const tbody = document.getElementById('studentsTableBody');
    tbody.innerHTML = '';
    
    if (studentsToRender.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <i class="fas fa-user-slash"></i>
                        <h4>No Students Registered</h4>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    studentsToRender.forEach(student => {
        const hodName = getHODForDept(student.dept);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${student.id}</strong></td>
            <td>${student.name}</td>
            <td><code style="color:var(--color-primary-light);">${student.roll}</code></td>
            <td><span class="badge badge-${student.course.toLowerCase()}">${student.course}</span></td>
            <td>${student.class}</td>
            <td>
                <div>${student.dept}</div>
                <small style="color:var(--text-muted); font-size:0.75rem;">HOD: ${hodName}</small>
            </td>
            <td>
                <div class="actions-cell">
                    <button class="btn-table-action" onclick="editStudent('${student.id}')" title="Edit"><i class="fas fa-edit"></i></button>
                    <button class="btn-table-action delete" onclick="deleteStudent('${student.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    populateStudentSelects();
}

function renderBooks(booksToRender = state.books) {
    if (!state.activeSession) return;
    const tbody = document.getElementById('booksTableBody');
    tbody.innerHTML = '';
    
    if (booksToRender.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="empty-state">
                        <i class="fas fa-book-dead"></i>
                        <h4>No Books In Catalog</h4>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    booksToRender.forEach(book => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${book.serial}</strong></td>
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td>${book.dept}</td>
            <td>${book.qty} copies</td>
            <td>
                <div class="actions-cell">
                    <button class="btn-table-action" onclick="editBook('${book.serial}')" title="Edit"><i class="fas fa-edit"></i></button>
                    <button class="btn-table-action delete" onclick="deleteBook('${book.serial}')" title="Delete"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    populateBookSelects();
}

function renderBorrowings(borrowingsToRender = state.borrowings) {
    if (!state.activeSession) return;
    const tbody = document.getElementById('borrowingsTableBody');
    tbody.innerHTML = '';
    
    if (borrowingsToRender.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <i class="fas fa-exchange-alt"></i>
                        <h4>No Active Transactions</h4>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    borrowingsToRender.forEach(b => {
        const student = state.students.find(s => s.id === b.studentId) || { name: 'Unknown Student', dept: 'N/A' };
        const book = state.books.find(bk => bk.serial === b.bookSerial) || { title: 'Unknown Book', serial: b.bookSerial };
        const hodName = getHODForDept(student.dept);
        
        const issue = new Date(b.issueDate);
        const due = new Date(issue);
        due.setDate(issue.getDate() + parseInt(b.durationDays));
        const isOverdue = new Date() > due && b.status === 'Borrowed';
        
        let approvalBadge = `<span class="badge badge-${b.approval.toLowerCase().replace(/ /g, '-')}">${b.approval}</span>`;
        if (b.approval === 'Forwarded to HOD') {
            approvalBadge = `<span class="badge badge-forwarded" title="Forwarded to ${hodName}">Fwd: HOD</span>`;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${b.id}</strong></td>
            <td>
                <div>${student.name}</div>
                <small style="color:var(--text-muted); font-size:0.75rem;">ID: ${b.studentId} | Dept: ${student.dept}</small>
            </td>
            <td>
                <div>${book.title}</div>
                <small style="color:var(--text-muted); font-size:0.75rem;">Serial: ${b.bookSerial}</small>
            </td>
            <td>${b.issueDate}</td>
            <td>${b.durationDays} Days</td>
            <td>${approvalBadge}</td>
            <td>
                <span class="badge ${b.status === 'Returned' ? 'badge-returned' : 'badge-borrowed'}">
                    ${b.status} ${isOverdue ? '- OVERDUE' : ''}
                </span>
            </td>
            <td>
                <div class="actions-cell">
                    ${b.status === 'Borrowed' ? `
                        <button class="btn-table-action" onclick="returnBook('${b.id}')" title="Mark as Returned" style="color:var(--color-success);"><i class="fas fa-check-double"></i></button>
                    ` : ''}
                    
                    ${b.approval === 'Pending' ? `
                        <button class="btn-table-action forward" onclick="forwardIssueToHOD('${b.id}')" title="Forward to HOD" style="color:#c084fc;"><i class="fas fa-paper-plane"></i></button>
                        <button class="btn-table-action" onclick="approveIssue('${b.id}', 'Approved')" title="Approve Directly" style="color:var(--color-success);"><i class="fas fa-thumbs-up"></i></button>
                    ` : ''}

                    ${b.approval === 'Forwarded to HOD' ? `
                        <button class="btn-table-action" onclick="approveIssue('${b.id}', 'Approved')" title="HOD Approved" style="color:var(--color-success);"><i class="fas fa-user-check"></i></button>
                        <button class="btn-table-action" onclick="approveIssue('${b.id}', 'Rejected')" title="HOD Rejected" style="color:var(--color-danger);"><i class="fas fa-user-times"></i></button>
                    ` : ''}
                    
                    <button class="btn-table-action delete" onclick="deleteBorrowing('${b.id}')" title="Delete Log"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function renderClearanceList() {
    if (!state.activeSession) return;
    const tbody = document.getElementById('clearanceTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    updateAllClearanceStatuses();
    
    state.clearanceRequests.forEach(c => {
        const student = state.students.find(s => s.id === c.studentId);
        if (!student) return;
        
        const hodName = getHODForDept(student.dept);
        
        let statusBadge = `<span class="badge badge-${c.status.toLowerCase().replace(/ /g, '-')}">${c.status}</span>`;
        let hodBadge = `<span class="badge badge-${c.hodStatus.toLowerCase().replace(/ /g, '-')}">${c.hodStatus}</span>`;
        if (c.hodStatus === 'Forwarded to HOD') {
            hodBadge = `<span class="badge badge-forwarded" title="Forwarded to ${hodName}">Fwd to ${hodName}</span>`;
        }

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${c.studentId}</strong></td>
            <td>
                <div>${student.name}</div>
                <small style="color:var(--text-muted); font-size:0.75rem;">Roll: ${student.roll}</small>
            </td>
            <td>${student.dept}</td>
            <td>${c.activeBooksCount} books ${c.hasOverdue ? '<strong style="color:var(--color-danger);">(Overdue)</strong>' : ''}</td>
            <td>${hodBadge}</td>
            <td>${statusBadge}</td>
            <td>
                <div class="actions-cell">
                    ${c.status === 'Pending Request' && c.hodStatus !== 'Forwarded to HOD' && c.hodStatus !== 'Cleared by HOD' ? `
                        <button class="btn btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.75rem;" onclick="forwardClearanceToHOD('${c.studentId}')">
                            <i class="fas fa-paper-plane"></i> Fwd HOD
                        </button>
                    ` : ''}

                    ${c.hodStatus === 'Forwarded to HOD' ? `
                        <button class="btn btn-success" style="padding: 0.35rem 0.5rem; font-size: 0.75rem;" onclick="approveClearance('${c.studentId}', 'Cleared by HOD')">
                            <i class="fas fa-check"></i> Clear
                        </button>
                        <button class="btn btn-secondary" style="padding: 0.35rem 0.5rem; font-size: 0.75rem; color:var(--color-danger);" onclick="approveClearance('${c.studentId}', 'Rejected by HOD')">
                            <i class="fas fa-times"></i> Reject
                        </button>
                    ` : ''}

                    ${c.status === 'Cleared' || c.hodStatus === 'Cleared by HOD' ? `
                        <button class="btn btn-primary" style="padding: 0.35rem 0.75rem; font-size: 0.75rem;" onclick="printClearanceCertificate('${c.studentId}')">
                            <i class="fas fa-print"></i> Certificate
                        </button>
                    ` : ''}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Select helpers
function populateStudentSelects() {
    const selects = [document.getElementById('borrowStudent')];
    selects.forEach(select => {
        if (!select) return;
        select.innerHTML = '<option value="">-- Select Student --</option>';
        state.students.forEach(student => {
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = `${student.name} (${student.id}) - ${student.course}`;
            select.appendChild(option);
        });
    });
}

function populateBookSelects() {
    const selects = [document.getElementById('borrowBook')];
    selects.forEach(select => {
        if (!select) return;
        select.innerHTML = '<option value="">-- Select Book --</option>';
        state.books.forEach(book => {
            const option = document.createElement('option');
            option.value = book.serial;
            option.textContent = `${book.title} [${book.serial}]`;
            select.appendChild(option);
        });
    });
}

// Student forms
function handleStudentSubmit(event) {
    event.preventDefault();
    const idInput = document.getElementById('studentId').value.trim();
    const mode = document.getElementById('studentFormMode').value;
    const selectedDept = document.getElementById('studentDept').value;
    
    const studentData = {
        id: idInput || 'S' + (Math.floor(Math.random() * 900) + 100),
        name: document.getElementById('studentName').value.trim(),
        roll: document.getElementById('studentRoll').value.trim(),
        course: document.getElementById('studentCourse').value,
        class: document.getElementById('studentClass').value.trim(),
        dept: selectedDept,
        hod: getHODForDept(selectedDept),
        college: 'Vikrant University'
    };
    
    if (mode === 'add') {
        if (state.students.some(s => s.id === studentData.id)) {
            showToast('Student ID already exists!', 'error');
            return;
        }
        state.students.push(studentData);
        state.clearanceRequests.push(generateClearanceObject(studentData.id));
        showToast('Student registered successfully!', 'success');
    } else {
        const index = state.students.findIndex(s => s.id === studentData.id);
        if (index !== -1) {
            state.students[index] = studentData;
            showToast('Student updated successfully!', 'success');
        }
    }
    
    saveStateToLocalStorage();
    renderStudents();
    updateAllClearanceStatuses();
    updateDashboardStats();
    closeModal('studentModal');
}

function editStudent(id) {
    const student = state.students.find(s => s.id === id);
    if (!student) return;
    
    document.getElementById('studentModalTitle').innerText = 'Edit Student Profile';
    document.getElementById('studentFormMode').value = 'edit';
    
    document.getElementById('studentId').value = student.id;
    document.getElementById('studentId').setAttribute('readonly', 'true');
    document.getElementById('studentName').value = student.name;
    document.getElementById('studentRoll').value = student.roll;
    document.getElementById('studentCourse').value = student.course;
    document.getElementById('studentClass').value = student.class;
    document.getElementById('studentDept').value = student.dept;
    
    updateHODPreview();
    openModal('studentModal');
}

function deleteStudent(id) {
    if (confirm('Delete this student profile? Outstanding clearance slips will also be deleted.')) {
        state.students = state.students.filter(s => s.id !== id);
        state.clearanceRequests = state.clearanceRequests.filter(c => c.studentId !== id);
        saveStateToLocalStorage();
        renderStudents();
        renderClearanceList();
        updateDashboardStats();
        showToast('Student profile deleted.', 'info');
    }
}

function triggerAddStudent() {
    document.getElementById('studentModalTitle').innerText = 'Register New Student';
    document.getElementById('studentFormMode').value = 'add';
    document.getElementById('studentId').removeAttribute('readonly');
    document.getElementById('studentId').value = '';
    
    updateHODPreview();
    openModal('studentModal');
}

function updateHODPreview() {
    const dept = document.getElementById('studentDept').value;
    const hod = getHODForDept(dept);
    document.getElementById('studentHODPreview').value = hod;
}

// Book Forms
function handleBookSubmit(event) {
    event.preventDefault();
    const serialInput = document.getElementById('bookSerial').value.trim().toUpperCase();
    const mode = document.getElementById('bookFormMode').value;
    
    const bookData = {
        serial: serialInput,
        title: document.getElementById('bookTitle').value.trim(),
        author: document.getElementById('bookAuthor').value.trim(),
        dept: document.getElementById('bookDept').value,
        qty: parseInt(document.getElementById('bookQty').value) || 1
    };
    
    if (mode === 'add') {
        if (state.books.some(b => b.serial === bookData.serial)) {
            showToast('Book Serial Number already exists!', 'error');
            return;
        }
        state.books.push(bookData);
        showToast('Book added to inventory!', 'success');
    } else {
        const index = state.books.findIndex(b => b.serial === bookData.serial);
        if (index !== -1) {
            state.books[index] = bookData;
            showToast('Book details updated!', 'success');
        }
    }
    
    saveStateToLocalStorage();
    renderBooks();
    updateDashboardStats();
    closeModal('bookModal');
}

function editBook(serial) {
    const book = state.books.find(b => b.serial === serial);
    if (!book) return;
    
    document.getElementById('bookModalTitle').innerText = 'Edit Book Details';
    document.getElementById('bookFormMode').value = 'edit';
    
    document.getElementById('bookSerial').value = book.serial;
    document.getElementById('bookSerial').setAttribute('readonly', 'true');
    document.getElementById('bookTitle').value = book.title;
    document.getElementById('bookAuthor').value = book.author;
    document.getElementById('bookDept').value = book.dept;
    document.getElementById('bookQty').value = book.qty;
    
    openModal('bookModal');
}

function deleteBook(serial) {
    if (confirm('Delete this book from catalog?')) {
        state.books = state.books.filter(b => b.serial !== serial);
        saveStateToLocalStorage();
        renderBooks();
        updateDashboardStats();
        showToast('Book deleted.', 'info');
    }
}

// Issue / Returns
function handleBorrowSubmit(event) {
    event.preventDefault();
    const studentId = document.getElementById('borrowStudent').value;
    const bookSerial = document.getElementById('borrowBook').value;
    const duration = document.getElementById('borrowDuration').value;
    const approval = document.getElementById('borrowApproval').value;
    
    const newTx = {
        id: 'TX-' + (Math.floor(Math.random() * 9000) + 1000),
        studentId: studentId,
        bookSerial: bookSerial,
        issueDate: new Date().toISOString().split('T')[0],
        durationDays: parseInt(duration),
        approval: approval,
        status: 'Borrowed'
    };
    
    state.borrowings.push(newTx);
    saveStateToLocalStorage();
    
    updateAllClearanceStatuses();
    renderBorrowings();
    updateDashboardStats();
    closeModal('borrowModal');
    showToast('Book issued successfully!', 'success');
}

function returnBook(id) {
    const tx = state.borrowings.find(b => b.id === id);
    if (!tx) return;
    tx.status = 'Returned';
    
    saveStateToLocalStorage();
    updateAllClearanceStatuses();
    renderBorrowings();
    renderClearanceList();
    updateDashboardStats();
    showToast('Book marked as returned.', 'success');
}

function approveIssue(id, status) {
    const tx = state.borrowings.find(b => b.id === id);
    if (!tx) return;
    tx.approval = status;
    saveStateToLocalStorage();
    renderBorrowings();
    updateDashboardStats();
    showToast(`Issue ${status.toLowerCase()}!`, 'success');
}

function forwardIssueToHOD(id) {
    const tx = state.borrowings.find(b => b.id === id);
    if (!tx) return;
    
    const student = state.students.find(s => s.id === tx.studentId);
    const hodName = getHODForDept(student ? student.dept : '');
    
    tx.approval = 'Forwarded to HOD';
    saveStateToLocalStorage();
    renderBorrowings();
    updateDashboardStats();
    showToast(`Permission request forwarded to HOD: ${hodName}`, 'info');
}

function deleteBorrowing(id) {
    if (confirm('Delete this transaction log?')) {
        state.borrowings = state.borrowings.filter(b => b.id !== id);
        saveStateToLocalStorage();
        updateAllClearanceStatuses();
        renderBorrowings();
        renderClearanceList();
        updateDashboardStats();
        showToast('Transaction log deleted.', 'info');
    }
}

// Clearances
function forwardClearanceToHOD(studentId) {
    const clearance = state.clearanceRequests.find(c => c.studentId === studentId);
    if (!clearance) return;
    
    const student = state.students.find(s => s.id === studentId);
    if (!student) return;
    
    if (clearance.status === 'Blocked') {
        showToast('Cannot request clearance. Outstanding items must be returned first.', 'error');
        return;
    }
    
    clearance.hodStatus = 'Forwarded to HOD';
    clearance.status = 'In Progress';
    clearance.remarks = 'Awaiting clearance signature from ' + getHODForDept(student.dept);
    
    saveStateToLocalStorage();
    renderClearanceList();
    updateDashboardStats();
    showToast(`No Dues request forwarded to HOD: ${getHODForDept(student.dept)}`, 'info');
}

function approveClearance(studentId, hodAction) {
    const clearance = state.clearanceRequests.find(c => c.studentId === studentId);
    if (!clearance) return;
    
    clearance.hodStatus = hodAction;
    
    if (hodAction === 'Cleared by HOD') {
        clearance.status = 'Cleared';
        clearance.remarks = 'No Dues approved. All books returned and cleared.';
        showToast('Student cleared by Department HOD!', 'success');
    } else {
        clearance.status = 'Blocked';
        clearance.remarks = 'Clearance rejected by Department HOD.';
        showToast('Clearance request rejected by HOD.', 'error');
    }
    
    saveStateToLocalStorage();
    renderClearanceList();
    updateDashboardStats();
}

function printClearanceCertificate(studentId) {
    const student = state.students.find(s => s.id === studentId);
    const clearance = state.clearanceRequests.find(c => c.studentId === studentId);
    if (!student || !clearance) return;
    
    const hodName = getHODForDept(student.dept);
    
    const container = document.getElementById('certificateModalBody');
    container.innerHTML = `
        <div class="clearance-slip" id="printableSlip">
            <div class="clearance-slip-header">
                <h2>Vikrant University</h2>
                <p>Office of the Registrar & Library Services</p>
                <h3 style="font-size:0.85rem; margin-top:0.5rem; text-decoration:underline;">EXAM TIME NO DUES CLEARANCE</h3>
            </div>
            <div class="clearance-slip-body">
                <div class="clearance-slip-row">
                    <span>Clearance ID:</span>
                    <strong>VU-CLR-${studentId}-${Math.floor(Math.random()*900+100)}</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>Student Name:</span>
                    <strong>${student.name}</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>Enrollment Roll:</span>
                    <strong>${student.roll}</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>Course & Class:</span>
                    <strong>${student.course} - ${student.class}</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>Department:</span>
                    <strong>${student.dept}</strong>
                </div>
                <div class="clearance-slip-row" style="margin-top:0.75rem; border-top:1px dashed #cbd5e1; padding-top:0.5rem;">
                    <span>Library Status:</span>
                    <strong style="color:#059669;">CLEARED (0 Active Books)</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>Fine Outstanding:</span>
                    <strong>NIL</strong>
                </div>
                <div class="clearance-slip-row">
                    <span>HOD Approval:</span>
                    <strong>APPROVED (${hodName})</strong>
                </div>
            </div>
            <div class="clearance-slip-footer">
                <div>
                    <p>Date Generated:</p>
                    <strong>${new Date().toLocaleDateString()}</strong>
                </div>
                <div style="text-align:center;">
                    <div style="font-size:0.65rem; color:#64748b; margin-bottom:1.5rem;">(Digitally Verified)</div>
                    <div class="signature-line">Librarian / HOD Sign</div>
                </div>
            </div>
        </div>
        <div class="form-actions" style="margin-top:1.5rem;">
            <button class="btn btn-secondary" onclick="closeModal('certificateModal')">Close</button>
            <button class="btn btn-primary" onclick="window.print()"><i class="fas fa-print"></i> Print Document</button>
        </div>
    `;
    
    openModal('certificateModal');
}

// Search
function executeSearch() {
    if (!state.activeSession) return;
    const studentQuery = document.getElementById('searchStudentName').value.trim().toLowerCase();
    const serialQuery = document.getElementById('searchBookSerial').value.trim().toLowerCase();
    
    const resultsContainer = document.getElementById('searchResultsSection');
    const introMsg = document.getElementById('searchIntroMessage');
    
    if (!studentQuery && !serialQuery) {
        resultsContainer.style.display = 'none';
        introMsg.style.display = 'block';
        return;
    }
    
    introMsg.style.display = 'none';
    resultsContainer.style.display = 'block';
    
    // Filter Students
    let matchedStudents = [];
    if (studentQuery) {
        matchedStudents = state.students.filter(s => s.name.toLowerCase().includes(studentQuery));
    }
    
    // Filter Books
    let matchedBooks = [];
    if (serialQuery) {
        matchedBooks = state.books.filter(b => b.serial.toLowerCase().includes(serialQuery));
    }
    
    // Filter Borrowings
    let matchedBorrowings = state.borrowings.filter(b => {
        let matchesStudent = true;
        let matchesSerial = true;
        
        if (studentQuery) {
            const studentObj = state.students.find(s => s.id === b.studentId);
            matchesStudent = studentObj && studentObj.name.toLowerCase().includes(studentQuery);
        }
        
        if (serialQuery) {
            matchesSerial = b.bookSerial.toLowerCase().includes(serialQuery);
        }
        
        return matchesStudent && matchesSerial;
    });
    
    // Render matched students
    const studentsResultGrid = document.getElementById('searchStudentsResults');
    studentsResultGrid.innerHTML = '';
    if (matchedStudents.length === 0) {
        studentsResultGrid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; padding: 1.5rem;"><p>No student names match search.</p></div>';
    } else {
        matchedStudents.forEach(s => {
            const div = document.createElement('div');
            div.className = 'stat-card primary';
            div.style.flexDirection = 'column';
            div.style.alignItems = 'flex-start';
            div.style.gap = '0.4rem';
            div.innerHTML = `
                <h4 style="font-weight:600; font-size:1rem;">${s.name}</h4>
                <p style="color:var(--text-muted); font-size:0.75rem;">ID: ${s.id} | Roll: ${s.roll}</p>
                <div style="display:flex; justify-content:space-between; width:100%; font-size:0.75rem; margin-top:0.4rem;">
                    <span>Course: <strong>${s.course}</strong></span>
                    <span>HOD: <strong>${getHODForDept(s.dept)}</strong></span>
                </div>
            `;
            studentsResultGrid.appendChild(div);
        });
    }
    
    // Render matched books
    const booksResultGrid = document.getElementById('searchBooksResults');
    booksResultGrid.innerHTML = '';
    if (matchedBooks.length === 0) {
        booksResultGrid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; padding: 1.5rem;"><p>No book serial numbers match search.</p></div>';
    } else {
        matchedBooks.forEach(b => {
            const div = document.createElement('div');
            div.className = 'stat-card secondary';
            div.style.flexDirection = 'column';
            div.style.alignItems = 'flex-start';
            div.style.gap = '0.4rem';
            div.innerHTML = `
                <h4 style="font-weight:600; font-size:1rem;">${b.title}</h4>
                <p style="color:var(--text-muted); font-size:0.75rem;">Serial: <code style="color:var(--color-primary-light);">${b.serial}</code></p>
                <div style="display:flex; justify-content:space-between; width:100%; font-size:0.75rem; margin-top:0.4rem;">
                    <span>Author: ${b.author}</span>
                    <span>Dept: ${b.dept}</span>
                </div>
            `;
            booksResultGrid.appendChild(div);
        });
    }
    
    // Render matched transactions
    const borrowingsResultTbody = document.getElementById('searchTransactionsResults');
    borrowingsResultTbody.innerHTML = '';
    if (matchedBorrowings.length === 0) {
        borrowingsResultTbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:1.5rem; text-align:center; color:var(--text-muted);">No transaction records matched.</td></tr>`;
    } else {
        matchedBorrowings.forEach(b => {
            const student = state.students.find(s => s.id === b.studentId) || { name: 'Unknown Student' };
            const book = state.books.find(bk => bk.serial === b.bookSerial) || { title: 'Unknown Book' };
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${b.id}</strong></td>
                <td>${student.name} (${b.studentId})</td>
                <td>${book.title} (${b.bookSerial})</td>
                <td>${b.issueDate}</td>
                <td>${b.durationDays} Days</td>
                <td><span class="badge badge-${b.approval.toLowerCase().replace(/ /g, '-')}">${b.approval}</span></td>
                <td><span class="badge ${b.status === 'Returned' ? 'badge-returned' : 'badge-borrowed'}">${b.status}</span></td>
            `;
            borrowingsResultTbody.appendChild(tr);
        });
    }
}

function clearSearch() {
    document.getElementById('searchStudentName').value = '';
    document.getElementById('searchBookSerial').value = '';
    executeSearch();
}

// Navigation Tab Management
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const tabContents = document.querySelectorAll('.tab-content');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const tabId = item.getAttribute('data-tab');
            navItems.forEach(nav => nav.classList.remove('active'));
            tabContents.forEach(tab => tab.classList.remove('active'));
            
            item.classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            if (tabId === 'dashboard') {
                updateDashboardStats();
            } else if (tabId === 'students') {
                renderStudents();
            } else if (tabId === 'books') {
                renderBooks();
            } else if (tabId === 'borrowings') {
                renderBorrowings();
            } else if (tabId === 'clearance') {
                renderClearanceList();
            } else if (tabId === 'search') {
                executeSearch();
            }
        });
    });
}

// DOM entry point
document.addEventListener('DOMContentLoaded', () => {
    initAppState();
    setupNavigation();
    
    // Wire up auth forms
    const signinForm = document.getElementById('signinForm');
    const signupForm = document.getElementById('signupForm');
    
    if (signinForm) signinForm.addEventListener('submit', handleSignIn);
    if (signupForm) signupForm.addEventListener('submit', handleSignUp);
    
    // Wire up events
    document.getElementById('studentForm').addEventListener('submit', handleStudentSubmit);
    document.getElementById('bookForm').addEventListener('submit', handleBookSubmit);
    document.getElementById('borrowForm').addEventListener('submit', handleBorrowSubmit);
    
    document.getElementById('searchStudentName').addEventListener('input', executeSearch);
    document.getElementById('searchBookSerial').addEventListener('input', executeSearch);
    
    document.getElementById('studentDept').addEventListener('change', updateHODPreview);
});
