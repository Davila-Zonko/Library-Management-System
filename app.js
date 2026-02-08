// ==================== Utilities ====================
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const app = $('#app');
const authArea = $('#authArea');
const loadingOverlay = $('#loadingOverlay');
const toast = $('#toast');
const toastMessage = $('#toastMessage');

const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

// ==================== Storage ====================
const DB = {
    get(key, defaultValue) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Error reading from storage:', e);
            return defaultValue;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.error('Error writing to storage:', e);
        }
    },
    clear() {
        localStorage.clear();
    }
};

// ==================== Toast Notifications ====================
function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

function showLoading() {
    loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
    loadingOverlay.classList.add('hidden');
}

// ==================== Data Seeding ====================
function seed() {
    if (!DB.get('seeded', false)) {
        // Create default categories
        const categories = [
            { id: uid(), name: 'Fiction' },
            { id: uid(), name: 'Non-Fiction' },
            { id: uid(), name: 'Science' },
            { id: uid(), name: 'Technology' },
            { id: uid(), name: 'History' },
            { id: uid(), name: 'Biography' }
        ];

        // Create sample books
        const books = [
            { id: uid(), title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', isbn: '978-0-7432-7356-5', category: categories[0].id, available: true, totalCopies: 3, availableCopies: 3 },
            { id: uid(), title: '1984', author: 'George Orwell', isbn: '978-0-452-28423-4', category: categories[0].id, available: true, totalCopies: 5, availableCopies: 4 },
            { id: uid(), title: 'To Kill a Mockingbird', author: 'Harper Lee', isbn: '978-0-06-112008-4', category: categories[0].id, available: true, totalCopies: 4, availableCopies: 4 },
            { id: uid(), title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '978-0-06-231609-7', category: categories[1].id, available: true, totalCopies: 3, availableCopies: 2 },
            { id: uid(), title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '978-0-553-38016-3', category: categories[2].id, available: true, totalCopies: 2, availableCopies: 2 },
            { id: uid(), title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0-13-235088-4', category: categories[3].id, available: true, totalCopies: 4, availableCopies: 3 }
        ];

        // Create admin user
        const users = [
            { 
                id: uid(), 
                name: 'Admin User', 
                email: 'admin@libralynk.com', 
                password: 'admin123', 
                role: 'Admin',
                joinDate: now(),
                activeLoans: 0,
                totalLoans: 0
            }
        ];

        DB.set('users', users);
        DB.set('books', books);
        DB.set('categories', categories);
        DB.set('transactions', []);
        DB.set('notifications', []);
        DB.set('settings', { 
            loanDays: 14, 
            finePerDay: 50,
            maxLoansPerMember: 5,
            libraryName: 'LibraLynk Library',
            libraryEmail: 'contact@libralynk.com'
        });
        DB.set('seeded', true);
    }
}

// ==================== Authentication ====================
let currentUser = DB.get('session', null);

function setSession(user) {
    currentUser = user;
    DB.set('session', user);
    renderAuth();
}

function logout() {
    setSession(null);
    route('landing');
    showToast('Logged out successfully', 'success');
}

function renderAuth() {
    if (currentUser) {
        authArea.innerHTML = `
            <div class="user-info">
                <div class="user-avatar">${currentUser.name.charAt(0).toUpperCase()}</div>
                <div>
                    <div style="font-weight: 600;">${currentUser.name}</div>
                    <div class="user-role">${currentUser.role}</div>
                </div>
            </div>
            <button class="btn-secondary" onclick="route('dashboard')">Dashboard</button>
            <button class="btn-danger" onclick="logout()">Logout</button>
        `;
    } else {
        authArea.innerHTML = `
            <button class="btn-primary" onclick="route('login')">Login</button>
            <button class="btn-outline" onclick="route('signup')">Sign Up</button>
        `;
    }
}

// ==================== Router ====================
function route(page) {
    const routes = {
        landing,
        login,
        signup,
        forgot,
        dashboard
    };
    
    if (routes[page]) {
        showLoading();
        setTimeout(() => {
            routes[page]();
            hideLoading();
            window.scrollTo(0, 0);
        }, 300);
    }
}

// ==================== Analytics & Statistics ====================
function getStatistics() {
    const books = DB.get('books', []);
    const users = DB.get('users', []);
    const transactions = DB.get('transactions', []);
    
    const totalBooks = books.reduce((sum, book) => sum + book.totalCopies, 0);
    const availableBooks = books.reduce((sum, book) => sum + book.availableCopies, 0);
    const issuedBooks = totalBooks - availableBooks;
    const totalMembers = users.filter(u => u.role === 'Member').length;
    const activeLoans = transactions.filter(t => t.type === 'issue' && t.status === 'active').length;
    const overdueLoans = transactions.filter(t => {
        if (t.type === 'issue' && t.status === 'active') {
            const dueDate = new Date(t.dueDate);
            return dueDate < new Date();
        }
        return false;
    }).length;
    
    return {
        totalBooks,
        availableBooks,
        issuedBooks,
        totalMembers,
        activeLoans,
        overdueLoans,
        totalTransactions: transactions.length
    };
}

function getMonthlyData() {
    const transactions = DB.get('transactions', []);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    
    const monthlyIssues = new Array(12).fill(0);
    const monthlyReturns = new Array(12).fill(0);
    
    transactions.forEach(t => {
        const date = new Date(t.date);
        if (date.getFullYear() === currentYear) {
            const month = date.getMonth();
            if (t.type === 'issue') {
                monthlyIssues[month]++;
            } else if (t.type === 'return') {
                monthlyReturns[month]++;
            }
        }
    });
    
    return {
        labels: months,
        issues: monthlyIssues,
        returns: monthlyReturns
    };
}

function getCategoryDistribution() {
    const books = DB.get('books', []);
    const categories = DB.get('categories', []);
    
    const distribution = {};
    categories.forEach(cat => {
        distribution[cat.name] = books.filter(b => b.category === cat.id).length;
    });
    
    return distribution;
}

// ==================== Chart Rendering ====================
let chartsInstances = {};

function destroyCharts() {
    Object.values(chartsInstances).forEach(chart => {
        if (chart) chart.destroy();
    });
    chartsInstances = {};
}

function renderTransactionChart() {
    const canvas = $('#transactionChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const data = getMonthlyData();
    
    if (chartsInstances.transaction) {
        chartsInstances.transaction.destroy();
    }
    
    chartsInstances.transaction = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: 'Books Issued',
                    data: data.issues,
                    borderColor: '#22c55e',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'Books Returned',
                    data: data.returns,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#cbd5e1'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8',
                        stepSize: 1
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                }
            }
        }
    });
}

