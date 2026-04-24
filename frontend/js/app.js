/**
 * Toast Notification System
 */
const Toast = (() => {
    const container = document.getElementById('toast-container');

    const icons = {
        success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
        error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
        info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    function show(message, type = 'info', duration = 3500) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-exit');
            toast.addEventListener('animationend', () => toast.remove());
        }, duration);
    }

    return { show };
})();

/**
 * App Module - Lógica principal del gestor de tareas.
 */
const App = (() => {
    let tasks = [];
    let currentFilter = 'all';
    let currentSort = 'created_desc';
    let searchQuery = '';
    let editingTaskId = null;
    let deletingTaskId = null;
    let initialized = false;

    // DOM Elements
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const sectionTitle = document.getElementById('section-title');

    // Task Modal
    const taskModal = document.getElementById('task-modal');
    const taskForm = document.getElementById('task-form');
    const taskIdInput = document.getElementById('task-id');
    const taskTitleInput = document.getElementById('task-title');
    const taskDescInput = document.getElementById('task-description');
    const taskStatusSelect = document.getElementById('task-status');
    const taskDueDateInput = document.getElementById('task-due-date');
    const modalTitle = document.getElementById('modal-title');
    const titleCount = document.getElementById('title-count');

    // Delete Modal
    const deleteModal = document.getElementById('delete-modal');
    const deleteTaskName = document.getElementById('delete-task-name');

    // Detail Modal
    const detailModal = document.getElementById('detail-modal');
    const detailContent = document.getElementById('detail-content');

    // Sidebar
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');

    function init() {
        if (initialized) {
            loadTasks();
            return;
        }
        initialized = true;
        initDarkMode();
        bindEvents();
        loadTasks();
    }

    function bindEvents() {
        // Dark mode toggle
        document.getElementById('btn-dark-mode').addEventListener('click', toggleDarkMode);

        // New Task buttons
        document.getElementById('btn-new-task').addEventListener('click', openNewTaskModal);
        document.getElementById('btn-empty-new-task').addEventListener('click', openNewTaskModal);

        // Task form
        taskForm.addEventListener('submit', handleSaveTask);
        document.getElementById('modal-close').addEventListener('click', closeTaskModal);
        document.getElementById('modal-cancel').addEventListener('click', closeTaskModal);

        // Title character count
        taskTitleInput.addEventListener('input', () => {
            titleCount.textContent = taskTitleInput.value.length;
        });

        // Delete modal
        document.getElementById('delete-modal-close').addEventListener('click', closeDeleteModal);
        document.getElementById('delete-cancel').addEventListener('click', closeDeleteModal);
        document.getElementById('delete-confirm').addEventListener('click', handleDeleteTask);

        // Detail modal
        document.getElementById('detail-modal-close').addEventListener('click', closeDetailModal);
        document.getElementById('detail-close-btn').addEventListener('click', closeDetailModal);
        document.getElementById('detail-edit-btn').addEventListener('click', () => {
            closeDetailModal();
            const task = tasks.find(t => t.id === editingTaskId);
            if (task) openEditTaskModal(task);
        });

        // Search
        searchInput.addEventListener('input', debounce((e) => {
            searchQuery = e.target.value.trim().toLowerCase();
            renderTasks();
        }, 300));

        // Sort
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            renderTasks();
        });

        // Sidebar nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
                item.classList.add('active');
                currentFilter = item.getAttribute('data-filter');
                updateSectionTitle();
                renderTasks();
                closeSidebar();
            });
        });

        // Sidebar toggle (mobile)
        sidebarToggle.addEventListener('click', toggleSidebar);

        // Close modals on overlay click
        [taskModal, deleteModal, detailModal].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.add('hidden');
                }
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                taskModal.classList.add('hidden');
                deleteModal.classList.add('hidden');
                detailModal.classList.add('hidden');
            }
            // Ctrl+N = New task
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                openNewTaskModal();
            }
        });
    }

    // ============ LOAD TASKS ============

    async function loadTasks() {
        taskList.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
        emptyState.classList.add('hidden');

        try {
            tasks = await API.getTasks();
            if (!Array.isArray(tasks)) tasks = [];
            updateStats();
            updateBadges();
            renderTasks();
        } catch (error) {
            Toast.show(error.message, 'error');
            tasks = [];
            renderTasks();
        }
    }

    // ============ RENDER TASKS ============

    function renderTasks() {
        const filtered = getFilteredTasks();
        const sorted = getSortedTasks(filtered);

        if (sorted.length === 0) {
            taskList.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        taskList.innerHTML = sorted.map(task => createTaskCard(task)).join('');

        // Bind card events
        taskList.querySelectorAll('.task-card').forEach(card => {
            const id = parseInt(card.dataset.id);

            // Click on card => detail
            card.addEventListener('click', (e) => {
                if (e.target.closest('.task-checkbox') || e.target.closest('.task-actions')) return;
                openDetailModal(id);
            });

            // Checkbox
            card.querySelector('.task-checkbox').addEventListener('click', (e) => {
                e.stopPropagation();
                toggleTaskComplete(id);
            });

            // Edit
            card.querySelector('.btn-edit').addEventListener('click', (e) => {
                e.stopPropagation();
                const task = tasks.find(t => t.id === id);
                if (task) openEditTaskModal(task);
            });

            // Delete
            card.querySelector('.btn-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                openDeleteModal(id);
            });
        });
    }

    function createTaskCard(task) {
        const isCompleted = task.status === 'COMPLETED';
        const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
        const statusClass = task.status.toLowerCase();

        return `
            <div class="task-card ${isCompleted ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" data-id="${task.id}">
                <div class="task-checkbox ${isCompleted ? 'checked' : ''}" title="${isCompleted ? 'Marcar como pendiente' : 'Marcar como completada'}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div class="task-body">
                    <div class="task-card-title">${escapeHtml(task.title)}</div>
                    ${task.description ? `<div class="task-card-desc">${escapeHtml(task.description)}</div>` : ''}
                    <div class="task-meta">
                        <span class="task-badge badge-${statusClass}">${getStatusLabel(task.status)}</span>
                        ${task.due_date ? `
                            <span class="task-due ${isOverdue ? 'overdue' : ''}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                ${formatDate(task.due_date)}
                            </span>
                        ` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-icon edit btn-edit" title="Editar">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn-icon delete btn-delete" title="Eliminar">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                    </button>
                </div>
            </div>
        `;
    }

    // ============ FILTER & SORT ============

    function getFilteredTasks() {
        let filtered = [...tasks];

        // Filter by status
        if (currentFilter !== 'all') {
            filtered = filtered.filter(t => t.status === currentFilter);
        }

        // Filter by search
        if (searchQuery) {
            filtered = filtered.filter(t =>
                t.title.toLowerCase().includes(searchQuery) ||
                (t.description && t.description.toLowerCase().includes(searchQuery))
            );
        }

        return filtered;
    }

    function getSortedTasks(taskArray) {
        const sorted = [...taskArray];

        switch (currentSort) {
            case 'created_desc':
                sorted.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                break;
            case 'created_asc':
                sorted.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                break;
            case 'due_asc':
                sorted.sort((a, b) => {
                    if (!a.due_date) return 1;
                    if (!b.due_date) return -1;
                    return new Date(a.due_date) - new Date(b.due_date);
                });
                break;
            case 'due_desc':
                sorted.sort((a, b) => {
                    if (!a.due_date) return 1;
                    if (!b.due_date) return -1;
                    return new Date(b.due_date) - new Date(a.due_date);
                });
                break;
            case 'title_asc':
                sorted.sort((a, b) => a.title.localeCompare(b.title));
                break;
            case 'title_desc':
                sorted.sort((a, b) => b.title.localeCompare(a.title));
                break;
        }

        return sorted;
    }

    // ============ TASK ACTIONS ============

    function openNewTaskModal() {
        editingTaskId = null;
        modalTitle.textContent = 'Nueva Tarea';
        taskForm.reset();
        titleCount.textContent = '0';
        taskStatusSelect.value = 'PENDING';
        taskModal.classList.remove('hidden');
        taskTitleInput.focus();
    }

    function openEditTaskModal(task) {
        editingTaskId = task.id;
        modalTitle.textContent = 'Editar Tarea';
        taskIdInput.value = task.id;
        taskTitleInput.value = task.title;
        taskDescInput.value = task.description || '';
        taskStatusSelect.value = task.status;
        titleCount.textContent = task.title.length;

        if (task.due_date) {
            const date = new Date(task.due_date);
            const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
            taskDueDateInput.value = local.toISOString().slice(0, 16);
        } else {
            taskDueDateInput.value = '';
        }

        taskModal.classList.remove('hidden');
        taskTitleInput.focus();
    }

    function closeTaskModal() {
        taskModal.classList.add('hidden');
        editingTaskId = null;
    }

    async function handleSaveTask(e) {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        const description = taskDescInput.value.trim();
        const status = taskStatusSelect.value;
        const dueDate = taskDueDateInput.value || null;

        if (!title) {
            Toast.show('El título es obligatorio.', 'warning');
            return;
        }

        const taskData = {
            title,
            description: description || null,
            status,
            due_date: dueDate
        };

        const saveBtn = document.getElementById('modal-save');
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<div class="spinner"></div> Guardando...';

        try {
            if (editingTaskId) {
                const updated = await API.updateTask(editingTaskId, taskData);
                const index = tasks.findIndex(t => t.id === editingTaskId);
                if (index !== -1) tasks[index] = updated;
                Toast.show('Tarea actualizada.', 'success');
            } else {
                const created = await API.createTask(taskData);
                tasks.unshift(created);
                Toast.show('Tarea creada.', 'success');
            }

            closeTaskModal();
            updateStats();
            updateBadges();
            renderTasks();
        } catch (error) {
            Toast.show(error.message, 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Guardar Tarea';
        }
    }

    async function toggleTaskComplete(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const newStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';

        try {
            const updated = await API.updateTaskStatus(id, newStatus);
            const index = tasks.findIndex(t => t.id === id);
            if (index !== -1) tasks[index] = updated;
            updateStats();
            updateBadges();
            renderTasks();
            Toast.show(
                newStatus === 'COMPLETED' ? 'Tarea completada.' : 'Tarea restaurada.',
                'success'
            );
        } catch (error) {
            Toast.show(error.message, 'error');
        }
    }

    function openDeleteModal(id) {
        deletingTaskId = id;
        const task = tasks.find(t => t.id === id);
        deleteTaskName.textContent = task ? task.title : '';
        deleteModal.classList.remove('hidden');
    }

    function closeDeleteModal() {
        deleteModal.classList.add('hidden');
        deletingTaskId = null;
    }

    async function handleDeleteTask() {
        if (!deletingTaskId) return;

        const confirmBtn = document.getElementById('delete-confirm');
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<div class="spinner"></div> Eliminando...';

        try {
            await API.deleteTask(deletingTaskId);
            tasks = tasks.filter(t => t.id !== deletingTaskId);
            closeDeleteModal();
            updateStats();
            updateBadges();
            renderTasks();
            Toast.show('Tarea eliminada.', 'success');
        } catch (error) {
            Toast.show(error.message, 'error');
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Eliminar';
        }
    }

    // ============ DETAIL MODAL ============

    function openDetailModal(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        editingTaskId = id;
        const statusClass = task.status.toLowerCase();

        detailContent.innerHTML = `
            <div class="detail-field">
                <div class="detail-label">Título</div>
                <div class="detail-value">${escapeHtml(task.title)}</div>
            </div>
            <div class="detail-field">
                <div class="detail-label">Descripción</div>
                <div class="detail-value desc">${task.description ? escapeHtml(task.description) : '<span style="color:var(--gray-400)">Sin descripción</span>'}</div>
            </div>
            <div class="detail-field">
                <div class="detail-label">Estado</div>
                <span class="task-badge badge-${statusClass}">${getStatusLabel(task.status)}</span>
            </div>
            ${task.due_date ? `
                <div class="detail-field">
                    <div class="detail-label">Fecha de vencimiento</div>
                    <div class="detail-value">${formatDateFull(task.due_date)}</div>
                </div>
            ` : ''}
            <div class="detail-field">
                <div class="detail-label">Creada</div>
                <div class="detail-value">${formatDateFull(task.created_at)}</div>
            </div>
            ${task.updated_at ? `
                <div class="detail-field">
                    <div class="detail-label">Última actualización</div>
                    <div class="detail-value">${formatDateFull(task.updated_at)}</div>
                </div>
            ` : ''}
        `;

        detailModal.classList.remove('hidden');
    }

    function closeDetailModal() {
        detailModal.classList.add('hidden');
    }

    // ============ DARK MODE ============

    function initDarkMode() {
        const saved = localStorage.getItem('theme');
        if (saved === 'dark') {
            document.body.classList.add('dark');
            document.getElementById('icon-sun').classList.remove('hidden');
            document.getElementById('icon-moon').classList.add('hidden');
        }
    }

    function toggleDarkMode() {
        const isDark = document.body.classList.toggle('dark');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        document.getElementById('icon-sun').classList.toggle('hidden', !isDark);
        document.getElementById('icon-moon').classList.toggle('hidden', isDark);
    }

    // ============ SIDEBAR ============

    function toggleSidebar() {
        sidebar.classList.toggle('open');
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
            overlay.addEventListener('click', closeSidebar);
        }
        overlay.classList.toggle('active', sidebar.classList.contains('open'));
    }

    function closeSidebar() {
        sidebar.classList.remove('open');
        const overlay = document.querySelector('.sidebar-overlay');
        if (overlay) overlay.classList.remove('active');
    }

    // ============ STATS & BADGES ============

    function updateStats() {
        const counts = {
            PENDING: 0,
            IN_PROGRESS: 0,
            COMPLETED: 0,
            CANCELLED: 0
        };

        tasks.forEach(t => {
            if (counts.hasOwnProperty(t.status)) {
                counts[t.status]++;
            }
        });

        document.getElementById('stat-pending').textContent = counts.PENDING;
        document.getElementById('stat-progress').textContent = counts.IN_PROGRESS;
        document.getElementById('stat-completed').textContent = counts.COMPLETED;
        document.getElementById('stat-cancelled').textContent = counts.CANCELLED;
    }

    function updateBadges() {
        const counts = {
            PENDING: 0,
            IN_PROGRESS: 0,
            COMPLETED: 0,
            CANCELLED: 0
        };

        tasks.forEach(t => {
            if (counts.hasOwnProperty(t.status)) {
                counts[t.status]++;
            }
        });

        document.getElementById('badge-all').textContent = tasks.length;
        document.getElementById('badge-pending').textContent = counts.PENDING;
        document.getElementById('badge-progress').textContent = counts.IN_PROGRESS;
        document.getElementById('badge-completed').textContent = counts.COMPLETED;
        document.getElementById('badge-cancelled').textContent = counts.CANCELLED;
    }

    function updateSectionTitle() {
        const titles = {
            all: 'Todas las Tareas',
            PENDING: 'Tareas Pendientes',
            IN_PROGRESS: 'Tareas en Progreso',
            COMPLETED: 'Tareas Completadas',
            CANCELLED: 'Tareas Canceladas'
        };
        sectionTitle.textContent = titles[currentFilter] || 'Tareas';
    }

    // ============ HELPERS ============

    function getStatusLabel(status) {
        const labels = {
            PENDING: 'Pendiente',
            IN_PROGRESS: 'En Progreso',
            COMPLETED: 'Completada',
            CANCELLED: 'Cancelada'
        };
        return labels[status] || status;
    }

    function formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const now = new Date();
        const diff = date - now;
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

        if (days === 0) return 'Hoy';
        if (days === 1) return 'Mañana';
        if (days === -1) return 'Ayer';
        if (days < -1) return `Hace ${Math.abs(days)} días`;
        if (days <= 7) return `En ${days} días`;

        return date.toLocaleDateString('es', { day: '2-digit', month: 'short' });
    }

    function formatDateFull(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('es', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function debounce(fn, delay) {
        let timer;
        return function (...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    return { init };
})();

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    // Apply saved theme immediately
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark');
    }
    App.init();
});
