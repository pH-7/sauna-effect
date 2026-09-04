import { compileBook, makeConnectionMethod, makeMethod, methodToMarkdown, parseLibrary, slugify, validateMethod } from "./core.js";
import { SEED_METHODS } from "./seed-methods.js";
import { CONNECTIONS } from "./connections.js";

const STORAGE_KEY = "sauna-effect:methods:v1";
const THEME_KEY = "sauna-effect:theme";

const form = document.querySelector("#method-form");
const preview = document.querySelector("#method-preview");
const previewEmpty = document.querySelector("#preview-empty");
const grid = document.querySelector("#method-grid");
const methodCount = document.querySelector("#method-count");
const compilerMethods = document.querySelector("#compiler-methods");
const dialog = document.querySelector("#method-dialog");
const dialogContent = document.querySelector("#dialog-content");
const toast = document.querySelector("#toast");
const bookTitle = document.querySelector("#book-title");
const bookSubtitle = document.querySelector("#book-subtitle");
const coverTitle = document.querySelector("#cover-title");
const coverCount = document.querySelector("#cover-count");
const connectionFields = document.querySelector("#connection-fields");
const connectionSelect = document.querySelector("#connection-select");
const connectionEditor = document.querySelector("#connection-editor");
const connectionExample = document.querySelector("#connection-example");
const connectionKeys = ["source", "target", "mechanism", "limit", "action", "stopRule"];
const connectionDrafts = new Map();
let currentConnectionId = CONNECTIONS[0].id;
let compilerInitialized = false;

let generatedMethod = null;
let methods = loadMethods();

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character]);
}

function loadMethods() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const custom = Array.isArray(saved) ? saved.filter(validateMethod) : [];
    const customIds = new Set(custom.map((method) => method.id));
    return [...SEED_METHODS.filter((method) => !customIds.has(method.id)), ...custom];
  } catch {
    return [...SEED_METHODS];
  }
}

