// Order and names of the categories. The keys must match CATEGORIES in models.py.
const CATEGORIES = {
  food: "Essen",
  housing: "Wohnen",
  transport: "Verkehr",
  leisure: "Freizeit",
  other: "Anderes",
};

const $ = (id) => document.getElementById(id);
const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD in local time
const money = (value) =>
  Number(value).toLocaleString("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let entries = [];
let month = today().slice(0, 7); // the month on screen, e.g. "2026-12"

// All requests go through here, so every error is handled the same way.
async function api(path, options) {
  const response = await fetch(path, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// Runs an action and shows a message if it fails.
async function attempt(action, failure) {
  $("message").textContent = "";
  try {
    await action();
  } catch (error) {
    console.error(error);
    $("message").textContent = `${failure} Bitte versuche es noch einmal.`;
  }
}

async function load() {
  const requested = month;
  const [expenses, summary] = await Promise.all([
    api(`/api/expenses?month=${requested}`),
    api(`/api/expenses/summary?month=${requested}`),
  ]);
  if (requested !== month) return; // the user has already moved to another month
  showTotal(summary.total);
  showCategories(summary.by_category);
  showChart(expenses);
  entries = expenses;
  showExpenses();
}

function showTotal(total) {
  const [francs, cents] = money(total).split(".");
  $("total").textContent = francs;
  $("cents").textContent = `.${cents}`;
  $("total").parentElement.classList.toggle("long", francs.length > 6);
  $("month").textContent = new Date(`${month}-01T00:00`).toLocaleDateString("de-CH", {
    month: "long",
    year: "numeric",
  });
}

function showCategories(totals) {
  const total = Object.values(totals).reduce((sum, amount) => sum + Number(amount), 0);
  $("categories").replaceChildren(
    ...Object.entries(CATEGORIES).map(([key, name]) => {
      const amount = Number(totals[key] ?? 0);
      const item = document.createElement("li");
      item.style.setProperty("--color", `var(--${key})`);
      const track = document.createElement("div");
      track.className = "track";
      const bar = document.createElement("i");
      bar.style.width = total ? `${100 * amount / total}%` : "0";
      track.append(bar);
      item.append(categoryDot(), textElement("span", name), track, textElement("b", money(amount)));
      return item;
    }),
  );
}

function categoryDot() {
  const dot = document.createElement("i");
  dot.className = "dot";
  return dot;
}

function showExpenses() {
  const filter = $("filter").value;
  const rows = entries.filter(row => !filter || row.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  $("empty").hidden = rows.length > 0;
  $("empty").textContent = entries.length ? "Keine Ausgaben in dieser Kategorie." :
    "Noch keine Ausgaben in diesem Monat. Erfasse deine erste Ausgabe oben.";
  $("expenses").replaceChildren(
    ...rows.map(expense => {
      const item = document.createElement("li");
      item.style.setProperty("--color", `var(--${expense.category})`);
      const day = textElement("span", new Date(expense.date + "T00:00").toLocaleDateString(
        "de-CH", {day:"numeric", month:"short", year:"numeric"}));
      day.className = "date";
      const remove = document.createElement("button");
      remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
      remove.setAttribute("aria-label", `${CATEGORIES[expense.category]}, CHF ${expense.amount} löschen`);
      remove.addEventListener("click", () => deleteExpense(expense));
      item.append(day, categoryDot(), textElement("span", CATEGORIES[expense.category]),
        textElement("b", "CHF " + money(expense.amount)), remove);
      return item;
    }),
  );
}

// One ray per day of the month. Its length shows the amount, its colors the categories.
// The length uses a square root, otherwise the rent would shrink all other days to dots.
function showChart(expenses) {
  const [year, monthNumber] = month.split("-").map(Number);
  const days = new Date(year, monthNumber, 0).getDate();
  const totals = Array.from({ length: days }, () => ({}));
  for (const { date, category, amount } of expenses) {
    const day = totals[Number(date.slice(8)) - 1];
    day[category] = (day[category] ?? 0) + Number(amount);
  }
  const sum = (day) => Object.values(day).reduce((a, b) => a + b, 0);
  const highest = Math.max(...totals.map(sum));
  const inner = 48;
  const length = 90;

  const parts = [];
  totals.forEach((day, index) => {
    const angle = (index / days) * 360;
    parts.push(ray(angle, inner, inner + length, "tick"));
    const total = sum(day);
    const rayLength = Math.sqrt(total / highest) * length;
    let start = inner;
    for (const key of Object.keys(CATEGORIES)) {
      if (!day[key]) continue;
      const end = start + (day[key] / total) * rayLength;
      const line = ray(angle, start, end);
      line.style.stroke = `var(--${key})`;
      parts.push(line);
      start = end;
    }
    if (index % 5 === 0 && index < days - 2) {
      const radians = (angle * Math.PI) / 180;
      const radius = inner + length + 12;
      parts.push(label(index + 1, Math.sin(radians) * radius, 3.5 - Math.cos(radians) * radius, "day"));
    }
  });
  const active = totals.filter(day => sum(day) > 0).length;
  $("count").textContent = expenses.length === 1 ? "1 Ausgabe" : `${expenses.length} Ausgaben`;
  parts.push(label(active, 0, 2));
  parts.push(label(active === 1 ? "Tag" : "Tage", 0, 21, "caption"));
  $("chart").setAttribute("title", "Ein Strahl pro Tag. Die Länge zeigt die Tagesausgaben auf einer Wurzelskala.");
  $("chart").replaceChildren(...parts);
  $("chart").setAttribute("aria-label", `Ausgaben pro Tag, ${expenses.length} in diesem Monat`);
}

function svgElement(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function ray(angle, from, to, className = "") {
  return svgElement("line", { y1: -from, y2: -to, transform: `rotate(${angle})`, class: className });
}

function label(text, x, y, className = "") {
  const element = svgElement("text", { x, y, class: className });
  element.textContent = text;
  return element;
}

// textContent never runs HTML, so user input cannot inject code (XSS).
function textElement(name, text) {
  const element = document.createElement(name);
  element.textContent = text;
  return element;
}

async function saveExpense(event) {
  event.preventDefault();
  const button = event.submitter;
  button.disabled = true;
  await attempt(async () => {
    const expense = { amount: $("amount").value, category: $("category").value, date: $("date").value };
    await api("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expense),
    });
    $("amount").value = "";
    $("filter").value = "";
    month = expense.date.slice(0, 7);
    await load();
  }, "Die Ausgabe konnte nicht gespeichert werden.");
  button.disabled = false;
}

function deleteExpense(expense) {
  if (!confirm(`${CATEGORIES[expense.category]}, CHF ${expense.amount} löschen?`)) return;
  attempt(async () => {
    await api(`/api/expenses/${expense.id}`, { method: "DELETE" });
    await load();
  }, "Die Ausgabe konnte nicht gelöscht werden.");
}

function changeMonth(step) {
  const [year, monthNumber] = month.split("-").map(Number);
  month = new Date(year, monthNumber - 1 + step, 1).toLocaleDateString("sv-SE").slice(0, 7);
  $("date").value = month === today().slice(0, 7) ? today() : month + "-01";
  attempt(load, "Die Ausgaben konnten nicht geladen werden.");
}

for (const [key, name] of Object.entries(CATEGORIES)) {
  $("category").add(new Option(name, key));
  $("filter").add(new Option(name, key));
}
$("filter").addEventListener("change", showExpenses);
$("date").value = today();
$("expense-form").addEventListener("submit", saveExpense);
$("previous").addEventListener("click", () => changeMonth(-1));
$("next").addEventListener("click", () => changeMonth(1));
attempt(load, "Die Ausgaben konnten nicht geladen werden.");
