/* ===========================================================
   Request Tracker — App logic
   No frameworks, no build step — plain ES6+ that runs straight
   in the browser. Organized top to bottom as:
     1. Config
     2. Storage helpers
     3. State
     4. Rendering
     5. Event handlers
     6. Init
=========================================================== */

/* ===================== 1. CONFIG ===================== */

// TODO: replace with the real product/company list from the assessment email.
const PRODUCTS = [
  "Product A",
  "Product B",
  "Product C",
  "Internal Tools",
  "Other",
];

const REQUEST_TYPES = ["Bug", "Feature Request", "General Feedback", "Partnership", "Other"];
const PRIORITIES = ["Low", "Medium", "High"];
const STATUSES = ["New", "In Review", "Resolved", "Rejected"];

const STORAGE_KEY = "requestTracker.requests.v1";

// A few example tickets so the list isn't empty on first visit.
// Only used the very first time the app runs (i.e. storage is empty).
const SEED_REQUESTS = [
  {
    id: 1001,
    name: "Amara Okafor",
    email: "amara@example.com",
    product: "Product A",
    type: "Bug",
    priority: "High",
    message: "The export button on the dashboard does nothing when clicked in Safari.",
    status: "In Review",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
  {
    id: 1002,
    name: "Liam Chen",
    email: "liam@example.com",
    product: "Product B",
    type: "Feature Request",
    priority: "Medium",
    message: "Would love a dark mode toggle for the reporting screen.",
    status: "New",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 1003,
    name: "Priya Nair",
    email: "priya@example.com",
    product: "Internal Tools",
    type: "General Feedback",
    priority: "Low",
    message: "Onboarding flow felt smooth, just wish the welcome email arrived faster.",
    status: "Resolved",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 70).toISOString(),
  },
];

/* ===================== 2. STORAGE HELPERS ===================== */

function loadRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // First run: seed with example data so the UI has something to show.
      // Clone each object so later edits never mutate the SEED_REQUESTS constant.
      const seeded = SEED_REQUESTS.map((r) => ({ ...r }));
      saveRequests(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Could not read requests from localStorage:", err);
    return [];
  }
}

function saveRequests(requests) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
  } catch (err) {
    console.error("Could not save requests to localStorage:", err);
    showFormMessage("Could not save — your browser storage may be full or disabled.", true);
  }
}

/* ===================== 3. STATE ===================== */

let requests = [];      // in-memory copy of all requests, kept in sync with localStorage
let editingId = null;   // id of the request currently being edited, or null

/* ===================== DOM REFERENCES ===================== */

const form = document.getElementById("request-form");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const productSelect = document.getElementById("product");
const typeSelect = document.getElementById("type");
const prioritySelect = document.getElementById("priority");
const messageInput = document.getElementById("message");

const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const formHeadingText = document.getElementById("form-heading-text");
const formMessage = document.getElementById("form-message");

const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");
const filterType = document.getElementById("filter-type");
const filterPriority = document.getElementById("filter-priority");
const filterProduct = document.getElementById("filter-product");
const resetFiltersBtn = document.getElementById("reset-filters-btn");
const clearAllBtn = document.getElementById("clear-all-btn");

const requestListEl = document.getElementById("request-list");
const emptyStateEl = document.getElementById("empty-state");
const resultCountEl = document.getElementById("result-count");
const statsEl = document.getElementById("stats");

/* ===================== 4. RENDERING ===================== */

function populateSelectOptions() {
  // Product dropdown (form) + product filter — both built from PRODUCTS.
  for (const product of PRODUCTS) {
    productSelect.appendChild(new Option(product, product));
    filterProduct.appendChild(new Option(product, product));
  }
}

function renderStats() {
  const counts = { New: 0, "In Review": 0, Resolved: 0, Rejected: 0 };
  for (const r of requests) {
    if (counts[r.status] !== undefined) counts[r.status]++;
  }

  const items = [
    ["Total", requests.length],
    ["New", counts.New],
    ["In Review", counts["In Review"]],
    ["Resolved", counts.Resolved],
    ["Rejected", counts.Rejected],
  ];

  statsEl.innerHTML = "";
  for (const [label, value] of items) {
    const wrapper = document.createElement("div");
    wrapper.className = "stat";
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = String(value);
    wrapper.append(dt, dd);
    statsEl.appendChild(wrapper);
  }
}

