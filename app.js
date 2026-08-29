import { compileBook, makeMethod, methodToMarkdown, slugify, validateMethod } from "./core.js";
import { SEED_METHODS } from "./seed-methods.js";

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

let generatedMethod = null;
let methods = loadMethods();

function escapeHtml(value = "") {
  return value.replace(/[&<>'"]/g, (character) => ({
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

function persistMethods() {
  const custom = methods.filter((method) => method.status !== "seed");
  localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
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
    <ol class="step-list">
      ${method.steps.map((step) => `<li><strong>${escapeHtml(step.name)}</strong><p>${escapeHtml(step.instruction)}</p></li>`).join("")}
    </ol>
    <div class="preview-actions">
      <button class="copy-method" type="button">Copy</button>
      <button class="save-method" type="button">Save to library</button>
    </div>`;

  preview.querySelector(".copy-method").addEventListener("click", () => copyText(methodToMarkdown(method)));
  preview.querySelector(".save-method").addEventListener("click", saveGeneratedMethod);
}

function saveGeneratedMethod() {
  if (!generatedMethod) return;
  const existingIndex = methods.findIndex((method) => method.id === generatedMethod.id);
  if (existingIndex >= 0) methods[existingIndex] = generatedMethod;
  else methods.push(generatedMethod);
  generatedMethod = { ...generatedMethod, status: "saved" };
  methods = methods.map((method) => method.id === generatedMethod.id ? generatedMethod : method);
  persistMethods();
  renderLibrary();
  showToast("Method saved in this browser");
}

function methodCard(method, index) {
  const removable = method.status !== "seed";
  return `
    <article class="method-card" data-id="${escapeHtml(method.id)}">
      <p class="method-label">${String(index + 1).padStart(2, "0")} / ${escapeHtml(method.status)}</p>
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
    methods = methods.filter((method) => method.id !== card.dataset.id);
    persistMethods();
    renderLibrary();
    showToast("Method removed");
  }));
  renderCompilerOptions();
}

function openMethod(method) {
  dialogContent.innerHTML = `
    <p class="method-label">${escapeHtml(method.status)} method</p>
    <h2>${escapeHtml(method.name)}</h2>
    <p class="dialog-promise">${escapeHtml(method.promise)}</p>
    <div class="method-meta">
      <div><small>Use it when</small>${escapeHtml(method.context)}</div>
      <div><small>Rhythm</small>${escapeHtml(method.cadence)}</div>
      <div><small>It works on</small>${escapeHtml(method.friction)}</div>
      <div><small>Evidence</small>${escapeHtml(method.signal)}</div>
    </div>
    <ol class="dialog-steps">
      ${method.steps.map((step, index) => `<li><h3>${index + 1}. ${escapeHtml(step.name)}</h3><p>${escapeHtml(step.instruction)}</p><p><em>${escapeHtml(step.question)}</em></p></li>`).join("")}
    </ol>
    <p><strong>Boundary:</strong> ${escapeHtml(method.constraints)}</p>`;
  dialog.showModal();
}

function renderCompilerOptions() {
  const selected = new Set([...compilerMethods.querySelectorAll("input:checked")].map((input) => input.value));
  compilerMethods.innerHTML = methods.map((method, index) => `
    <label><input type="checkbox" value="${escapeHtml(method.id)}" ${(selected.has(method.id) || (selected.size === 0 && index < 3)) ? "checked" : ""} /><span>${escapeHtml(method.name)}</span></label>`).join("");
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
  generatedMethod = makeMethod(values);
  renderPreview(generatedMethod);
});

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
    const imported = (Array.isArray(data) ? data : data.methods).filter(validateMethod);
    const byId = new Map(methods.map((method) => [method.id, method]));
    imported.forEach((method) => byId.set(method.id, method));
    methods = [...byId.values()];
    persistMethods();
    renderLibrary();
    showToast(`${imported.length} methods imported`);
  } catch {
    showToast("That file is not a valid library");
  }
  event.target.value = "";
});

const themeButton = document.querySelector("#theme-toggle");
const savedTheme = localStorage.getItem(THEME_KEY);
if (savedTheme === "light") document.body.classList.add("light");
themeButton.textContent = document.body.classList.contains("light") ? "Dark" : "Light";
themeButton.addEventListener("click", () => {
  document.body.classList.toggle("light");
  const theme = document.body.classList.contains("light") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, theme);
  themeButton.textContent = theme === "light" ? "Dark" : "Light";
});

renderLibrary();
