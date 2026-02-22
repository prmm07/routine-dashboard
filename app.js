// Universal Routine Default Data
const defaultRoutine = [
    { id: 1, time: "9:30 - 10:30 AM", title: "Wake up & Morning routine", completed: false },
    { id: 2, time: "10:30 - 11:00 AM", title: "Breakfast", completed: false },
    { id: 3, time: "11:00 - 12:00 PM", title: "Exercise", completed: false },
    { id: 4, time: "12:00 - 2:00 PM", title: "Work / Personal tasks", completed: false },
    { id: 5, time: "2:00 - 2:30 PM", title: "Lunch", completed: false },
    { id: 6, time: "2:30 - 4:00 PM", title: "Quality time / Rest", completed: false },
    { id: 7, time: "4:00 - 7:00 PM", title: "Tuition (Teaching)", completed: false },
    { id: 8, time: "7:00 - 8:00 PM", title: "Free time", completed: false },
    { id: 9, time: "8:00 - 8:30 PM", title: "Dinner", completed: false },
    { id: 10, time: "8:30 - 11:00 PM", title: "Walk + Web series", completed: false },
    { id: 11, time: "11:00 - 12:00 AM", title: "Social time", completed: false },
    { id: 12, time: "12:00 AM", title: "Sleep", completed: false }
];

// STATE MANAGEMENT
let theme = localStorage.getItem('theme') || 'dark';
let routineData = JSON.parse(localStorage.getItem('routineData')) || defaultRoutine;
let dailyLogs = JSON.parse(localStorage.getItem('dailyLogs')) || []; // History of past days
let currentStreak = parseInt(localStorage.getItem('currentStreak')) || 0;

let financialData = JSON.parse(localStorage.getItem('financialData')) || {
    transactions: [],
    balance: 0,
    income: 0,
    expense: 0
};

// Check Time & Perform History Archival
function checkDayRollOver() {
    const lastDate = localStorage.getItem('lastDate');
    const today = new Date().toDateString();

    if (lastDate && lastDate !== today) {
        // Archive yesterday's data
        let completed = routineData.filter(i => i.completed).length;
        let total = routineData.length;

        dailyLogs.push({
            date: lastDate,
            completed: completed,
            total: total
        });
        localStorage.setItem('dailyLogs', JSON.stringify(dailyLogs));

        // Gamification: Evaluate previous day's streak
        if (total > 0 && completed === total) {
            currentStreak += 1;
        } else {
            currentStreak = 0; // Streak broken
        }
        localStorage.setItem('currentStreak', currentStreak);

        // Reset current routine's checkboxes
        routineData = routineData.map(item => ({ ...item, completed: false }));
        localStorage.setItem('routineData', JSON.stringify(routineData));
    }

    // Always stamp today
    localStorage.setItem('lastDate', today);
}

// Chart instance
let financeChartInstance = null;

let currentDate = new Date(); // Master calendar tracker

// DOM Bootup
document.addEventListener('DOMContentLoaded', () => {
    checkDayRollOver();
    applyTheme();
    initUI();
    setupTabRouter();
    setupSubTabRouter();
    setupThemeToggle();
    setupModals();
    setupHistoryCalendarListeners();
});

// ROUTING / TABS
function setupTabRouter() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const views = document.querySelectorAll('.dashboard-view');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove actives
            tabBtns.forEach(b => b.classList.remove('active'));
            views.forEach(v => v.classList.remove('active'));

            // Add active to clicked
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');

            // Optional: Re-render charts/calendars if navigating to history
            if (targetId === 'history-view') {
                updateChart();
                renderCalendars();
            }
        });
    });
}

// SUB-ROUTING (History View)
function setupSubTabRouter() {
    const tabBtns = document.querySelectorAll('.sub-tab-btn');
    const views = document.querySelectorAll('.sub-view');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            views.forEach(v => v.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });
}

// THEME ENGINE
function applyTheme() {
    const iconEl = document.querySelector('#theme-toggle i');
    if (theme === 'light') {
        document.body.classList.add('light-theme');
        iconEl.classList.replace('ph-sun', 'ph-moon');
    } else {
        document.body.classList.remove('light-theme');
        iconEl.classList.replace('ph-moon', 'ph-sun');
    }
}

function setupThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    toggleBtn.addEventListener('click', () => {
        theme = theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', theme);
        applyTheme();
        updateChart(); // Re-render chart colors based on theme
    });
}