function getFilteredRequests() {
  const query = searchInput.value.trim().toLowerCase();

  return requests
    .filter((r) => {
      if (filterStatus.value && r.status !== filterStatus.value) return false;
      if (filterType.value && r.type !== filterType.value) return false;
      if (filterPriority.value && r.priority !== filterPriority.value) return false;
      if (filterProduct.value && r.product !== filterProduct.value) return false;

      if (query) {
        const haystack = `${r.name} ${r.email} ${r.message}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // newest first
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function statusClass(status) {
  return `status-${status.replace(/\s+/g, "-")}`;
}

function buildTicketCard(request) {
  const li = document.createElement("li");
  li.className = `ticket ticket-priority-${request.priority.toLowerCase()}`;
  li.dataset.id = request.id;

  // ---- left side: details ----
  const main = document.createElement("div");
  main.className = "ticket-main";

  const top = document.createElement("div");
  top.className = "ticket-top";
  const idEl = document.createElement("span");
  idEl.className = "ticket-id";
  idEl.textContent = `REQ-${request.id}`;
  const nameEl = document.createElement("span");
  nameEl.className = "ticket-name";
  nameEl.textContent = request.name;
  const emailEl = document.createElement("span");
  emailEl.className = "ticket-email";
  emailEl.textContent = request.email;
  top.append(idEl, nameEl, emailEl);

  const tags = document.createElement("div");
  tags.className = "ticket-tags";
  tags.appendChild(makeTag(request.product, "tag-product"));
  tags.appendChild(makeTag(request.type, "tag-type"));
  tags.appendChild(makeTag(`${request.priority} priority`, `tag-priority-${request.priority.toLowerCase()}`));

  const message = document.createElement("p");
  message.className = "ticket-message";
  message.textContent = request.message; // textContent escapes by default — safe from injected HTML

  const meta = document.createElement("p");
  meta.className = "ticket-meta";
  meta.textContent = `Submitted ${formatDate(request.createdAt)}`;

  main.append(top, tags, message, meta);

  // ---- right side: status + actions ----
  const side = document.createElement("div");
  side.className = "ticket-side";

  const statusSelect = document.createElement("select");
  statusSelect.className = `status-select ${statusClass(request.status)}`;
  statusSelect.setAttribute("aria-label", `Status for request from ${request.name}`);
  for (const status of STATUSES) {
    statusSelect.appendChild(new Option(status, status, false, status === request.status));
  }
  statusSelect.addEventListener("change", () => handleStatusChange(request.id, statusSelect.value));

  const actions = document.createElement("div");
  actions.className = "ticket-actions";
  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "icon-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => startEditing(request.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "icon-btn danger";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => handleDelete(request.id));

  actions.append(editBtn, deleteBtn);
  side.append(statusSelect, actions);

  li.append(main, side);
  return li;
}

function makeTag(text, extraClass) {
  const span = document.createElement("span");
  span.className = `tag ${extraClass}`;
  span.textContent = text;
  return span;
}

function renderList() {
  const filtered = getFilteredRequests();

  requestListEl.innerHTML = "";
  filtered.forEach((request) => requestListEl.appendChild(buildTicketCard(request)));

  emptyStateEl.hidden = filtered.length !== 0;
  resultCountEl.textContent =
    filtered.length === requests.length
      ? `Showing all ${requests.length} request${requests.length === 1 ? "" : "s"}`
      : `Showing ${filtered.length} of ${requests.length} requests`;

  renderStats();
}

function showFormMessage(text, isError = false) {
  formMessage.textContent = text;
  formMessage.style.color = isError ? "var(--priority-high)" : "var(--color-primary)";
}

/* ===================== 5. EVENT HANDLERS ===================== */

function nextId() {
  if (requests.length === 0) return 1001;
  return Math.max(...requests.map((r) => r.id)) + 1;
}

function clearFieldErrors() {
  document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
  document.querySelectorAll(".field").forEach((el) => el.classList.remove("invalid"));
}

function setFieldError(fieldId, message) {
  const errorEl = document.getElementById(`error-${fieldId}`);
  if (errorEl) errorEl.textContent = message;
  const fieldEl = document.getElementById(fieldId)?.closest(".field");
  if (fieldEl) fieldEl.classList.add("invalid");
}

function validateForm(data) {
  let firstInvalidField = null;
  clearFieldErrors();

  if (data.name.length < 2) {
    setFieldError("name", "Please enter your name.");
    firstInvalidField ??= "name";
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(data.email)) {
    setFieldError("email", "Please enter a valid email address.");
    firstInvalidField ??= "email";
  }

  if (!data.product) {
    setFieldError("product", "Please choose a product or company.");
    firstInvalidField ??= "product";
  }

  if (!data.type) {
    setFieldError("type", "Please choose a request type.");
    firstInvalidField ??= "type";
  }

  if (data.message.trim().length < 5) {
    setFieldError("message", "Please add a little more detail (at least 5 characters).");
    firstInvalidField ??= "message";
  }

  if (firstInvalidField) {
    document.getElementById(firstInvalidField).focus();
    return false;
  }
  return true;
}

function handleFormSubmit(event) {
  event.preventDefault();

  const data = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    product: productSelect.value,
    type: typeSelect.value,
    priority: prioritySelect.value,
    message: messageInput.value.trim(),
  };

  if (!validateForm(data)) {
    showFormMessage("Please fix the highlighted fields.", true);
    return;
  }

  if (editingId !== null) {
    // Update existing request, keep its id/createdAt/status.
    const existing = requests.find((r) => r.id === editingId);
    Object.assign(existing, data);
    showFormMessage(`Request REQ-${editingId} updated.`);
    stopEditing();
  } else {
    const newRequest = {
      id: nextId(),
      ...data,
      status: "New",
      createdAt: new Date().toISOString(),
    };
    requests.push(newRequest);
    showFormMessage(`Request REQ-${newRequest.id} submitted.`);
    form.reset();
    prioritySelect.value = "Medium";
  }

  saveRequests(requests);
  renderList();

  // Clear the confirmation after a few seconds so it doesn't linger forever.
  clearTimeout(handleFormSubmit._timer);
  handleFormSubmit._timer = setTimeout(() => showFormMessage(""), 4000);
}

function startEditing(id) {
  const request = requests.find((r) => r.id === id);
  if (!request) return;

  editingId = id;
  nameInput.value = request.name;
  emailInput.value = request.email;
  productSelect.value = request.product;
  typeSelect.value = request.type;
  prioritySelect.value = request.priority;
  messageInput.value = request.message;

  clearFieldErrors();
  formHeadingText.textContent = `Editing REQ-${id}`;
  submitBtn.textContent = "Update request";
  cancelEditBtn.classList.remove("hidden");
  showFormMessage("");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  nameInput.focus();
}

function stopEditing() {
  editingId = null;
  form.reset();
  prioritySelect.value = "Medium";
  clearFieldErrors();
  formHeadingText.textContent = "New request";
  submitBtn.textContent = "Submit request";
  cancelEditBtn.classList.add("hidden");
}

function handleStatusChange(id, newStatus) {
  const request = requests.find((r) => r.id === id);
  if (!request) return;
  request.status = newStatus;
  saveRequests(requests);
  renderList();
}

function handleDelete(id) {
  const request = requests.find((r) => r.id === id);
  if (!request) return;
  const confirmed = confirm(`Delete request REQ-${id} from ${request.name}? This cannot be undone.`);
  if (!confirmed) return;

  requests = requests.filter((r) => r.id !== id);
  if (editingId === id) stopEditing();
  saveRequests(requests);
  renderList();
}

function handleClearAll() {
  if (requests.length === 0) return;
  const confirmed = confirm("Delete ALL requests? This cannot be undone.");
  if (!confirmed) return;

  requests = [];
  stopEditing();
  saveRequests(requests);
  renderList();
}

function handleResetFilters() {
  searchInput.value = "";
  filterStatus.value = "";
  filterType.value = "";
  filterPriority.value = "";
  filterProduct.value = "";
  renderList();
}

/* ===================== 6. INIT ===================== */

function init() {
  populateSelectOptions();
  requests = loadRequests();
  renderList();

  form.addEventListener("submit", handleFormSubmit);
  cancelEditBtn.addEventListener("click", stopEditing);
  clearAllBtn.addEventListener("click", handleClearAll);
  resetFiltersBtn.addEventListener("click", handleResetFilters);

  [searchInput, filterStatus, filterType, filterPriority, filterProduct].forEach((el) =>
    el.addEventListener("input", renderList)
  );
}

document.addEventListener("DOMContentLoaded", init);
