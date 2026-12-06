"use strict";

const icons = {
  radar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="m12 12 7-7"/><circle cx="12" cy="12" r=".7"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  compare: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14m-5-9h2m-2 4h2m6-4h2m-2 4h2"/>',
  device: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
  flask: '<path d="M9 3h6m-5 0v7l-6 9a1 1 0 0 0 .8 1.5h14.4A1 1 0 0 0 20 19l-6-9V3M7 15h10"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2.4 7m-2.4-7V5m0 6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const byId = id => document.getElementById(id);
const catalog = new Map(tenders.map(tender => [tender.id, tender]));
const categories = { web: "Desarrollo web", software: "Software", ia: "Inteligencia artificial" };
const labels = { explorar: "Explorar", guardadas: "Guardadas", comparar: "Comparar" };
const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" });
const time = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
const storageKey = "radar-licitaciones.guardadas.v1";
const day = 24 * 60 * 60 * 1000;
const week = 7 * day;
const filterIds = ["query", "category", "budget", "deadline"];
const comparison = new Set();
const detail = byId("detail");
let saved = readSaved();
let activeView;
let detailOpener;
let currentTender;
let noticeTimer;

document.querySelectorAll("[data-icon]").forEach(node => { node.innerHTML = icon(node.dataset.icon); });

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function readSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return new Set(Array.isArray(data) ? data.filter(id => catalog.has(id)) : []);
  } catch {
    return new Set();
  }
}

function announce(message) {
  const notice = byId("notice");
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, 4200);
}

function deadlineState(tender) {
  const remaining = new Date(tender.close) - demoReference;
  if (remaining <= 0) return "closed";
  return remaining <= week ? "soon" : "open";
}

function matchesDeadline(tender, filter) {
  const status = deadlineState(tender);
  return !filter || status === filter || (filter === "open" && status === "soon");
}

function byClosing(first, second) {
  const firstClosed = deadlineState(first) === "closed";
  const secondClosed = deadlineState(second) === "closed";
  return Number(firstClosed) - Number(secondClosed) || new Date(first.close) - new Date(second.close);
}

function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function filteredTenders() {
  const words = normalize(byId("query").value.trim()).split(/\s+/).filter(Boolean);
  const category = byId("category").value;
  const budget = byId("budget").value;
  const deadline = byId("deadline").value;
  const ranges = { low: [0, 25000], middle: [25000, 50000], high: [50000, 70000] };
  const [minimum, maximum] = ranges[budget] ?? [0, 70000];
  const sorts = { closing: byClosing, high: (a, b) => b.budget - a.budget, low: (a, b) => a.budget - b.budget };

  return tenders.filter(tender => {
    const searchable = normalize([tender.title, tender.issuer, tender.id, categories[tender.category], tender.object].join(" "));
    return tender.budget >= minimum && tender.budget < maximum &&
      (!category || category === tender.category) && matchesDeadline(tender, deadline) &&
      words.every(word => searchable.includes(word));
  }).sort(sorts[byId("sort").value]);
}

function categoryTag(tender) {
  const label = tender.category === "ia" ? "IA" : categories[tender.category];
  return `<span class="tag tag-${tender.category}">${label}</span>`;
}

function closingDate(tender, includeTime = false) {
  const closes = new Date(tender.close);
  const hour = includeTime ? ` · ${time.format(closes)} (hora peninsular)` : "";
  return `<time class="closing-date" datetime="${tender.close}">${date.format(closes)}${hour}</time>`;
}

function deadlineNote(tender) {
  const status = deadlineState(tender);
  if (status === "closed") return '<small class="deadline-note closed">Cerrada</small>';
  if (status === "soon") {
    const remaining = (Date.parse(tender.close.slice(0, 10)) - Date.parse(demoDate)) / day;
    if (remaining === 0) return '<small class="deadline-note soon">Cierra hoy</small>';
    if (remaining === 1) return '<small class="deadline-note soon">Cierra mañana</small>';
    return `<small class="deadline-note soon">En ${remaining} días</small>`;
  }
  return "";
}

function detailButton(tender) {
  return `<button class="title-button" type="button" data-action="detail" data-id="${tender.id}">${escapeText(tender.title)}</button>`;
}

