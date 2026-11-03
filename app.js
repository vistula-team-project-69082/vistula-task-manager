// ===== Task Manager – app.js =====
// Talks to the Supabase REST API with fetch().

let config = null;      // values from config.json
let editingId = null;   // id of the task being edited (null = adding a new task)

const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-title");
const descInput = document.getElementById("task-description");
const submitBtn = document.getElementById("task-submit");
const cancelBtn = document.getElementById("cancel-edit");
const taskList = document.getElementById("task-list");
const statusMsg = document.getElementById("status-message");

// ---------- Helpers ----------

function showMessage(text, isError = false) {
  statusMsg.textContent = text;
  statusMsg.className = isError ? "error" : "success";
}

function apiUrl(query = "") {
  return `${config.supabaseUrl}/rest/v1/${config.tableName}${query}`;
}

// Sends a request to Supabase and returns the JSON answer (or throws an error)
async function api(method, query = "", body = null) {
  const options = {
    method: method,
    headers: {
      "apikey": config.supabasePublishableKey,
      "Content-Type": "application/json",
      "Prefer": "return=representation"
    }
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(apiUrl(query), options);
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`${method} failed (${response.status}): ${errorText}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// ---------- CRUD operations ----------

// READ: get all tasks  ->  GET /tasks?select=*
async function loadTasks() {
  try {
    const tasks = await api("GET", "?select=*&order=id.asc");
    renderTasks(tasks);
  } catch (err) {
    showMessage("Could not load tasks. " + err.message, true);
  }
}

// CREATE: add a task  ->  POST /tasks
async function createTask(title, description) {
  await api("POST", "", { title, description, completed: false });
  showMessage("Task added.");
}

// UPDATE: change a task  ->  PATCH /tasks?id=eq.ID
async function updateTask(id, changes) {
  await api("PATCH", `?id=eq.${id}`, changes);
}

// DELETE: remove a task  ->  DELETE /tasks?id=eq.ID
async function deleteTask(id) {
  await api("DELETE", `?id=eq.${id}`);
  showMessage("Task deleted.");
}

// ---------- Showing tasks on the page ----------

function renderTasks(tasks) {
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    taskList.textContent = "No tasks yet. Add your first task above!";
    return;
  }

  tasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-item" + (task.completed ? " done" : "");
    item.dataset.id = task.id;

    const title = document.createElement("p");
    title.className = "task-title";
    title.textContent = task.title;

    const desc = document.createElement("p");
    desc.className = "task-description";
    desc.textContent = task.description || "";

    const status = document.createElement("span");
    status.className = "task-status";
    status.textContent = task.completed ? "✅ Completed" : "⏳ Not completed";

    const buttons = document.createElement("div");
    buttons.className = "task-buttons";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "toggle-task";
    toggleBtn.textContent = task.completed ? "Mark as incomplete" : "Mark as completed";
    toggleBtn.addEventListener("click", () => onToggle(task));

    const editBtn = document.createElement("button");
    editBtn.className = "edit-task";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => startEditing(task));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-task";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => onDelete(task.id));

    buttons.append(toggleBtn, editBtn, deleteBtn);
    item.append(title, desc, status, buttons);
    taskList.appendChild(item);
  });
}

// ---------- Button / form actions ----------

function startEditing(task) {
  editingId = task.id;
  titleInput.value = task.title;
  descInput.value = task.description || "";
  submitBtn.textContent = "Save Changes";
  cancelBtn.hidden = false;
  titleInput.focus();
}

function stopEditing() {
  editingId = null;
  form.reset();
  submitBtn.textContent = "Add Task";
  cancelBtn.hidden = true;
}

async function onToggle(task) {
  try {
    await updateTask(task.id, { completed: !task.completed });
    showMessage("Task status changed.");
    await loadTasks();
  } catch (err) {
    showMessage("Could not change status. " + err.message, true);
  }
}

async function onDelete(id) {
  try {
    await deleteTask(id);
    if (editingId === id) stopEditing();
    await loadTasks();
  } catch (err) {
    showMessage("Could not delete task. " + err.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();

  if (!title) {
    showMessage("Title is required.", true);
    return;
  }

  try {
    if (editingId === null) {
      await createTask(title, description);
    } else {
      await updateTask(editingId, { title, description });
      showMessage("Task updated.");
    }
    stopEditing();
    await loadTasks();
  } catch (err) {
    showMessage("Could not save task. " + err.message, true);
  }
});

cancelBtn.addEventListener("click", stopEditing);

// ---------- Start ----------

async function init() {
  try {
    const response = await fetch("config.json");
    if (!response.ok) throw new Error("config.json not found");
    config = await response.json();
    await loadTasks();
  } catch (err) {
    showMessage("Could not start the app. " + err.message, true);
  }
}

init();