// INIT ALL VIEWS
function initUI() {
    renderRoutine();
    renderFinancials();
    renderCalendars();
    initChart();
}

// --- 1. ROUTINE MODULE ---
function renderRoutine() {
    const listEl = document.getElementById('routine-list');
    const progText = document.getElementById('completed-count');
    const totText = document.getElementById('total-count');
    const progBar = document.getElementById('routine-progress');

    listEl.innerHTML = '';
    let completedCount = 0;

    routineData.forEach((item) => {
        if (item.completed) completedCount++;

        const div = document.createElement('div');
        div.className = `routine-item ${item.completed ? 'completed' : ''}`;
        div.innerHTML = `
            <div class="checkbox-container ${item.completed ? 'checked' : ''}" data-id="${item.id}">
                <i class="ph ph-check"></i>
            </div>
            <div class="item-content">
                <p class="item-time">${item.time}</p>
                <h3 class="item-title">${item.title}</h3>
            </div>
        `;

        div.querySelector('.checkbox-container').addEventListener('click', () => {
            item.completed = !item.completed;
            localStorage.setItem('routineData', JSON.stringify(routineData));

            // Re-calc to see if we hit perfect day
            const newCompleted = routineData.filter(i => i.completed).length;
            checkPerfectDay(newCompleted, routineData.length);

            renderRoutine();
        });

        listEl.appendChild(div);
    });

    totText.textContent = routineData.length;
    progText.textContent = completedCount;

    const progressRatio = routineData.length === 0 ? 0 : (completedCount / routineData.length);
    progBar.style.width = `${progressRatio * 100}%`;

    // Gamification Visuals
    const badge = document.getElementById('streak-badge');
    const badgeCount = document.getElementById('streak-count');

    // Total visual streak is (archived perfect days) + (today if perfect)
    let displayStreak = currentStreak;
    if (progressRatio === 1) displayStreak += 1;

    if (displayStreak > 0) {
        badge.style.display = 'inline-block';
        badgeCount.textContent = displayStreak;
    } else {
        badge.style.display = 'none';
    }
}

// Global flag to prevent spamming confetti on duplicate clicks of already completed item
let todayPerfectAchieved = false;

function checkPerfectDay(completed, total) {
    if (total > 0 && completed === total && !todayPerfectAchieved) {
        todayPerfectAchieved = true;
        triggerConfetti();
    } else if (completed < total) {
        todayPerfectAchieved = false; // Reset if they uncheck something
    }
}