function saveButton(tender, expanded = false) {
  const selected = saved.has(tender.id);
  const action = selected ? "Quitar de guardadas" : "Guardar";
  const label = `${action} ${tender.title}`;

  return `<button type="button" class="${expanded ? "button button-secondary" : "icon-button"}" data-action="save" data-id="${tender.id}" aria-label="${escapeText(label)}" title="${escapeText(action)}" aria-pressed="${selected}">${icon("bookmark")}${expanded ? action : ""}</button>`;
}

function row(tender) {
  const selected = comparison.has(tender.id);

  return `<tr role="row" data-compared="${selected}">
    <td class="select-cell" role="cell"><label class="compare-input"><input type="checkbox" data-compare="${tender.id}" aria-label="Comparar ${escapeText(tender.title)}"${selected ? " checked" : ""}></label></td>
    <td class="title-cell" role="cell">${detailButton(tender)}<small class="issuer">${escapeText(tender.issuer)}</small></td>
    <td class="category-cell" role="cell">${categoryTag(tender)}</td>
    <td class="budget-cell" role="cell"><span class="amount">${money.format(tender.budget)}</span><small class="mobile-budget-label" aria-hidden="true"> sin IVA</small></td>
    <td class="date-cell" role="cell">${closingDate(tender)}${deadlineNote(tender)}</td>
    <td class="save-cell" role="cell">${saveButton(tender)}</td>
  </tr>`;
}

function catalogTable(items, label) {
  return `<table class="catalog-table" role="table" aria-label="${label}">
    <thead role="rowgroup"><tr role="row">
      <th class="select-cell" scope="col" role="columnheader">Comparar</th>
      <th scope="col" role="columnheader">Licitación</th>
      <th scope="col" role="columnheader">Categoría</th>
      <th class="budget-cell" scope="col" role="columnheader">Sin IVA</th>
      <th scope="col" role="columnheader">Cierre</th>
      <th class="save-cell" scope="col" role="columnheader">Guardar</th>
    </tr></thead>
    <tbody role="rowgroup">${items.map(row).join("")}</tbody>
  </table>`;
}

function empty(symbol, title, description, action) {
  return `<div class="empty">
    <span class="metric-icon">${icon(symbol)}</span><h3>${title}</h3><p>${description}</p>${action}
  </div>`;
}

function setCount(id, count) {
  const element = byId(id);
  element.textContent = count;
  element.hidden = count === 0;
}

function renderExplore() {
  const items = filteredTenders();
  byId("result-count").textContent = `${items.length} de ${tenders.length} expedientes de demostración`;
  byId("explore-results").innerHTML = items.length
    ? catalogTable(items, "Catálogo de demostración")
    : empty("search", "Sin resultados", "Prueba con otros términos o amplía los filtros.", '<button type="button" class="button button-secondary" data-action="reset">Limpiar filtros</button>');
  byId("reset-filters").disabled = !filterIds.some(id => byId(id).value);
  document.querySelectorAll("[data-deadline-filter]").forEach(button => {
    const active = byId("deadline").value === button.dataset.deadlineFilter;
    button.dataset.active = active;
    button.setAttribute("aria-pressed", active);
  });
}

function renderSaved() {
  const items = [...saved].map(id => catalog.get(id)).sort(byClosing);
  byId("saved-summary").textContent = items.length === 1 ? "1 expediente guardado" : `${items.length} expedientes guardados`;
  byId("saved-results").innerHTML = items.length
    ? catalogTable(items, "Licitaciones guardadas")
    : empty("bookmark", "Tu selección está vacía", "Pulsa el marcador de una licitación para guardarla aquí.", '<a href="#explorar" class="button button-secondary">Explorar catálogo</a>');
}

function payment(tender) {
  return tender.payment ? escapeText(tender.payment) : '<span class="pending">Pendiente de confirmar en el pliego de ejemplo.</span>';
}

function criteria(tender) {
  if (!tender.criteria) return '<span class="pending">Baremo pendiente de confirmar en el pliego de ejemplo.</span>';
  return `<ul class="criteria">${tender.criteria.map(([name, points]) => `<li><span>${escapeText(name)}</span><b>${points} pt</b></li>`).join("")}</ul>`;
}