function persistMethods(nextMethods) {
  try {
    const custom = nextMethods.filter((method) => method.status !== "seed");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    methods = nextMethods;
    return true;
  } catch {
    showToast("Storage is unavailable or full. Nothing was saved; copy your draft as Markdown.");
    return false;
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function renderPreview(method) {
  previewEmpty.hidden = true;
  preview.hidden = false;
  preview.innerHTML = `
    <p class="method-label">Draft / ${escapeHtml(method.cadence)}</p>
    <h3>${escapeHtml(method.name)}</h3>
    <p class="promise">${escapeHtml(method.promise)}</p>
    ${renderConnection(method.connection)}
    <ol class="step-list">
      ${method.steps.map((step) => `<li><strong>${escapeHtml(step.name)}</strong><p>${escapeHtml(step.instruction)}</p></li>`).join("")}
    </ol>
    <p class="preview-evidence"><strong>Evidence to look for:</strong> ${escapeHtml(method.signal)}</p>
    <div class="preview-actions">
      <button class="copy-method" type="button">Copy</button>
      <button class="save-method" type="button">Save to library</button>
    </div>`;

  preview.querySelector(".copy-method").addEventListener("click", () => copyText(methodToMarkdown(method)));
  preview.querySelector(".save-method").addEventListener("click", saveGeneratedMethod);
}

function saveGeneratedMethod() {
  if (!generatedMethod) return;
  const saved = { ...generatedMethod, status: "saved" };
  const nextMethods = methods.some((method) => method.id === saved.id)
    ? methods.map((method) => method.id === saved.id ? saved : method)
    : [...methods, saved];
  if (!persistMethods(nextMethods)) return;
  generatedMethod = saved;
  renderLibrary();
  showToast("Method saved in this browser");
}

function renderConnection(connection) {
  if (!connection) return "";
  return `<section class="connection-note" aria-label="Unexpected connection">
    <p class="connection-pair">${escapeHtml(connection.source)} ↔ ${escapeHtml(connection.target)}</p>
    <dl>
      <dt>Shared mechanism</dt><dd>${escapeHtml(connection.mechanism)}</dd>
      <dt>Where it breaks</dt><dd>${escapeHtml(connection.limit)}</dd>
      <dt>Stop or revise when</dt><dd>${escapeHtml(connection.stopRule)}</dd>
    </dl>
    <p class="connection-caveat">An analogy is a prompt to test, not evidence of a correlation or a proven method.</p>
  </section>`;
}

function methodCard(method, index) {
  const removable = method.status !== "seed";
  return `
    <article class="method-card" data-id="${escapeHtml(method.id)}">
      <p class="method-label">${String(index + 1).padStart(2, "0")} / ${escapeHtml(method.status)}${method.connection ? " / connection" : ""}</p>
      <h3>${escapeHtml(method.name)}</h3>
      <p>${escapeHtml(method.promise)}</p>
      <footer>
        <span>${escapeHtml(method.cadence)}</span>
        <span class="card-actions">
          <button class="open-card" type="button" aria-label="Open ${escapeHtml(method.name)}">Read ↗</button>
          ${removable ? `<button class="delete-card" type="button" aria-label="Delete ${escapeHtml(method.name)}">×</button>` : ""}
        </span>
      </footer>
    </article>`;
}

function renderLibrary() {
  methodCount.textContent = methods.length;
  grid.innerHTML = methods.map(methodCard).join("");
  grid.querySelectorAll(".open-card").forEach((button) => button.addEventListener("click", () => {
    const id = button.closest(".method-card").dataset.id;
    openMethod(methods.find((method) => method.id === id));
  }));
  grid.querySelectorAll(".delete-card").forEach((button) => button.addEventListener("click", () => {
    const card = button.closest(".method-card");
    if (!persistMethods(methods.filter((method) => method.id !== card.dataset.id))) return;
    renderLibrary();
    showToast("Method removed");
  }));
  renderCompilerOptions();
}

function openMethod(method) {
  dialogContent.innerHTML = `
    <p class="method-label">${escapeHtml(method.status)} method</p>
    <h2 id="dialog-method-title">${escapeHtml(method.name)}</h2>
    <p class="dialog-promise">${escapeHtml(method.promise)}</p>
    <div class="method-meta">
      <div><small>Use it when</small>${escapeHtml(method.context)}</div>
      <div><small>Rhythm</small>${escapeHtml(method.cadence)}</div>
      <div><small>It works on</small>${escapeHtml(method.friction)}</div>
      <div><small>Evidence</small>${escapeHtml(method.signal)}</div>
    </div>
    ${renderConnection(method.connection)}
    <ol class="dialog-steps">
      ${method.steps.map((step, index) => `<li><h3>${index + 1}. ${escapeHtml(step.name)}</h3><p>${escapeHtml(step.instruction)}</p><p><em>${escapeHtml(step.question)}</em></p></li>`).join("")}
    </ol>
    <p><strong>Boundary:</strong> ${escapeHtml(method.constraints)}</p>`;
  dialog.showModal();
}

function renderCompilerOptions() {
  const selected = new Set([...compilerMethods.querySelectorAll("input:checked")].map((input) => input.value));
  compilerMethods.innerHTML = methods.map((method, index) => `
    <label><input type="checkbox" value="${escapeHtml(method.id)}" ${(selected.has(method.id) || (!compilerInitialized && index < 3)) ? "checked" : ""} /><span>${escapeHtml(method.name)}</span></label>`).join("");
  compilerInitialized = true;
  compilerMethods.querySelectorAll("input").forEach((input) => input.addEventListener("change", updateCover));
  updateCover();
}

function selectedMethods() {
  const ids = new Set([...compilerMethods.querySelectorAll("input:checked")].map((input) => input.value));
  return methods.filter((method) => ids.has(method.id));
}

function currentBook() {
  return compileBook({ title: bookTitle.value, subtitle: bookSubtitle.value, methods: selectedMethods() });
}

function updateCover() {
  const words = (bookTitle.value.trim() || "A Book of Methods").split(/\s+/);
  const midpoint = Math.ceil(words.length / 2);
  coverTitle.innerHTML = `${escapeHtml(words.slice(0, midpoint).join(" "))}<br />${escapeHtml(words.slice(midpoint).join(" "))}`;
  coverCount.textContent = `${String(selectedMethods().length).padStart(2, "0")} forms for becoming`;
}

function download(content, filename, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function copyText(content) {
  try {
    await navigator.clipboard.writeText(content);
    showToast("Copied to clipboard");
  } catch {
    showToast("Clipboard access was unavailable");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  try {
    generatedMethod = values.startingPoint === "connection"
      ? makeConnectionMethod({ ...values, connection: readConnectionFields() })
      : makeMethod(values);
    renderPreview(generatedMethod);
    showToast("Draft ready below or alongside the form. Review it before saving.");
  } catch (error) {
    showToast(error.message);
  }
});

function readConnectionFields() {
  return Object.fromEntries(connectionKeys.map((key) => [key, form.elements.namedItem(key).value]));
}

function updateConnectionSummary() {
  const connection = readConnectionFields();
  document.querySelector("#connection-pair").textContent = `${connection.source || "One thing"} ↔ ${connection.target || "Another thing"}`;
  document.querySelector("#connection-mechanism").textContent = connection.mechanism || "Describe a shared mechanism. Similarity alone is not an explanation.";
  document.querySelector("#connection-limit").textContent = connection.limit || "Name a difference that could mislead you.";
}

function loadConnection(id) {
  const connection = connectionDrafts.get(id) || CONNECTIONS.find((item) => item.id === id) || {};
  connectionKeys.forEach((key) => { form.elements.namedItem(key).value = connection[key] || ""; });
  connectionEditor.open = id === "custom";
  connectionExample.disabled = id === "custom";
  currentConnectionId = id;
  updateConnectionSummary();
}

function clearPreview() {
  generatedMethod = null;
  preview.hidden = true;
  preview.innerHTML = "";
  previewEmpty.hidden = false;
}

connectionSelect.innerHTML = `${CONNECTIONS.map((connection) => `<option value="${connection.id}">${escapeHtml(connection.source)} ↔ ${escapeHtml(connection.target)}</option>`).join("")}<option value="custom">Write my own connection</option>`;
loadConnection(currentConnectionId);
connectionSelect.addEventListener("change", () => {
  connectionDrafts.set(currentConnectionId, readConnectionFields());
  loadConnection(connectionSelect.value);
});
form.querySelectorAll('[name="startingPoint"]').forEach((radio) => radio.addEventListener("change", () => {
  const isConnection = radio.value === "connection";
  connectionFields.hidden = !isConnection;
  connectionFields.disabled = !isConnection;
  form.elements.namedItem("signal").required = isConnection;
}));
connectionExample.addEventListener("click", () => {
  const example = CONNECTIONS.find((connection) => connection.id === currentConnectionId)?.example;
  if (!example) return;
  let count = 0;
  Object.entries(example).forEach(([key, value]) => {
    const field = form.elements.namedItem(key);
    if (!field.value.trim()) { field.value = value; count += 1; }
  });
  clearPreview();
  showToast(count ? "Empty fields filled. Review the example against your own situation." : "Your existing fields were kept. Clear a field to use its example.");
});
form.addEventListener("input", () => { clearPreview(); updateConnectionSummary(); });
form.addEventListener("change", clearPreview);
// Reveal invalid custom fields before native validation tries to focus them.
connectionFields.addEventListener("invalid", () => { connectionEditor.open = true; }, true);

document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });

document.querySelector("#compile-button").addEventListener("click", () => {
  const selected = selectedMethods();
  if (!selected.length) return showToast("Choose at least one method");
  download(currentBook(), `${slugify(bookTitle.value)}.md`, "text/markdown");
  showToast("Book downloaded as Markdown");
});
document.querySelector("#copy-book-button").addEventListener("click", () => {
  if (!selectedMethods().length) return showToast("Choose at least one method");
  copyText(currentBook());
});
bookTitle.addEventListener("input", updateCover);

document.querySelector("#export-library-button").addEventListener("click", () => {
  download(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), methods }, null, 2), "sauna-effect-library.json", "application/json");
});
document.querySelector("#import-button").addEventListener("click", () => document.querySelector("#import-input").click());
document.querySelector("#import-input").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const imported = parseLibrary(data);
    const byId = new Map(methods.map((method) => [method.id, method]));
    imported.forEach((method) => byId.set(method.id, method));
    if (!persistMethods([...byId.values()])) return;
    renderLibrary();
    showToast(`${imported.length} methods imported`);
  } catch {
    showToast("That file is not a complete v1 library. Nothing was imported.");
  } finally {
    event.target.value = "";
  }
});

const themeButton = document.querySelector("#theme-toggle");
let savedTheme;
try { savedTheme = localStorage.getItem(THEME_KEY); } catch { /* The app still works without storage. */ }
if (savedTheme === "light") document.body.classList.add("light");
themeButton.textContent = document.body.classList.contains("light") ? "Dark" : "Light";
themeButton.addEventListener("click", () => {
  document.body.classList.toggle("light");
  const theme = document.body.classList.contains("light") ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, theme); } catch { showToast("Theme changed for this session; browser storage is unavailable."); }
  themeButton.textContent = theme === "light" ? "Dark" : "Light";
});

renderLibrary();