function renderCategoryChart() {
    const canvas = $('#categoryChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const distribution = getCategoryDistribution();
    
    if (chartsInstances.category) {
        chartsInstances.category.destroy();
    }
    
    chartsInstances.category = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(distribution),
            datasets: [{
                data: Object.values(distribution),
                backgroundColor: [
                    '#22c55e',
                    '#3b82f6',
                    '#f59e0b',
                    '#ef4444',
                    '#8b5cf6',
                    '#06b6d4'
                ],
                borderWidth: 2,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        padding: 15
                    }
                }
            }
        }
    });
}

function renderAvailabilityChart() {
    const canvas = $('#availabilityChart');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const stats = getStatistics();
    
    if (chartsInstances.availability) {
        chartsInstances.availability.destroy();
    }
    
    chartsInstances.availability = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Available', 'Issued', 'Overdue'],
            datasets: [{
                label: 'Books',
                data: [stats.availableBooks, stats.issuedBooks - stats.overdueLoans, stats.overdueLoans],
                backgroundColor: ['#22c55e', '#3b82f6', '#ef4444'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#94a3b8',
                        stepSize: 1
                    },
                    grid: {
                        color: 'rgba(148, 163, 184, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#94a3b8'
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// ==================== Pages ====================
function landing() {
    app.innerHTML = `
        <div class="landing-hero">
            <h1>Welcome to LibraLynk</h1>
            <p>Your Modern Library Management Solution</p>
            <div class="flex-center gap-2">
                <button class="btn-primary" onclick="route('login')">Get Started</button>
                <button class="btn-outline" onclick="route('signup')">Create Account</button>
            </div>
        </div>
        
        <div class="landing-features">
            <div class="feature-card">
                <div class="feature-icon">📚</div>
                <h3>Book Management</h3>
                <p>Efficiently manage your entire book collection with advanced cataloging and search features.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">👥</div>
                <h3>Member Management</h3>
                <p>Keep track of all library members, their borrowing history, and account status.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">📊</div>
                <h3>Analytics & Reports</h3>
                <p>Get insights with comprehensive analytics and customizable reports.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">🔔</div>
                <h3>Notifications</h3>
                <p>Automated reminders for due dates, overdue books, and important updates.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">💳</div>
                <h3>Transaction Tracking</h3>
                <p>Monitor all book issues, returns, and fine payments in real-time.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">⚙️</div>
                <h3>Customizable Settings</h3>
                <p>Configure loan periods, fines, and other library policies to suit your needs.</p>
            </div>
        </div>
    `;
}

function login() {
    app.innerHTML = `
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-header">
                    <h2>Welcome Back</h2>
                    <p>Login to your LibraLynk account</p>
                </div>
                <form onsubmit="doLogin(event)">
                    <div class="form-group">
                        <label>Email Address</label>
                        <input type="email" id="lemail" placeholder="your@email.com" required>
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="lpass" placeholder="••••••••" required>
                    </div>
                    <button type="submit" class="btn-primary" style="width: 100%;">Login</button>
                </form>
                <div class="auth-footer">
                    <a href="#" onclick="route('forgot'); return false;">Forgot Password?</a>
                    <p style="margin-top: 1rem;">Don't have an account? <a href="#" onclick="route('signup'); return false;">Sign up</a></p>
                </div>
            </div>
        </div>
    `;
}

function signup() {
    app.innerHTML = `
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-header">
                    <h2>Create Account</h2>
                    <p>Join LibraLynk Library System</p>
                </div>
                <form onsubmit="doSignup(event)">
                    <div class="form-group">
                        <label>Full Name</label>
                        <input type="text" id="sname" placeholder="John Doe" required>
                    </div>
                    <div class="form-group">
                        <label>Email Address</label>
                        <input type="email" id="semail" placeholder="your@email.com" required>
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="spass" placeholder="••••••••" required minlength="6">
                    </div>
                    <div class="form-group">
                        <label>Account Type</label>
                        <select id="srole" required>
                            <option value="Member">Member</option>
                            <option value="Librarian">Librarian</option>
                            <option value="Admin">Administrator</option>
                        </select>
                    </div>
                    <button type="submit" class="btn-primary" style="width: 100%;">Create Account</button>
                </form>
                <div class="auth-footer">
                    Already have an account? <a href="#" onclick="route('login'); return false;">Login</a>
                </div>
            </div>
        </div>
    `;
}

function forgot() {
    app.innerHTML = `
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-header">
                    <h2>Reset Password</h2>
                    <p>Enter your email to receive a reset link</p>
                </div>
                <form onsubmit="sendReset(event)">
                    <div class="form-group">
                        <label>Email Address</label>
                        <input type="email" id="femail" placeholder="your@email.com" required>
                    </div>
                    <button type="submit" class="btn-primary" style="width: 100%;">Send Reset Link</button>
                </form>
                <div class="auth-footer">
                    Remember your password? <a href="#" onclick="route('login'); return false;">Login</a>
                </div>
            </div>
        </div>
    `;
}

// ==================== Dashboard ====================
function dashboard() {
    if (!currentUser) {
        route('login');
        return;
    }
    
    const stats = getStatistics();
    
    app.innerHTML = `
        <h1 style="margin-bottom: 2rem;">Dashboard</h1>
        
        <!-- Statistics Cards -->
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${stats.totalBooks}</div>
                        <div class="stat-label">Total Books</div>
                    </div>
                    <div class="stat-icon primary">📚</div>
                </div>
                <div class="stat-change positive">↑ ${stats.availableBooks} Available</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${stats.totalMembers}</div>
                        <div class="stat-label">Active Members</div>
                    </div>
                    <div class="stat-icon secondary">👥</div>
                </div>
                <div class="stat-change positive">↑ Growing</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${stats.activeLoans}</div>
                        <div class="stat-label">Active Loans</div>
                    </div>
                    <div class="stat-icon warning">📖</div>
                </div>
                <div class="stat-change ${stats.activeLoans > 0 ? 'positive' : ''}">${stats.issuedBooks} Issued</div>
            </div>
            
            <div class="stat-card">
                <div class="stat-header">
                    <div>
                        <div class="stat-value">${stats.overdueLoans}</div>
                        <div class="stat-label">Overdue Books</div>
                    </div>
                    <div class="stat-icon danger">⚠️</div>
                </div>
                <div class="stat-change ${stats.overdueLoans > 0 ? 'negative' : 'positive'}">
                    ${stats.overdueLoans > 0 ? '⚠ Requires attention' : '✓ All clear'}
                </div>
            </div>
        </div>
        
        <!-- Navigation Tabs -->
        <div class="nav-tabs">
            <button onclick="viewBooks()">📚 Books</button>
            <button onclick="viewMembers()">👥 Members</button>
            <button onclick="viewTransactions()">💳 Transactions</button>
            <button onclick="viewCategories()">🏷️ Categories</button>
            ${currentUser.role === 'Admin' ? '<button onclick="viewStaff()">👨‍💼 Staff</button>' : ''}
            <button onclick="viewReports()">📊 Reports</button>
            <button onclick="viewNotifications()">🔔 Notifications</button>
            <button onclick="viewSettings()">⚙️ Settings</button>
            <button onclick="viewProfile()">👤 Profile</button>
        </div>
        
        <div id="dashContent"></div>
    `;
    
    // Show books by default
    viewBooks();
}

// ==================== Dashboard Views ====================
function viewBooks() {
    destroyCharts();
    const books = DB.get('books', []);
    const categories = DB.get('categories', []);
    
    const categoryMap = {};
    categories.forEach(cat => {
        categoryMap[cat.id] = cat.name;
    });
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Book Collection</h2>
                    <p class="card-subtitle">Manage your library's book inventory</p>
                </div>
            </div>
            
            <form onsubmit="addBook(event)" class="grid grid-3 mb-3">
                <div class="form-group">
                    <label>Book Title</label>
                    <input type="text" id="btitle" placeholder="Enter book title" required>
                </div>
                <div class="form-group">
                    <label>Author</label>
                    <input type="text" id="bauthor" placeholder="Enter author name" required>
                </div>
                <div class="form-group">
                    <label>ISBN</label>
                    <input type="text" id="bisbn" placeholder="978-X-XXX-XXXXX-X" required>
                </div>
                <div class="form-group">
                    <label>Category</label>
                    <select id="bcategory" required>
                        ${categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Total Copies</label>
                    <input type="number" id="bcopies" min="1" value="1" required>
                </div>
                <div class="form-group" style="display: flex; align-items: flex-end;">
                    <button type="submit" class="btn-primary" style="width: 100%;">Add Book</button>
                </div>
            </form>
            
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Title</th>
                            <th>Author</th>
                            <th>ISBN</th>
                            <th>Category</th>
                            <th>Copies</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${books.map(book => `
                            <tr>
                                <td><strong>${book.title}</strong></td>
                                <td>${book.author}</td>
                                <td>${book.isbn}</td>
                                <td>${categoryMap[book.category] || 'Unknown'}</td>
                                <td>${book.availableCopies}/${book.totalCopies}</td>
                                <td>
                                    <span class="badge ${book.availableCopies > 0 ? 'ok' : 'warn'}">
                                        ${book.availableCopies > 0 ? 'Available' : 'All Issued'}
                                    </span>
                                </td>
                                <td class="table-actions">
                                    ${book.availableCopies > 0 ? 
                                        `<button class="btn-small btn-secondary" onclick="issueBook('${book.id}')">Issue</button>` : 
                                        ''}
                                    <button class="btn-small btn-danger" onclick="deleteBook('${book.id}')">Delete</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function viewMembers() {
    destroyCharts();
    const users = DB.get('users', []).filter(u => u.role === 'Member');
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Library Members</h2>
                    <p class="card-subtitle">View and manage member accounts</p>
                </div>
            </div>
            
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Join Date</th>
                            <th>Active Loans</th>
                            <th>Total Loans</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.length > 0 ? users.map(user => `
                            <tr>
                                <td><strong>${user.name}</strong></td>
                                <td>${user.email}</td>
                                <td>${formatDate(user.joinDate)}</td>
                                <td>${user.activeLoans || 0}</td>
                                <td>${user.totalLoans || 0}</td>
                                <td class="table-actions">
                                    <button class="btn-small btn-secondary" onclick="viewMemberDetails('${user.id}')">View</button>
                                </td>
                            </tr>
                        `).join('') : '<tr><td colspan="6" class="text-center text-muted">No members found</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function viewTransactions() {
    destroyCharts();
    const transactions = DB.get('transactions', []);
    const books = DB.get('books', []);
    const users = DB.get('users', []);
    
    const bookMap = {};
    books.forEach(b => bookMap[b.id] = b);
    
    const userMap = {};
    users.forEach(u => userMap[u.id] = u);
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Transaction History</h2>
                    <p class="card-subtitle">Track all book issues and returns</p>
                </div>
            </div>
            
            <div class="table-container">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Book</th>
                            <th>Member</th>
                            <th>Type</th>
                            <th>Date</th>
                            <th>Due Date</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${transactions.length > 0 ? transactions.slice().reverse().map(trans => {
                            const book = bookMap[trans.bookId];
                            const user = userMap[trans.userId];
                            const isOverdue = trans.status === 'active' && new Date(trans.dueDate) < new Date();
                            
                            return `
                                <tr>
                                    <td><strong>${book ? book.title : 'Unknown'}</strong></td>
                                    <td>${user ? user.name : 'Unknown'}</td>
                                    <td>
                                        <span class="badge ${trans.type === 'issue' ? 'info' : 'success'}">
                                            ${trans.type === 'issue' ? '📤 Issue' : '📥 Return'}
                                        </span>
                                    </td>
                                    <td>${formatDate(trans.date)}</td>
                                    <td>${trans.dueDate ? formatDate(trans.dueDate) : '-'}</td>
                                    <td>
                                        <span class="badge ${isOverdue ? 'danger' : trans.status === 'active' ? 'warning' : 'ok'}">
                                            ${isOverdue ? 'Overdue' : trans.status}
                                        </span>
                                    </td>
                                </tr>
                            `;
                        }).join('') : '<tr><td colspan="6" class="text-center text-muted">No transactions found</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function viewCategories() {
    destroyCharts();
    const categories = DB.get('categories', []);
    const books = DB.get('books', []);
    
    const bookCount = {};
    books.forEach(book => {
        bookCount[book.category] = (bookCount[book.category] || 0) + 1;
    });
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Book Categories</h2>
                    <p class="card-subtitle">Organize books by categories</p>
                </div>
            </div>
            
            <form onsubmit="addCategory(event)" class="flex gap-2 mb-3">
                <div class="form-group" style="flex: 1; margin: 0;">
                    <input type="text" id="catname" placeholder="Enter category name" required>
                </div>
                <button type="submit" class="btn-primary">Add Category</button>
            </form>
            
            <div class="grid grid-3">
                ${categories.map(cat => `
                    <div class="card" style="margin: 0;">
                        <div class="flex-between">
                            <div>
                                <h3 style="margin-bottom: 0.5rem;">${cat.name}</h3>
                                <p class="text-muted text-small">${bookCount[cat.id] || 0} books</p>
                            </div>
                            <button class="btn-small btn-danger" onclick="deleteCategory('${cat.id}')">Delete</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function viewStaff() {
    destroyCharts();
    const users = DB.get('users', []).filter(u => u.role !== 'Member');
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Staff Members</h2>
                    <p class="card-subtitle">Library administrators and librarians</p>
                </div>
            </div>
            
            <div class="grid grid-2">
                ${users.map(user => `
                    <div class="card" style="margin: 0;">
                        <div class="flex gap-2">
                            <div class="user-avatar" style="width: 48px; height: 48px; font-size: 1.25rem;">
                                ${user.name.charAt(0).toUpperCase()}
                            </div>
                            <div style="flex: 1;">
                                <h3 style="margin-bottom: 0.25rem;">${user.name}</h3>
                                <p class="text-muted text-small">${user.email}</p>
                                <span class="badge ${user.role === 'Admin' ? 'danger' : 'info'}" style="margin-top: 0.5rem;">
                                    ${user.role}
                                </span>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function viewReports() {
    destroyCharts();
    const stats = getStatistics();
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Library Analytics</h2>
                <p class="card-subtitle">Comprehensive insights and reports</p>
            </div>
            
            <div class="chart-grid">
                <div class="card" style="margin: 0;">
                    <h3 style="margin-bottom: 1rem;">Monthly Transactions</h3>
                    <div class="chart-container">
                        <canvas id="transactionChart"></canvas>
                    </div>
                </div>
                
                <div class="card" style="margin: 0;">
                    <h3 style="margin-bottom: 1rem;">Book Availability</h3>
                    <div class="chart-container">
                        <canvas id="availabilityChart"></canvas>
                    </div>
                </div>
            </div>
            
            <div class="card">
                <h3 style="margin-bottom: 1rem;">Category Distribution</h3>
                <div class="chart-container">
                    <canvas id="categoryChart"></canvas>
                </div>
            </div>
        </div>
    `;
    
    // Render charts after DOM is ready
    setTimeout(() => {
        renderTransactionChart();
        renderCategoryChart();
        renderAvailabilityChart();
    }, 100);
}

function viewNotifications() {
    destroyCharts();
    const notifications = DB.get('notifications', []);
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <div>
                    <h2 class="card-title">Notifications</h2>
                    <p class="card-subtitle">Important updates and alerts</p>
                </div>
                ${notifications.length > 0 ? '<button class="btn-secondary btn-small" onclick="clearNotifications()">Clear All</button>' : ''}
            </div>
            
            ${notifications.length > 0 ? notifications.map(notif => `
                <div class="card" style="margin-bottom: 1rem; background: var(--bg-tertiary);">
                    <div class="flex-between">
                        <div>
                            <strong>${notif.title}</strong>
                            <p class="text-muted text-small" style="margin-top: 0.25rem;">${notif.message}</p>
                            <span class="text-small text-muted">${formatDate(notif.date)}</span>
                        </div>
                        <span class="badge ${notif.type}">${notif.type}</span>
                    </div>
                </div>
            `).join('') : '<p class="text-muted text-center">No notifications</p>'}
        </div>
    `;
}

function viewSettings() {
    destroyCharts();
    const settings = DB.get('settings', {});
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Library Settings</h2>
                <p class="card-subtitle">Configure system preferences</p>
            </div>
            
            <form onsubmit="updateSettings(event)">
                <div class="grid grid-2">
                    <div class="form-group">
                        <label>Library Name</label>
                        <input type="text" id="libraryName" value="${settings.libraryName || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Library Email</label>
                        <input type="email" id="libraryEmail" value="${settings.libraryEmail || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Loan Period (Days)</label>
                        <input type="number" id="loanDays" value="${settings.loanDays || 14}" min="1" required>
                    </div>
                    <div class="form-group">
                        <label>Fine Per Day ($)</label>
                        <input type="number" id="finePerDay" value="${settings.finePerDay || 50}" min="0" step="0.01" required>
                    </div>
                    <div class="form-group">
                        <label>Max Loans Per Member</label>
                        <input type="number" id="maxLoans" value="${settings.maxLoansPerMember || 5}" min="1" required>
                    </div>
                </div>
                
                <button type="submit" class="btn-primary">Save Settings</button>
            </form>
        </div>
    `;
}

function viewProfile() {
    destroyCharts();
    
    $('#dashContent').innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">My Profile</h2>
                <p class="card-subtitle">Manage your account information</p>
            </div>
            
            <div class="flex gap-3" style="align-items: flex-start;">
                <div class="user-avatar" style="width: 80px; height: 80px; font-size: 2rem;">
                    ${currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div style="flex: 1;">
                    <h2 style="margin-bottom: 0.5rem;">${currentUser.name}</h2>
                    <p class="text-muted">${currentUser.email}</p>
                    <span class="badge ${currentUser.role === 'Admin' ? 'danger' : currentUser.role === 'Librarian' ? 'warning' : 'info'}" style="margin-top: 0.5rem;">
                        ${currentUser.role}
                    </span>
                    
                    <div style="margin-top: 2rem;">
                        <h3 style="margin-bottom: 1rem;">Account Details</h3>
                        <div class="grid grid-2">
                            <div>
                                <p class="text-small text-muted">Member Since</p>
                                <p><strong>${formatDate(currentUser.joinDate || now())}</strong></p>
                            </div>
                            ${currentUser.role === 'Member' ? `
                                <div>
                                    <p class="text-small text-muted">Active Loans</p>
                                    <p><strong>${currentUser.activeLoans || 0}</strong></p>
                                </div>
                                <div>
                                    <p class="text-small text-muted">Total Loans</p>
                                    <p><strong>${currentUser.totalLoans || 0}</strong></p>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== Actions ====================
function doSignup(e) {
    e.preventDefault();
    const name = $('#sname').value.trim();
    const email = $('#semail').value.trim().toLowerCase();
    const password = $('#spass').value;
    const role = $('#srole').value;
    
    const users = DB.get('users', []);
    
    if (users.find(u => u.email === email)) {
        showToast('Email already exists', 'error');
        return;
    }
    
    const newUser = {
        id: uid(),
        name,
        email,
        password,
        role,
        joinDate: now(),
        activeLoans: 0,
        totalLoans: 0
    };
    
    users.push(newUser);
    DB.set('users', users);
    
    showToast('Account created successfully!', 'success');
    route('login');
}

function doLogin(e) {
    e.preventDefault();
    const email = $('#lemail').value.trim().toLowerCase();
    const password = $('#lpass').value;
    
    const users = DB.get('users', []);
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        setSession(user);
        route('dashboard');
        showToast(`Welcome back, ${user.name}!`, 'success');
    } else {
        showToast('Invalid email or password', 'error');
    }
}

function sendReset(e) {
    e.preventDefault();
    const email = $('#femail').value;
    showToast(`Password reset link sent to ${email}`, 'success');
    setTimeout(() => route('login'), 2000);
}

function addBook(e) {
    e.preventDefault();
    const title = $('#btitle').value.trim();
    const author = $('#bauthor').value.trim();
    const isbn = $('#bisbn').value.trim();
    const category = $('#bcategory').value;
    const totalCopies = parseInt($('#bcopies').value);
    
    const books = DB.get('books', []);
    const newBook = {
        id: uid(),
        title,
        author,
        isbn,
        category,
        totalCopies,
        availableCopies: totalCopies,
        available: true
    };
    
    books.push(newBook);
    DB.set('books', books);
    
    showToast('Book added successfully!', 'success');
    viewBooks();
}

function deleteBook(bookId) {
    if (confirm('Are you sure you want to delete this book?')) {
        const books = DB.get('books', []);
        DB.set('books', books.filter(b => b.id !== bookId));
        showToast('Book deleted', 'success');
        viewBooks();
    }
}

function issueBook(bookId) {
    const memberEmail = prompt('Enter member email:');
    if (!memberEmail) return;
    
    const users = DB.get('users', []);
    const member = users.find(u => u.email.toLowerCase() === memberEmail.toLowerCase() && u.role === 'Member');
    
    if (!member) {
        showToast('Member not found', 'error');
        return;
    }
    
    const books = DB.get('books', []);
    const book = books.find(b => b.id === bookId);
    
    if (!book || book.availableCopies < 1) {
        showToast('Book not available', 'error');
        return;
    }
    
    const settings = DB.get('settings', {});
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (settings.loanDays || 14));
    
    // Update book
    book.availableCopies--;
    DB.set('books', books);
    
    // Create transaction
    const transactions = DB.get('transactions', []);
    transactions.push({
        id: uid(),
        bookId: book.id,
        userId: member.id,
        type: 'issue',
        date: now(),
        dueDate: dueDate.toISOString(),
        status: 'active'
    });
    DB.set('transactions', transactions);
    
    // Update member
    member.activeLoans = (member.activeLoans || 0) + 1;
    member.totalLoans = (member.totalLoans || 0) + 1;
    DB.set('users', users);
    
    showToast(`Book issued to ${member.name}`, 'success');
    viewBooks();
}

function addCategory(e) {
    e.preventDefault();
    const name = $('#catname').value.trim();
    
    const categories = DB.get('categories', []);
    
    if (categories.find(c => c.name.toLowerCase() === name.toLowerCase())) {
        showToast('Category already exists', 'error');
        return;
    }
    
    categories.push({ id: uid(), name });
    DB.set('categories', categories);
    
    showToast('Category added!', 'success');
    viewCategories();
}

function deleteCategory(catId) {
    if (confirm('Are you sure? Books in this category will need to be reassigned.')) {
        const categories = DB.get('categories', []);
        DB.set('categories', categories.filter(c => c.id !== catId));
        showToast('Category deleted', 'success');
        viewCategories();
    }
}

function updateSettings(e) {
    e.preventDefault();
    const settings = {
        libraryName: $('#libraryName').value,
        libraryEmail: $('#libraryEmail').value,
        loanDays: parseInt($('#loanDays').value),
        finePerDay: parseFloat($('#finePerDay').value),
        maxLoansPerMember: parseInt($('#maxLoans').value)
    };
    
    DB.set('settings', settings);
    showToast('Settings updated successfully!', 'success');
}

function clearNotifications() {
    DB.set('notifications', []);
    showToast('Notifications cleared', 'success');
    viewNotifications();
}

function viewMemberDetails(userId) {
    const users = DB.get('users', []);
    const user = users.find(u => u.id === userId);
    
    if (user) {
        showToast(`Viewing details for ${user.name}`, 'info');
    }
}

// ==================== Initialization ====================
seed();
renderAuth();
route(currentUser ? 'dashboard' : 'landing');
