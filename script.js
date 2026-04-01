document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let reminders = JSON.parse(localStorage.getItem('reminders')) || [];
    let currentFilter = 'all';

    // --- DOM Elements ---
    const form = document.getElementById('reminder-form');
    const input = document.getElementById('reminder-input');
    const datetimeInput = document.getElementById('reminder-datetime');
    const list = document.getElementById('reminders-list');
    const emptyState = document.getElementById('empty-state');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Initialize datetime input to current time + 1 hour
    const now = new Date();
    now.setHours(now.getHours() + 1);
    // Format to YYYY-MM-DDThh:mm
    const tzoffset = (new Date()).getTimezoneOffset() * 60000;
    const localISOTime = (new Date(now - tzoffset)).toISOString().slice(0, 16);
    datetimeInput.value = localISOTime;

    // --- Core Functions ---
    
    // Save to LocalStorage
    const saveReminders = () => {
        localStorage.setItem('reminders', JSON.stringify(reminders));
    };

    // Format Date for Display
    const formatDate = (dateString) => {
        const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // Check if overdue class should be applied
    const isOverdue = (dateString, completed) => {
        if (completed) return false;
        return new Date(dateString) < new Date();
    };

    // Generate HTML for a single reminder item
    const createReminderHTML = (reminder) => {
        const overdueClass = isOverdue(reminder.datetime, reminder.completed) ? 'overdue' : '';
        const completedClass = reminder.completed ? 'completed' : '';
        
        return `
            <li class="reminder-item ${completedClass}" data-id="${reminder.id}">
                <div class="checkbox-wrapper">
                    <input type="checkbox" class="toggle-cb" ${reminder.completed ? 'checked' : ''}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                </div>
                <div class="reminder-content">
                    <h3>${escapeHTML(reminder.text)}</h3>
                    <div class="datetime-display ${overdueClass}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        <span>${formatDate(reminder.datetime)}</span>
                    </div>
                </div>
                <div class="actions">
                    <button class="icon-btn delete-btn" aria-label="Delete">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 6h18"></path>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            <line x1="10" y1="11" x2="10" y2="17"></line>
                            <line x1="14" y1="11" x2="14" y2="17"></line>
                        </svg>
                    </button>
                </div>
            </li>
        `;
    };

    // Render the list based on current filter
    const renderList = () => {
        const filteredReminders = reminders.filter(r => {
            if (currentFilter === 'active') return !r.completed;
            if (currentFilter === 'completed') return r.completed;
            return true; // 'all'
        });

        // Sort by datetime
        filteredReminders.sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

        list.innerHTML = filteredReminders.map(createReminderHTML).join('');

        // Toggle Empty state
        if (filteredReminders.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
        }
    };

    // --- Event Listeners ---

    // Add New Reminder
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const text = input.value.trim();
        const datetime = datetimeInput.value;

        if (!text || !datetime) return;

        const newReminder = {
            id: Date.now().toString(),
            text,
            datetime,
            completed: false,
            createdAt: new Date().toISOString()
        };

        reminders.push(newReminder);
        saveReminders();
        
        // Reset inputs
        input.value = '';
        // leave datetime untouched or advance it by default, keeping it untouched is fine
        
        // Re-render
        if (currentFilter === 'completed') {
             // force switch to all/active to show new item
             document.querySelector('[data-filter="active"]').click();
        } else {
            renderList();
        }
        
        input.focus();
    });

    // List Interactions (Delegation)
    list.addEventListener('click', (e) => {
        const item = e.target.closest('.reminder-item');
        if (!item) return;

        const id = item.dataset.id;

        // Delete Action
        if (e.target.closest('.delete-btn')) {
            item.classList.add('deleting');
            
            // Wait for animation
            setTimeout(() => {
                reminders = reminders.filter(r => r.id !== id);
                saveReminders();
                renderList();
            }, 350); 
            return;
        }

        // Toggle Action
        if (e.target.closest('.toggle-cb') || e.target.closest('.checkbox-wrapper')) {
            const index = reminders.findIndex(r => r.id === id);
            if (index !== -1) {
                // If it was click on wrapper not checkbox itself, toggle checkbox
                if (!e.target.closest('.toggle-cb')) {
                    const cb = item.querySelector('.toggle-cb');
                    cb.checked = !cb.checked;
                }
                
                reminders[index].completed = item.querySelector('.toggle-cb').checked;
                saveReminders();
                
                if (currentFilter === 'all') {
                    // Just update class
                    item.classList.toggle('completed');
                    const timeEl = item.querySelector('.datetime-display');
                    if (isOverdue(reminders[index].datetime, reminders[index].completed)) {
                        timeEl.classList.add('overdue');
                    } else {
                        timeEl.classList.remove('overdue');
                    }
                } else {
                    // Wait briefly then re-render to applying filter
                    setTimeout(renderList, 300);
                }
            }
        }
    });

    // Filters
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderList();
        });
    });

    // Utility: XSS Protection
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // --- Initial Render ---
    renderList();

    // Check for overdue items periodically
    setInterval(() => {
        let changed = false;
        document.querySelectorAll('.reminder-item:not(.completed)').forEach(item => {
            const id = item.dataset.id;
            const reminder = reminders.find(r => r.id === id);
            if (reminder && isOverdue(reminder.datetime, false)) {
                const timeEl = item.querySelector('.datetime-display');
                if (!timeEl.classList.contains('overdue')) {
                    timeEl.classList.add('overdue');
                    // We don't save strictly here as overdue is computed
                }
            }
        });
    }, 10000); // Check every 10 seconds
});
