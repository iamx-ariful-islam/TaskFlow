// State management
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let currentCategory = 'all';
let currentSearchQuery = '';

// DOM Elements
const taskList = document.getElementById('task-list');
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCategoryInput = document.getElementById('task-category');
const taskPriorityInput = document.getElementById('task-priority');
const taskDueDateInput = document.getElementById('task-due-date');
const editTaskIdInput = document.getElementById('edit-task-id');

// Progress & Stats
const statsText = document.getElementById('stats-text');
const progressBar = document.getElementById('progress-bar');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');

// Counts
const countAll = document.getElementById('count-all');
const countActive = document.getElementById('count-active');
const countCompleted = document.getElementById('count-completed');

// Controls & Filter
const searchInput = document.getElementById('search-input');
const categoryFilterSelect = document.getElementById('category-filter');
const filterTabs = document.querySelectorAll('.tab-btn');
const currentFilterTitle = document.getElementById('current-filter-title');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const emptyState = document.getElementById('empty-state');

// Modal
const taskModal = document.getElementById('task-modal');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelTaskBtn = document.getElementById('cancel-task-btn');
const submitTaskBtn = document.getElementById('submit-task-btn');
const modalHeaderTitle = taskModal.querySelector('.modal-header h2');

// Theme Theme
const themeToggle = document.getElementById('theme-toggle');

// Initialize application
function init() {
    setupTheme();
    render();
    setupEventListeners();
}

// Setup theme from local storage or preference
function setupTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
        icon.className = 'fa-solid fa-sun';
    } else {
        icon.className = 'fa-solid fa-moon';
    }
}

// Save tasks to LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Format Date for readability
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// Check if a date is overdue (before today and not completed)
function isOverdue(dateString, isCompleted) {
    if (!dateString || isCompleted) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(dateString);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today;
}