function triggerConfetti() {
    if (typeof confetti === 'function') {
        const duration = 2000;
        const end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#FF4FA3', '#7B2CBF', '#AEE26C']
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#FF4FA3', '#7B2CBF', '#AEE26C']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    }
}


// --- 2. COMING SOON: ROUTINE EDITOR ---
// Handling the modal logic for edit routine
function renderEditRoutineList() {
    const listEl = document.getElementById('edit-routine-list');
    listEl.innerHTML = '';

    routineData.forEach(item => {
        const div = document.createElement('div');
        div.className = 'edit-item';
        div.innerHTML = `
            <div class="edit-inputs">
                <input type="text" class="edit-input" value="${item.title}" data-field="title" data-id="${item.id}">
                <input type="text" class="edit-input time" value="${item.time}" data-field="time" data-id="${item.id}">
            </div>
            <button class="icon-btn delete-btn" data-id="${item.id}"><i class="ph ph-trash"></i></button>
        `;

        // Input change listener
        div.querySelectorAll('.edit-input').forEach(inp => {
            inp.addEventListener('change', (e) => {
                const id = parseInt(e.target.dataset.id);
                const field = e.target.dataset.field;
                const match = routineData.find(r => r.id === id);
                if (match) match[field] = e.target.value;
                localStorage.setItem('routineData', JSON.stringify(routineData));
            });
        });

        // Delete listener
        div.querySelector('.delete-btn').addEventListener('click', (e) => {
            const id = parseInt(e.currentTarget.dataset.id);
            routineData = routineData.filter(r => r.id !== id);
            localStorage.setItem('routineData', JSON.stringify(routineData));
            renderEditRoutineList();
        });

        listEl.appendChild(div);
    });
}

document.getElementById('add-routine-item-btn').addEventListener('click', () => {
    routineData.push({
        id: Date.now(),
        time: "New Time",
        title: "New Task",
        completed: false
    });
    localStorage.setItem('routineData', JSON.stringify(routineData));
    renderEditRoutineList();
});


// --- 3. FINANCE MODULE ---
function renderFinancials() {
    const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    document.querySelector('.balance-amount').textContent = formatter.format(financialData.balance);
    document.getElementById('monthly-income').textContent = formatter.format(financialData.income);
    document.getElementById('monthly-expense').textContent = formatter.format(financialData.expense);

    renderTransactions();
}

function renderTransactions() {
    const listEl = document.getElementById('transaction-list');
    listEl.innerHTML = '';

    if (financialData.transactions.length === 0) {
        listEl.innerHTML = '<p class="empty-state">No transactions yet.</p>';
        return;
    }

    const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
    const sortedTrans = [...financialData.transactions].sort((a, b) => b.date - a.date);

    sortedTrans.forEach(t => {
        const div = document.createElement('div');
        div.className = 'transaction-item';
        const isExpense = t.type === 'expense';
        div.innerHTML = `
            <div class="trans-info">
                <div class="trans-icon"><i class="ph ${isExpense ? 'ph-shopping-cart' : 'ph-arrow-down-left'}"></i></div>
                <div class="trans-details">
                    <h4>${t.description}</h4>
                    <p>${new Date(t.date).toLocaleDateString()}</p>
                </div>
            </div>
            <div class="trans-amount ${t.type}">
                ${isExpense ? '-' : '+'}${formatter.format(t.amount)}
            </div>
        `;
        listEl.appendChild(div);
    });
}

// Transaction Form
document.getElementById('transaction-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amountVal = parseFloat(document.getElementById('trans-amount').value);
    const descVal = document.getElementById('trans-desc').value;
    const typeVal = document.getElementById('trans-type').value;

    if (!amountVal || !descVal) return;

    financialData.transactions.push({
        id: Date.now(), amount: amountVal, description: descVal, type: typeVal, date: Date.now()
    });

    if (typeVal === 'expense') {
        financialData.expense += amountVal;
        financialData.balance -= amountVal;
    } else {
        financialData.income += amountVal;
        financialData.balance += amountVal;
    }

    localStorage.setItem('financialData', JSON.stringify(financialData));
    renderFinancials();
    updateChart();

    document.getElementById('transaction-modal').classList.remove('active');
    e.target.reset();
});


// --- 4. CALENDAR HISTORY MODULE ---
function renderCalendars() {
    renderCalendarUI('routine', document.getElementById('routine-calendar-days'));
    renderCalendarUI('finance', document.getElementById('finance-calendar-days'));

    // Update month labels
    const labels = document.querySelectorAll('.current-month-label');
    const monthStr = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    labels.forEach(l => l.textContent = monthStr);
}

function renderCalendarUI(type, container) {
    container.innerHTML = '';

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    // Fill blank starting days
    for (let i = 0; i < firstDay; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day-box empty';
        container.appendChild(div);
    }

    // Fill actual days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = new Date(year, month, day).toDateString();
        const div = document.createElement('div');
        div.className = 'calendar-day-box';

        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            div.classList.add('today');
        }

        const dateNum = document.createElement('span');
        dateNum.textContent = day;
        div.appendChild(dateNum);

        // Type Specific Logic
        if (type === 'routine') {
            const logEntry = dailyLogs.find(l => l.date === dateStr);
            if (logEntry && logEntry.total > 0) {
                const ratio = logEntry.completed / logEntry.total;
                if (ratio === 1) div.classList.add('heatmap-perfect');
                else if (ratio >= 0.75) div.classList.add('heatmap-high');
                else if (ratio >= 0.5) div.classList.add('heatmap-medium');
                else if (ratio >= 0.25) div.classList.add('heatmap-low');
                else div.classList.add('heatmap-very-low');

                div.addEventListener('click', () => openDayDetailsModal('routine', dateStr, logEntry));
            } else if (dateStr === today.toDateString()) {
                // Peek at today's live completion
                let liveCompleted = routineData.filter(i => i.completed).length;
                let liveTotal = routineData.length;
                if (liveTotal > 0 && liveCompleted === liveTotal) div.classList.add('heatmap-perfect');
            }
        }
        else if (type === 'finance') {
            // Find transactions for this date
            const dayTrans = financialData.transactions.filter(t => new Date(t.date).toDateString() === dateStr);

            if (dayTrans.length > 0) {
                let net = 0;
                dayTrans.forEach(t => {
                    if (t.type === 'expense') net -= t.amount;
                    else net += t.amount;
                });

                const netLabel = document.createElement('div');
                netLabel.className = 'finance-day-net ' + (net >= 0 ? 'finance-positive' : 'finance-negative');

                // Format small (1k) to fit in box
                let displayNet = Math.abs(net);
                if (displayNet > 1000) displayNet = (displayNet / 1000).toFixed(1) + 'k';
                else displayNet = Math.round(displayNet);

                netLabel.textContent = (net < 0 ? '-' : '') + '₹' + displayNet;
                div.appendChild(netLabel);

                div.addEventListener('click', () => openDayDetailsModal('finance', dateStr, dayTrans));
            }
        }

        container.appendChild(div);
    }
}

