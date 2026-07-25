const STORAGE_KEY = 'taskflow.tasks';
const THEME_KEY = 'taskflow.theme';

const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const submitBtn = document.getElementById('submitBtn');
const taskList = document.getElementById('taskList');
const searchInput = document.getElementById('searchInput');
const clearAllBtn = document.getElementById('clearAllBtn');
const themeToggle = document.getElementById('themeToggle');
const formMessage = document.getElementById('formMessage');
const dateTime = document.getElementById('dateTime');
const totalCount = document.getElementById('totalCount');
const completedCount = document.getElementById('completedCount');
const pendingCount = document.getElementById('pendingCount');
const filterButtons = document.querySelectorAll('.filter-btn');

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let currentFilter = 'all';
let searchTerm = '';
let editingId = null;

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function showMessage(text, type = 'success') {
  formMessage.textContent = text;
  formMessage.className = `form-message ${type}`;
}

function setTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

function updateDateTime() {
  const now = new Date();
  dateTime.textContent = now.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTaskCounts() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  return { total, completed, pending };
}

function updateStats() {
  const counts = getTaskCounts();
  totalCount.textContent = counts.total;
  completedCount.textContent = counts.completed;
  pendingCount.textContent = counts.pending;
}

function renderTasks() {
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter =
      currentFilter === 'all' ||
      (currentFilter === 'completed' && task.completed) ||
      (currentFilter === 'pending' && !task.completed);
    const matchesSearch = task.text.toLowerCase().includes(searchTerm.trim().toLowerCase());
    return matchesFilter && matchesSearch;
  });

  if (visibleTasks.length === 0) {
    taskList.innerHTML = '<li class="empty-state">No tasks found for the current view.</li>';
    return;
  }

  const fragment = document.createDocumentFragment();
  visibleTasks.map((task) => {
    const item = document.createElement('li');
    item.className = `task-item ${task.completed ? 'completed' : ''}`;

    const createdAt = new Date(task.createdAt).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

    item.innerHTML = `
      <div class="task-content">
        <input type="checkbox" aria-label="Mark task as completed" ${task.completed ? 'checked' : ''} />
        <div class="task-text-wrap">
          <span class="task-text">${task.text}</span>
          <span class="task-meta">Created ${createdAt}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="edit-btn" type="button">Edit</button>
        <button class="delete-btn" type="button">Delete</button>
      </div>
    `;

    const checkbox = item.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const editBtn = item.querySelector('.edit-btn');
    editBtn.addEventListener('click', () => startEditing(task.id));

    const deleteBtn = item.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    fragment.appendChild(item);
    return null;
  });

  taskList.innerHTML = '';
  taskList.appendChild(fragment);
}

function resetForm() {
  taskForm.reset();
  editingId = null;
  submitBtn.textContent = 'Add Task';
}

function addOrUpdateTask(text) {
  const normalized = text.trim();
  if (!normalized) {
    showMessage('Task cannot be empty.', 'warning');
    return;
  }

  const duplicate = tasks.some((task) => task.text.toLowerCase() === normalized.toLowerCase());
  if (duplicate && editingId === null) {
    showMessage('This task already exists.', 'warning');
    return;
  }

  if (editingId) {
    tasks = tasks.map((task) =>
      task.id === editingId ? { ...task, text: normalized } : task
    );
    showMessage('Task updated successfully.', 'success');
  } else {
    tasks.unshift({
      id: Date.now().toString(),
      text: normalized,
      completed: false,
      createdAt: new Date().toISOString(),
    });
    showMessage('Task added successfully.', 'success');
  }

  saveTasks();
  updateStats();
  renderTasks();
  resetForm();
}

function startEditing(id) {
  const foundTask = tasks.find((task) => task.id === id);
  if (!foundTask) return;

  editingId = id;
  taskInput.value = foundTask.text;
  submitBtn.textContent = 'Save';
  taskInput.focus();
  showMessage('Editing task. Update the title and save.', 'success');
}

function deleteTask(id) {
  const taskToDelete = tasks.find((task) => task.id === id);
  if (!taskToDelete) return;

  const confirmed = window.confirm(`Delete "${taskToDelete.text}"?`);
  if (!confirmed) return;

  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  updateStats();
  renderTasks();
  if (editingId === id) {
    resetForm();
  }
  showMessage('Task deleted successfully.', 'success');
}

function toggleTask(id) {
  tasks = tasks.map((task) => {
    if (task.id === id) {
      return { ...task, completed: !task.completed };
    }
    return task;
  });
  saveTasks();
  updateStats();
  renderTasks();
}

function handleFilterChange(filter) {
  currentFilter = filter;
  filterButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.filter === filter);
  });
  renderTasks();
}

function clearAllTasks() {
  if (tasks.length === 0) {
    showMessage('No tasks to clear.', 'warning');
    return;
  }

  const confirmed = window.confirm('Clear all tasks?');
  if (!confirmed) return;

  tasks = [];
  saveTasks();
  updateStats();
  renderTasks();
  resetForm();
  showMessage('All tasks cleared.', 'success');
}

function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  setTheme(savedTheme);
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addOrUpdateTask(taskInput.value);
});

searchInput.addEventListener('input', (event) => {
  searchTerm = event.target.value;
  renderTasks();
});

clearAllBtn.addEventListener('click', clearAllTasks);
themeToggle.addEventListener('click', () => {
  const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(nextTheme);
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => handleFilterChange(button.dataset.filter));
});

window.addEventListener('DOMContentLoaded', () => {
  initializeTheme();
  updateDateTime();
  updateStats();
  renderTasks();
  setInterval(updateDateTime, 1000);
});