function renderComparison() {
  const items = [...comparison].map(id => catalog.get(id));
  const result = byId("comparison-results");
  byId("clear-compare").hidden = !items.length;
  byId("comparison-summary").textContent = `${items.length} de 3 expedientes seleccionados`;

  if (items.length < 2) {
    const title = items.length ? "Selecciona un expediente más" : "Selecciona expedientes para comparar";
    const description = items.length ? `Ya has marcado «${escapeText(items[0].title)}».` : "Marca la casilla de dos o tres licitaciones del catálogo.";
    result.innerHTML = empty("compare", title, description, '<a href="#explorar" class="button button-secondary">Volver al catálogo</a>');
    return;
  }

  const rows = [
    ["Objeto", tender => escapeText(tender.object)],
    ["Presupuesto", tender => `<span class="amount">${money.format(tender.budget)} sin IVA</span><br>${money.format(tender.budget * 1.21)} con IVA`],
    ["Pago y duración", tender => `<strong>${escapeText(tender.duration)}</strong><br>${payment(tender)}`],
    ["Baremo", criteria],
    ["Fecha de cierre", tender => `${closingDate(tender, true)}${deadlineNote(tender)}`]
  ];
  const headers = items.map(tender => `<th scope="col">
    <div class="compare-card-heading">${detailButton(tender)}
      <button type="button" class="icon-button" data-action="remove-compare" data-id="${tender.id}" aria-label="Quitar ${escapeText(tender.title)} del comparador" title="Quitar del comparador">${icon("close")}</button>
    </div><small class="issuer">${escapeText(tender.issuer)}</small>${categoryTag(tender)}
  </th>`).join("");
  const cells = rows.map(([label, content]) => `<tr><th scope="row">${label}</th>${items.map(tender => `<td>${content(tender)}</td>`).join("")}</tr>`).join("");

  result.innerHTML = `<p class="comparison-hint">Desplaza la tabla para ver todas las columnas.</p>
    <div class="comparison-scroll" tabindex="0" role="region" aria-label="Tabla comparativa desplazable">
      <table class="compare-table" aria-label="Comparación de expedientes de demostración">
        <thead><tr><th scope="col">Criterio</th>${headers}</tr></thead><tbody>${cells}</tbody>
      </table>
    </div>`;
}

function renderStatus() {
  setCount("saved-count", saved.size);
  setCount("compare-count", comparison.size);
  setCount("compare-action-count", comparison.size);
  byId("metric-open").textContent = tenders.filter(tender => matchesDeadline(tender, "open")).length;
  byId("metric-soon").textContent = tenders.filter(tender => matchesDeadline(tender, "soon")).length;
  byId("metric-saved").textContent = saved.size;
}

function renderDetail() {
  const tender = currentTender;
  const compared = comparison.has(tender.id);
  byId("detail-content").innerHTML = `
    <p class="detail-kicker"><span class="inline-demo">Demostración</span> ${tender.id}</p>
    <h2 id="detail-title">${escapeText(tender.title)}</h2>
    <p class="detail-issuer">${escapeText(tender.issuer)}</p>${categoryTag(tender)}
    <div class="detail-fields">
      <section><h3>Objeto</h3><p>${escapeText(tender.object)}</p></section>
      <section><h3>Presupuesto y forma de pago</h3><dl class="finances">
        <div><dt>Sin IVA</dt><dd>${money.format(tender.budget)}</dd></div>
        <div><dt>Con IVA</dt><dd>${money.format(tender.budget * 1.21)}</dd></div>
        <div><dt>Duración</dt><dd>${escapeText(tender.duration)}</dd></div>
      </dl><p>${payment(tender)}</p></section>
      <section><h3>Baremo de adjudicación</h3>${criteria(tender)}</section>
      <section><h3>Fecha de cierre</h3>${closingDate(tender, true)}${deadlineNote(tender)}</section>
    </div>
    <div class="dialog-actions">
      ${saveButton(tender, true)}
      <button class="button button-secondary" type="button" data-action="toggle-compare" data-id="${tender.id}" aria-pressed="${compared}">${icon("compare")}${compared ? "Quitar del comparador" : "Añadir al comparador"}</button>
    </div>`;
}

function renderActive() {
  renderStatus();
  if (activeView === "explorar") renderExplore();
  if (activeView === "guardadas") renderSaved();
  if (activeView === "comparar") renderComparison();
}