function setupHistoryCalendarListeners() {
    document.querySelectorAll('.prev-month-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendars();
        });
    });

    document.querySelectorAll('.next-month-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendars();
        });
    });
}

// History Modals
function openDayDetailsModal(type, dateStr, data) {
    const titleEl = document.getElementById('day-details-title');
    const contentEl = document.getElementById('day-details-content');

    titleEl.textContent = dateStr;
    contentEl.innerHTML = '';

    if (type === 'routine') {
        const formatter = new Intl.NumberFormat('en-US', { style: 'percent' });
        contentEl.innerHTML = `
            <div class="detail-row" style="margin-bottom: 16px; justify-content: center;">
                <div style="text-align:center;">
                    <h1 style="font-size: 32px; color: var(--pink);">${data.completed}<span style="font-size: 16px; color: var(--text-secondary)">/${data.total} tasks</span></h1>
                    <p style="color: var(--text-secondary)">${formatter.format(data.completed / data.total)} Completed</p>
                </div>
            </div>
        `;
    }
    else if (type === 'finance') {
        const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
        data.forEach(t => {
            contentEl.innerHTML += `
                <div class="detail-row">
                    <div class="detail-col">
                        <h4>${t.description}</h4>
                        <p>${t.type.toUpperCase()}</p>
                    </div>
                    <div class="detail-value ${t.type}">
                        ${t.type === 'expense' ? '-' : '+'}${formatter.format(t.amount)}
                    </div>
                </div>
            `;
        });
    }

    document.getElementById('day-details-modal').classList.add('active');
}


// --- 5. CHART.JS INTEGRATION ---
function initChart() {
    const ctx = document.getElementById('financeChart').getContext('2d');

    Chart.defaults.font.family = 'Outfit';

    financeChartInstance = new Chart(ctx, {
        type: 'line',
        data: getChartData(),
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: () => theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)' }, border: { display: false } },
                x: { grid: { display: false }, border: { display: false } }
            },
            elements: { line: { tension: 0.4 }, point: { radius: 0, hitRadius: 10 } }
        }
    });
}

function getChartData() {
    const isLight = document.body.classList.contains('light-theme');

    Chart.defaults.color = isLight ? '#8E8E93' : '#999999';

    // Mock data for display, in a real app this pulls from financialData history logs
    return {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [{
            label: 'Balance',
            data: [0, 50, 40, 100, 80, 150, financialData.balance],
            borderColor: '#FF4FA3',
            backgroundColor: 'rgba(255, 79, 163, 0.1)',
            borderWidth: 3,
            fill: true
        }]
    };
}

function updateChart() {
    if (financeChartInstance) {
        financeChartInstance.data = getChartData();

        // Update grid line colors based on theme
        const isLight = theme === 'light';
        financeChartInstance.options.scales.y.grid.color = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';

        financeChartInstance.update();
    }
}

// --- MODAL UTILS ---
function setupModals() {
    // Open Modals
    document.getElementById('add-transaction-btn').addEventListener('click', () => {
        document.getElementById('transaction-modal').classList.add('active');
    });

    document.getElementById('edit-routine-btn').addEventListener('click', () => {
        renderEditRoutineList(); // Populate data first
        document.getElementById('edit-routine-modal').classList.add('active');
    });

    // Close Modals
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = e.currentTarget.dataset.modal;
            document.getElementById(modalId).classList.remove('active');

            // Re-render routine list on close of edit modal
            if (modalId === 'edit-routine-modal') {
                renderRoutine();
            }
        });
    });

    // Toggle Groups (Income/Expense)
    const toggleLabels = document.querySelectorAll('.toggle-label');
    toggleLabels.forEach(label => {
        label.addEventListener('click', () => {
            toggleLabels.forEach(l => l.classList.remove('active'));
            label.classList.add('active');
            document.getElementById('trans-type').value = label.dataset.type;
        });
    });
}
