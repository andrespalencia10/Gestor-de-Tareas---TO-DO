/**
 * API Service - Conexión directa al backend Java (sin autenticación).
 */
const API = (() => {
    const BASE_URL = 'http://localhost:8081/api';

    async function request(endpoint, options = {}) {
        const url = `${BASE_URL}${endpoint}`;

        const config = {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);

            const contentType = response.headers.get('content-type');
            let data;

            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = await response.text();
            }

            if (!response.ok) {
                const message = (typeof data === 'object' && data.message)
                    ? data.message
                    : `Error ${response.status}`;
                throw new Error(message);
            }

            return data;
        } catch (error) {
            if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
                throw new Error('No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.');
            }
            throw error;
        }
    }

    // ============ TASKS ============

    async function getTasks() {
        return await request('/tasks', { method: 'GET' });
    }

    async function getTask(id) {
        return await request(`/tasks/${id}`, { method: 'GET' });
    }

    async function createTask(taskData) {
        return await request('/tasks', {
            method: 'POST',
            body: JSON.stringify(taskData)
        });
    }

    async function updateTask(id, taskData) {
        return await request(`/tasks/${id}`, {
            method: 'PUT',
            body: JSON.stringify(taskData)
        });
    }

    async function deleteTask(id) {
        return await request(`/tasks/${id}`, { method: 'DELETE' });
    }

    async function updateTaskStatus(id, status) {
        return await request(`/tasks/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    }

    return {
        getTasks,
        getTask,
        createTask,
        updateTask,
        deleteTask,
        updateTaskStatus
    };
})();