// Render list and stats
function render() {
    // 1. Filter Tasks
    const filteredTasks = tasks.filter(task => {
        // Status filter
        const matchesStatus = 
            currentFilter === 'all' || 
            (currentFilter === 'active' && !task.completed) || 
            (currentFilter === 'completed' && task.completed);
        
        // Category filter
        const matchesCategory = 
            currentCategory === 'all' || 
            task.category === currentCategory;

        // Search filter
        const matchesSearch = 
            task.title.toLowerCase().includes(currentSearchQuery.toLowerCase());

        return matchesStatus && matchesCategory && matchesSearch;
    });

    // 2. Render List Items
    taskList.innerHTML = '';
    if (filteredTasks.length === 0) {
        emptyState.style.display = 'flex';
    } else {
        emptyState.style.display = 'none';
        
        // Sort tasks: Active first, high priority first, then date sorted
        const sortedTasks = [...filteredTasks].sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            const priorityWeight = { high: 3, medium: 2, low: 1 };
            if (priorityWeight[b.priority] !== priorityWeight[a.priority]) {
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            }
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return new Date(a.dueDate) - new Date(b.dueDate);
        });

        sortedTasks.forEach(task => {
            const taskItem = document.createElement('li');
            taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskItem.dataset.id = task.id;

            const overdue = isOverdue(task.dueDate, task.completed);

            taskItem.innerHTML = `
                <div class="task-left">
                    <label class="checkbox-container">
                        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                        <span class="checkmark"></span>
                    </label>
                    <div class="task-content">
                        <span class="task-title">${escapeHTML(task.title)}</span>
                        <div class="task-meta">
                            <span class="badge badge-category ${task.category.toLowerCase()}">${task.category}</span>
                            <span class="badge badge-priority ${task.priority}">${task.priority}</span>
                            ${task.dueDate ? `
                                <span class="badge-date ${overdue ? 'overdue' : ''}">
                                    <i class="fa-regular fa-calendar"></i>
                                    ${overdue ? 'Overdue: ' : ''}${formatDate(task.dueDate)}
                                </span>
                            ` : ''}
                        </div>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="task-btn btn-edit" title="Edit Task">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="task-btn btn-delete" title="Delete Task">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;
            taskList.appendChild(taskItem);
        });
    }

    // 3. Update Statistics & Progress
    const totalCount = tasks.length;
    const completedCount = tasks.filter(t => t.completed).length;
    const pendingCount = totalCount - completedCount;

    statPending.textContent = pendingCount;
    statCompleted.textContent = completedCount;
    statsText.textContent = `${completedCount} of ${totalCount} tasks completed`;

    const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
    progressBar.style.width = `${progressPercent}%`;

    // 4. Update Filter Tabs Counters
    countAll.textContent = totalCount;
    countActive.textContent = pendingCount;
    countCompleted.textContent = completedCount;

    // Title Updates
    const formattedFilterTitle = currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1);
    const formattedCategoryTitle = currentCategory === 'all' ? '' : ` (${currentCategory})`;
    currentFilterTitle.textContent = `${formattedFilterTitle} Tasks${formattedCategoryTitle}`;
}

// Escapes raw HTML to prevent XSS
function escapeHTML(str) {
    return str.replace(/[\x26\x3C\x3E\x27\x22]/g, 
        tag => ({
            '\x26': '\x26amp;',
            '\x3C': '\x26lt;',
            '\x3E': '\x26gt;',
            '\x27': '&#39;',
            '\x22': '\x26quot;'
        }[tag] || tag)
    );
}

// Toggle Modal Open/Close
function toggleModal(isOpen) {
    if (isOpen) {
        taskModal.classList.add('open');
        taskTitleInput.focus();
    } else {
        taskModal.classList.remove('open');
        taskForm.reset();
        editTaskIdInput.value = '';
        modalHeaderTitle.textContent = 'Create New Task';
        submitTaskBtn.textContent = 'Save Task';
    }
}

// Add/Edit Task Submit Action
function handleFormSubmit(e) {
    e.preventDefault();
    
    const title = taskTitleInput.value.trim();
    if (!title) return;

    const category = taskCategoryInput.value;
    const priority = taskPriorityInput.value;
    const dueDate = taskDueDateInput.value;
    const editId = editTaskIdInput.value;

    if (editId) {
        // Edit flow
        tasks = tasks.map(task => {
            if (task.id === editId) {
                return { ...task, title, category, priority, dueDate };
            }
            return task;
        });
    } else {
        // Create Flow
        const newTask = {
            id: Date.now().toString(),
            title,
            category,
            priority,
            dueDate,
            completed: false,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }

    saveToLocalStorage();
    render();
    toggleModal(false);
}

// Edit specific Task Setup
function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    modalHeaderTitle.textContent = 'Edit Task';
    submitTaskBtn.textContent = 'Update Task';
    editTaskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    taskCategoryInput.value = task.category;
    taskPriorityInput.value = task.priority;
    taskDueDateInput.value = task.dueDate || '';

    toggleModal(true);
}

// Delete specified Task
function deleteTask(id, taskElement) {
    // Elegant fadeout animation support
    taskElement.style.transform = 'translateX(50px)';
    taskElement.style.opacity = '0';
    taskElement.style.transition = 'all 0.3s ease';

    setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveToLocalStorage();
        render();
    }, 300);
}

// Toggle Completed State
function toggleTaskComplete(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    saveToLocalStorage();
    render();
}

// Set up all App Event Listeners
function setupEventListeners() {
    // Open/Close Modals
    openModalBtn.addEventListener('click', () => toggleModal(true));
    closeModalBtn.addEventListener('click', () => toggleModal(false));
    cancelTaskBtn.addEventListener('click', () => toggleModal(false));

    // Outside click dismisses Modal
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) toggleModal(false);
    });

    // Form Submissions
    taskForm.addEventListener('submit', handleFormSubmit);

    // List Event Delegation (Checkbox, Edit, Delete)
    taskList.addEventListener('click', (e) => {
        const item = e.target.closest('.task-item');
        if (!item) return;
        const id = item.dataset.id;

        if (e.target.classList.contains('task-checkbox') || e.target.closest('.checkbox-container')) {
            // Since clicks on the label/checkmark bubble up, handle this elegantly
            if (e.target.tagName !== 'INPUT') return; // Prevent double trigger
            toggleTaskComplete(id);
        } else if (e.target.closest('.btn-edit')) {
            editTask(id);
        } else if (e.target.closest('.btn-delete')) {
            deleteTask(id, item);
        }
    });

    // Filtering Tabs Select
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            render();
        });
    });

    // Category Selector
    categoryFilterSelect.addEventListener('change', (e) => {
        currentCategory = e.target.value;
        render();
    });

    // Search Query Filter
    searchInput.addEventListener('input', (e) => {
        currentSearchQuery = e.target.value;
        render();
    });

    // Clear completed Tasks
    clearCompletedBtn.addEventListener('click', () => {
        tasks = tasks.filter(t => !t.completed);
        saveToLocalStorage();
        render();
    });

    // Light/Dark Theme Switching
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', nextTheme);
        localStorage.setItem('theme', nextTheme);
        updateThemeIcon(nextTheme);
    });
}

// Fire application initialization
document.addEventListener('DOMContentLoaded', init);