function changeView(focusHeading) {
  const route = location.hash.slice(1);
  const next = Object.hasOwn(labels, route) ? route : "explorar";
  if (next === activeView) return;
  activeView = next;
  Object.keys(labels).forEach(view => { byId(view).hidden = view !== next; });
  byId("active-view").textContent = labels[next];
  document.querySelectorAll("[data-view]").forEach(link => {
    if (link.dataset.view === next) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  renderActive();
  if (focusHeading) {
    byId(next).querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function restoreActionFocus(action, id) {
  const scope = detail.open ? detail : byId(activeView);
  const selector = id ? `[data-action="${action}"][data-id="${id}"]` : `[data-action="${action}"]`;
  const target = scope.querySelector(selector);
  if (target && !target.hidden) target.focus({ preventScroll: true });
  else if (!detail.open) scope.querySelector("h1").focus({ preventScroll: true });
}

function updateSelection(action, id) {
  renderActive();
  if (detail.open) renderDetail();
  restoreActionFocus(action, id);
}

function toggleSaved(id) {
  const added = !saved.has(id);
  const next = new Set(saved);
  if (added) next.add(id);
  else next.delete(id);

  try {
    localStorage.setItem(storageKey, JSON.stringify([...next]));
  } catch {
    const message = byId("storage-message");
    message.textContent = "Este navegador ha bloqueado el almacenamiento local. Cambia su configuración para guardar una selección.";
    message.hidden = false;
    announce("No se pudo actualizar la selección local.");
    return;
  }
  saved = next;
  byId("storage-message").hidden = true;
  updateSelection("save", id);
  announce(added ? "Licitación guardada en este navegador." : "Licitación retirada de guardadas.");
}

function toggleCompared(id, action) {
  const selected = comparison.has(id);
  if (!selected && comparison.size === 3) {
    const checkbox = byId(activeView).querySelector(`[data-compare="${id}"]`);
    if (checkbox) checkbox.checked = false;
    announce("Puedes comparar hasta 3 expedientes. Quita uno para añadir otro.");
    return;
  }

  if (selected) comparison.delete(id);
  else comparison.add(id);

  if (action) updateSelection(action, id);
  else {
    renderActive();
    byId(activeView).querySelector(`[data-compare="${id}"]`)?.focus({ preventScroll: true });
  }
  announce(selected ? "Expediente retirado del comparador." : `Expediente añadido al comparador. ${comparison.size} de 3.`);
}

function resetFilters() {
  byId("filters").reset();
  renderExplore();
  byId("query").focus();
}

byId("filters").addEventListener("submit", event => event.preventDefault());
byId("reset-filters").addEventListener("click", resetFilters);
byId("query").addEventListener("input", renderExplore);
["category", "budget", "deadline", "sort"].forEach(id => byId(id).addEventListener("change", renderExplore));
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  byId(activeView).querySelector("h1").focus();
});
window.addEventListener("hashchange", () => changeView(true));
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) {
    saved = readSaved();
    renderActive();
    if (detail.open) renderDetail();
  }
});
document.addEventListener("change", event => {
  if (event.target.dataset.compare) toggleCompared(event.target.dataset.compare);
});
document.addEventListener("click", event => {
  const metric = event.target.closest("[data-deadline-filter]");
  if (metric) {
    const deadline = byId("deadline");
    deadline.value = deadline.value === metric.dataset.deadlineFilter ? "" : metric.dataset.deadlineFilter;
    renderExplore();
    byId("catalog").scrollIntoView({ block: "nearest" });
    return;
  }

  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === "reset") resetFilters();
  if (action === "save") toggleSaved(id);
  if (action === "toggle-compare" || action === "remove-compare") toggleCompared(id, action);
  if (action === "clear-compare") {
    comparison.clear();
    renderActive();
    byId("comparison-title").focus();
    announce("Comparador vacío.");
  }
  if (action === "detail") {
    detailOpener = button;
    currentTender = catalog.get(id);
    renderDetail();
    detail.showModal();
  }
  if (action === "close-detail") detail.close();
});
detail.addEventListener("close", () => {
  if (detailOpener?.isConnected) detailOpener.focus();
  else restoreActionFocus("detail", currentTender?.id);
  currentTender = undefined;
});
detail.addEventListener("click", event => {
  if (event.target === detail) {
    const bounds = detail.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) detail.close();
  }
});

changeView(false);
