const STORAGE_KEY = "taskflow.tasks.v1";

const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const errorMessage = document.querySelector("#form-error");
const totalCount = document.querySelector("#total-count");
const allCount = document.querySelector("#all-count");
const remainingCount = document.querySelector("#remaining-count");
const progressLabel = document.querySelector("#progress-label");
const progressBar = document.querySelector("#progress-bar");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter-btn");

let tasks = loadTasks();
let currentFilter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved)
      ? saved.filter(task => task && typeof task.id === "string" && typeof task.text === "string")
          .map(task => ({ id: task.id, text: task.text, completed: Boolean(task.completed) }))
      : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    errorMessage.textContent = "Не удалось сохранить задачи. Проверь настройки браузера.";
  }
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function addTask(text) {
  tasks.unshift({ id: createId(), text, completed: false });
  saveTasks();
  render();
}

function toggleTask(id) {
  tasks = tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  render();
}

function clearCompleted() {
  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  render();
}

function getVisibleTasks() {
  if (currentFilter === "active") return tasks.filter(task => !task.completed);
  if (currentFilter === "completed") return tasks.filter(task => task.completed);
  return tasks;
}

function render() {
  const visibleTasks = getVisibleTasks();
  const completed = tasks.filter(task => task.completed).length;
  const active = tasks.length - completed;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  totalCount.textContent = tasks.length;
  allCount.textContent = tasks.length;
  remainingCount.textContent = `${active} ${pluralize(active, "задача", "задачи", "задач")} осталось`;
  progressLabel.textContent = tasks.length ? `${progress}% выполнено` : "Пока без задач";
  progressBar.style.width = `${progress}%`;
  clearCompletedButton.hidden = completed === 0;
  emptyState.hidden = visibleTasks.length !== 0;
  list.replaceChildren();

  if (tasks.length === 0) {
    emptyState.querySelector("h3").textContent = "Здесь пока чистый лист";
    emptyState.querySelector("p").textContent = "Добавь первую задачу — и начнём наводить порядок.";
  } else if (visibleTasks.length === 0) {
    emptyState.querySelector("h3").textContent = "В этом разделе пусто";
    emptyState.querySelector("p").textContent = "Попробуй переключить фильтр.";
  }

  visibleTasks.forEach(task => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const check = document.createElement("button");
    check.className = "check-btn";
    check.type = "button";
    check.setAttribute("aria-label", task.completed ? "Отметить как активную" : "Отметить выполненной");
    check.setAttribute("aria-pressed", String(task.completed));
    const checkmark = document.createElement("span");
    checkmark.textContent = "✓";
    check.append(checkmark);
    check.addEventListener("click", () => toggleTask(task.id));

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const remove = document.createElement("button");
    remove.className = "delete-btn";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Удалить задачу: ${task.text}`);
    remove.addEventListener("click", () => deleteTask(task.id));

    item.append(check, text, remove);
    list.append(item);
  });
}

function pluralize(number, one, few, many) {
  const mod10 = number % 10;
  const mod100 = number % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    errorMessage.textContent = "Напиши название задачи — пустые не добавляем.";
    input.focus();
    return;
  }
  errorMessage.textContent = "";
  addTask(text);
  input.value = "";
  input.focus();
});

input.addEventListener("input", () => { errorMessage.textContent = ""; });

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle("active", item === button));
    render();
  });
});

clearCompletedButton.addEventListener("click", clearCompleted);

render();
