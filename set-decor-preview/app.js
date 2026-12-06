"use strict";

const catalog = window.SET_DECOR_CATALOG;
const hero = {
  ...catalog.hero,
  image: "assets/frents-portfolio.jpg",
  alt: "Сервировка Амели с пудровыми бокалами, светлым текстилем и цветами",
};
const main = document.querySelector("#main");
// Navigation shapes from the Ameli Decor wedding icon component.
const brandIconPaths = {
  "arrow": "M7 17 17 7M7 7h10v10",
  "right": "M5 12h14m-6-6 6 6-6 6",
  "bag": "M6 7h12l2 14H4L6 7Zm3 0V5a3 3 0 0 1 6 0v2",
  "eye": "M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  "check": "m5 12 4 4L19 6"
};
function brandIcon(name, className = "") {
  return `<svg class="brand-icon ${className}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${brandIconPaths[name]}"></path></svg>`;
}

const steps = ["Палитра", "Церемония", "Президиум", "Гостевые столы", "Ваш выбор"];
const presidiumParts = ["presidiumBackdrops", "presidiumLinens", "presidiumFlorals"];
const sectionNames = {
  ceremony: "Церемония", presidiumBackdrops: "Задник", presidiumLinens: "Скатерть президиума",
  presidiumFlorals: "Цветочная композиция", guestSets: "Готовый сет",
  compositions: "Композиции", napkins: "Салфетки", tablecloths: "Скатерти",
};
const guestTabs = ["guestSets", "compositions", "napkins", "tablecloths"];
const formKeys = ["names", "date", "venue", "guests", "comment"];
const paletteLimit = 3;
const storeKey = "set-decor-local-preview-v1";
const state = {
  step: -1, reached: 0, colors: [], undecided: false, family: "",
  active: {}, choices: {}, extras: {}, notes: {}, form: {}, filters: {}, expanded: {},
};
const shades = new Map(catalog.palette.flatMap(group => group.colors.map(color => [color.id, color])));
const allItems = [
  ...catalog.ceremony.flatMap(group => group.variants),
  ...catalog.presidiumBackdrops.flatMap(group => group.variants), ...catalog.presidiumLinens, ...catalog.presidiumFlorals,
  ...guestTabs.flatMap(key => catalog[key] || []),
  ...Object.values(catalog.extras).flatMap(list => list.flatMap(item => [item, ...(item.variants || [])])),
];
const items = new Map(allItems.map(item => [item.id, item]));
const photos = new Map([hero, ...catalog.portfolio].map(item => [item.id, item]));
const sectionItems = {
  ceremony: catalog.ceremony.flatMap(group => group.variants),
  presidiumBackdrops: catalog.presidiumBackdrops.flatMap(group => group.variants),
  presidiumLinens: catalog.presidiumLinens, presidiumFlorals: catalog.presidiumFlorals,
  ...Object.fromEntries(guestTabs.map(key => [key, catalog[key] || []])),
};

try {
  const saved = JSON.parse(sessionStorage.getItem(storeKey) || "{}");
  if (Array.isArray(saved.colors)) state.colors = saved.colors.filter(id => shades.has(id)).slice(0, paletteLimit);
  if (saved.choices) {
    for (const [key, options] of Object.entries(saved.choices)) {
      const list = sectionItems[key];
      if (list) state.choices[key] = options.filter(id => list.some(item => item.id === id)).slice(0, 2);
    }
  }
  if (saved.extras) {
    for (const [key, options] of Object.entries(saved.extras)) {
      const list = catalog.extras[key];
      if (list) state.extras[key] = options.filter(id => list.some(item => item.id === id || item.variants?.some(variant => variant.id === id)));
    }
  }
  state.undecided = Boolean(saved.undecided) && !state.colors.length;
  state.reached = Math.min(4, Math.max(0, Number(saved.reached) || 0));
  state.family = catalog.palette.find(group => group.colors.some(color => color.id === state.colors[0]))?.id || "";
} catch {
  // The preview remains usable when session storage is unavailable.
}

function save() {
  try {
    const { colors, choices, extras, undecided, reached } = state;
    sessionStorage.setItem(storeKey, JSON.stringify({ colors, choices, extras, undecided, reached }));
  } catch {
    // Selections remain available in memory until this tab closes.
  }
}

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]
));
const attr = escapeHtml;
const shadeName = id => shades.get(id)?.label;
const selected = key => state.choices[key] || [];
const hasPalette = () => state.colors.length > 0 || state.undecided;
const paletteText = () => state.colors.map(shadeName).join(" + ") || (state.undecided ? "Подобрать вместе" : "Пока не выбрана");
const dot = color => color ? `<span class="dot" style="--tone:${attr(color.hex)}" aria-hidden="true"></span>` : "";
const image = (item, extra = "") => `<img src="${attr(item.image)}" alt="${attr(item.alt || item.title)}" ${extra}>`;
const pressed = value => `aria-pressed="${Boolean(value)}"`;
const notice = text => `<p class="notice">${escapeHtml(text)}</p>`;
const extrasText = key => (state.extras[key] || []).map(id => items.get(id)?.title).filter(Boolean).join(", ");

function home() {
  return `<section class="wrap hero">
    <div class="hero-copy">
      <p class="kicker">Конструктор оформления</p>
      <h1 id="view-title" tabindex="-1">Свадебный декор<br><em>под ключ</em></h1>
      <p>Оформляем церемонию, стол пары и гостевые столы. Соберите свой вариант из нашей коллекции и сохраните подборку для обсуждения с декоратором.</p>
      <div class="hero-actions">
        <button class="button" data-go="start">Собрать оформление ${brandIcon("arrow")}</button>
        <a class="plain" href="#portfolio">Посмотреть работы</a>
      </div>
    </div>
    <figure>${image(hero, 'fetchpriority="high"')}<figcaption>${escapeHtml(hero.alt)} · Портфолио Амели Декор</figcaption></figure>
  </section>
  <section class="how" id="how">
    <div class="wrap how-inner">
      <div><h2>Как это работает</h2></div>
      <ol>
        <li><img src="assets/frents-ribbon-process.webp" alt="" width="480" height="480" loading="lazy"><div><strong>Выберите палитру</strong><p>До трёх оттенков из коллекции.</p></div></li>
        <li><img src="assets/frents-setting.webp" alt="" width="480" height="480" loading="lazy"><div><strong>Соберите три зоны</strong><p>Церемония, президиум и гостевые столы.</p></div></li>
        <li><img src="assets/frents-invitation.webp" alt="" width="480" height="480" loading="lazy"><div><strong>Сохраните подборку</strong><p>Укажите число гостей и детали свадьбы в конце.</p></div></li>
      </ol>
    </div>
  </section>
  <section class="wrap portfolio" id="portfolio">
    <div class="section-title"><h2>Наши работы</h2><p class="section-lead">Церемонии, президиумы и сервировка на реальных свадьбах.</p></div>
    <div class="portfolio-grid">${catalog.portfolio.map(item => `<figure>
      <button class="image-button" data-photo="${attr(item.id)}" aria-label="Открыть фото: ${attr(item.alt)}">${image(item, 'loading="lazy"')}</button>
      <figcaption>${escapeHtml(item.alt)}</figcaption></figure>`).join("")}</div>
  </section>`;
}

function palette() {
  const active = catalog.palette.find(group => group.id === state.family);
  const groups = active ? [active] : catalog.palette;
  const selectedNames = state.colors.map(shadeName).join(" + ");
  return `<div class="pill-list" role="group" aria-label="Группы оттенков">
    <button class="pill" data-family="" ${pressed(!active)}>Все оттенки</button>
    ${catalog.palette.map(group => `<button class="pill" data-family="${attr(group.id)}" ${pressed(active?.id === group.id)}>${escapeHtml(group.label)}</button>`).join("")}
  </div>
  <div class="palette-options">
    <p class="hint">${selectedNames ? "Выбрано: " + escapeHtml(selectedNames) : "Можно выбрать до трёх оттенков."}</p>
    <button class="pill" data-undecided ${pressed(state.undecided)}>Подберём вместе</button>
  </div>
  <p class="hint feedback" id="palette-limit" aria-live="polite"></p>
  ${groups.map(group => `<section class="palette-family">
    <h2>${escapeHtml(group.label)}</h2>
    <div class="palette-grid">${group.colors.map(color => {
      const checked = state.colors.includes(color.id);
      return `<button class="tone" data-tone="${attr(color.id)}" ${pressed(checked)} style="--tone:${attr(color.hex)}">
        <span class="tone-visual" aria-hidden="true">${checked ? `<span class="tone-check">${brandIcon("check")}</span>` : ""}</span>
        <span class="tone-copy">${escapeHtml(color.label)}</span>
      </button>`;
    }).join("")}</div>
  </section>`).join("")}
  <p class="hint">На экране оттенки приблизительные. Цвет и наличие на дату уточним при согласовании.</p>`;
}
function matches(item) {
  return item.colors?.some(id => state.colors.includes(id));
}

function filterMode(key) {
  return state.filters[key] || (guestTabs.includes(key) || key.startsWith("presidium") ? "all" : "match");
}

function filterControls(key) {
  if (!state.colors.length) return "";
  return `<div class="pill-list" role="group" aria-label="Фильтр вариантов">
    <button class="pill" data-filter="${key}" data-mode="match" ${pressed(filterMode(key) === "match")}>По палитре</button>
    <button class="pill" data-filter="${key}" data-mode="all" ${pressed(filterMode(key) === "all")}>Все варианты</button>
  </div>`;
}

function selectionControls(key, item) {
  const [mainId, alternateId] = selected(key);
  const primary = mainId === item.id;
  const alternate = alternateId === item.id;
  return `<div class="choices">
    <button type="button" class="button secondary" data-select="${attr(item.id)}" data-key="${key}" ${pressed(primary)}>${primary ? "✓ Основной" : "Выбрать основным"}</button>
    ${mainId && !primary ? `<button type="button" class="plain" data-reserve="${attr(item.id)}" data-key="${key}" ${pressed(alternate)}>${alternate ? "✓ Запасной" : alternateId ? "Заменить запасной" : "В запасные"}</button>` : ""}
  </div>`;
}

function card(item, { key, title = item.title, variantList = "", shadeLine = "", extra = false } = {}) {
  const current = selected(key).includes(item.id) || Boolean(extra && state.extras[key]?.includes(item.id));
  const contain = ["napkins", "tablecloths", "presidiumLinens"].includes(key);
  return `<article class="card${current ? " selected" : ""}">
    <button class="image-button card-visual" data-photo="${attr(item.id)}" aria-label="Открыть: ${attr(item.title)}">
      ${image(item, `loading="lazy"${contain ? ' class="contain"' : ""}`)}
      <span class="photo-open">${brandIcon("eye")}</span>
      ${item.visualTag || item.visualization ? `<small class="visual-label">${escapeHtml(item.visualTag || "Визуализация")}</small>` : ""}
    </button>
    <div class="card-copy">
      <h3>${escapeHtml(title)}</h3>
      ${shadeLine ? `<p class="shade-line">${shadeLine}</p>` : `<p>${escapeHtml(item.description)}</p>`}
      ${variantList}
      ${extra ? `<button class="button secondary" data-extra="${attr(item.id)}" data-key="${key}" ${pressed(current)}>${current ? "✓ Добавлено" : "Добавить"}</button>` : selectionControls(key, item)}
    </div>
  </article>`;
}

function paginated(key, rows, renderRow) {
  const limit = state.expanded[key] || guestTabs.includes(key) ? rows.length : 9;
  return `<div class="card-grid">${rows.slice(0, limit).map(renderRow).join("")}</div>
    ${rows.length > limit ? `<button class="button secondary show-more" data-more="${key}">Показать ещё ${rows.length - limit}</button>` : ""}`;
}

function noMatches(key) {
  return `<div class="empty"><p>Для выбранных оттенков здесь пока нет точного совпадения.</p>
    <button class="plain" data-filter="${key}" data-mode="all">Посмотреть все варианты ↗</button></div>`;
}

function groupedCollection(key) {
  const models = catalog[key];
  const filtered = state.colors.length && filterMode(key) === "match";
  const groups = models.filter(group => !filtered || group.variants.some(matches));
  const grid = groups.length ? paginated(key, groups, group => {
    const options = group.variants;
    const [mainId, alternateId] = selected(key);
    const item = options.find(option => option.id === state.active[group.id])
      || options.find(option => option.id === mainId) || options.find(option => option.id === alternateId)
      || options.find(matches) || options[0];
    const variantList = options.length > 1 ? `<div class="shade-list" role="group" aria-label="Оттенки: ${attr(group.title)}">${options.map(option => {
      const label = option.colorLabel || shadeName(option.color) || option.title;
      return `<button class="swatch" data-variant="${attr(option.id)}" data-group="${attr(group.id)}" ${pressed(item.id === option.id)} aria-label="${attr(label)}" title="${attr(label)}">${dot(shades.get(option.color)) || "○"}</button>`;
    }).join("")}</div>` : "";
    const shadeLine = item.colorLabel || shadeName(item.color)
      ? dot(shades.get(item.color)) + escapeHtml(item.colorLabel || shadeName(item.color)) : "";
    return card(item, { key, title: group.title, variantList, shadeLine });
  }) : noMatches(key);
  return filterControls(key) + grid;
}

function ceremony() {
  return groupedCollection("ceremony") + extras("ceremony");
}

function flatCollection(key) {
  const list = sectionItems[key];
  const filtered = state.colors.length && filterMode(key) === "match";
  const exact = list.filter(matches);
  const rows = filtered ? exact : list;
  return filterControls(key) + (rows.length ? paginated(key, rows, item => card(item, { key })) : noMatches(key));
}

function noteInput(key, label, placeholder = "") {
  return `<label class="field">${escapeHtml(label)}<input data-note="${key}" maxlength="120" value="${attr(state.notes[key] || "")}" placeholder="${attr(placeholder)}"></label>`;
}

function extras(key) {
  const list = catalog.extras[key] || [];
  const description = key === "presidium"
    ? "Драпировку стола можно добавить к выбранной скатерти. Цвет и детали согласуем отдельно."
    : "Дополнительные позиции рассчитываются отдельно от комплекта.";
  return `<section class="subsection extras-section" aria-labelledby="part-extras-${key}">
    <h2 class="subsection-title" id="part-extras-${key}" tabindex="-1">Дополнительный декор</h2>
    <p class="hint">${description}</p>
    ${list.length ? `<div class="card-grid">${list.map(item => extraCard(key, item)).join("")}</div>` : ""}
    ${key === "presidium" ? noteInput("drape", "Драпировка стола", "Опишите ткань, цвет или форму") : ""}
    ${noteInput("extras-" + key, "Что ещё добавить?", "Название, количество или пожелание")}
  </section>`;
}
function extraCard(key, item) {
  const variants = item.variants || [];
  if (!variants.length) return card(item, { key, extra: true });
  const active = variants.find(option => option.id === state.active[item.id])
    || variants.find(option => state.extras[key]?.includes(option.id))
    || variants.find(matches) || variants[0];
  const visibleName = color => shades.get(color.color) || { label: color.colorLabel, hex: color.hex };
  const shadeLine = dot(visibleName(active)) + escapeHtml(active.colorLabel);
  const variantList = `<div class="shade-list" role="group" aria-label="Оттенки: ${attr(item.title)}">${variants.map(variant =>
    `<button class="swatch" data-variant="${attr(variant.id)}" data-group="${attr(item.id)}" ${pressed(active.id === variant.id)} aria-label="${attr(variant.colorLabel)}" title="${attr(variant.colorLabel)}">${dot(visibleName(variant))}</button>`
  ).join("")}</div>`;
  return card(active, { key, title: item.title, variantList, shadeLine, extra: true });
}

function zoneLinks(keys, label) {
  return `<nav class="zone-links" aria-label="${attr(label)}">
    ${keys.map(key => `<a href="#part-${key}">${escapeHtml(sectionNames[key])}</a>`).join("")}
  </nav>`;
}

function zonePart(key, body) {
  return `<section class="zone-part" aria-labelledby="part-${key}">
    <h2 id="part-${key}" class="subsection-title" tabindex="-1">${escapeHtml(sectionNames[key])}</h2>
    ${body}
  </section>`;
}

function presidium() {
  return `${zoneLinks(presidiumParts, "Части президиума")}
    ${zonePart("presidiumBackdrops", groupedCollection("presidiumBackdrops"))}
    ${zonePart("presidiumLinens", flatCollection("presidiumLinens"))}
    ${zonePart("presidiumFlorals", flatCollection("presidiumFlorals"))}
    ${extras("presidium")}`;
}function tables() {
  const keys = tableKeys();
  return `<p class="hint selection-hint">В комплект входят композиции и цветные салфетки. Бархатные скатерти доступны по условиям спецпредложения.</p>
    ${zoneLinks(keys, "Элементы гостевого стола")}
    ${keys.map(key => zonePart(key, flatCollection(key))).join("")}
    <details class="subsection" data-panel="ready-sets" ${state.expanded["ready-sets"] ? "open" : ""}>
      <summary>Готовые гостевые сеты</summary>
      <p class="hint">Готовые сеты из каталога согласуются отдельно.</p>
      <a class="plain catalog-link" href="https://catalog.ameli-rental.ru/catalog/gostevye-stoly-bop" target="_blank" rel="noopener">Посмотреть сеты в каталоге ↗</a>
      ${noteInput("ready-set", "Понравившийся сет", "Название или ссылка")}
    </details>${extras("tables")}`;
}
function formatChoice(key) {
  const [id, alternate] = selected(key);
  return [items.get(id)?.title, items.get(alternate)?.title];
}

function tableKeys() {
  return guestTabs.filter(key => sectionItems[key].length);
}
function recapEdit(title, step, part = "") {
  return `<button class="plain" data-go="${step}" ${part ? `data-part="${attr(part)}"` : ""} aria-label="Изменить: ${attr(title)}">Изменить ${brandIcon("arrow")}</button>`;
}

function recapTile(item, label = "") {
  return `<article class="recap-tile">
    <button class="image-button recap-image" data-photo="${attr(item.id)}" aria-label="Открыть: ${attr(item.title)}">
      ${image(item, 'loading="lazy"')}
      <span class="photo-open">${brandIcon("eye")}</span>
    </button>
    <div class="recap-tile-text">
      ${label ? `<p class="hint">${escapeHtml(label)}</p>` : ""}
      <p>${escapeHtml(item.title)}</p>
      ${item.visualTag || item.visualization ? `<p class="hint">${escapeHtml(item.visualTag || "Визуализация")}</p>` : ""}
    </div>
  </article>`;
}

function recapChoice(key, step) {
  const [id, alternate] = selected(key);
  const primary = items.get(id);
  const reserve = items.get(alternate);
  const title = sectionNames[key];
  return `<section class="recap-choice${reserve ? " recap-paired" : ""}">
    <div class="recap-choice-header">
      ${key === "ceremony" ? "" : `<h3>${escapeHtml(title)}</h3>`}
      ${recapEdit(title, step, key === "ceremony" ? "" : key)}
    </div>
    ${primary ? `<div class="recap-tiles">
      ${recapTile(primary, "Основной")}
      ${reserve ? recapTile(reserve, "Запасной") : ""}
    </div>` : `<p class="hint recap-empty">Пока не выбрано</p>`}
  </section>`;
}

function recapZone(key, title, step, parts) {
  const addons = (state.extras[key] || []).map(id => items.get(id)).filter(Boolean);
  const notes = [
    state.notes["extras-" + key]?.trim(),
    key === "presidium" && state.notes.drape?.trim() && "Драпировка: " + state.notes.drape.trim(),
    key === "tables" && state.notes["ready-set"]?.trim() && "Готовый сет: " + state.notes["ready-set"].trim(),
  ].filter(Boolean);
  return `<section class="recap-zone" aria-labelledby="recap-zone-${key}">
    <h2 id="recap-zone-${key}">${escapeHtml(title)}</h2>
    <div class="recap-components">${parts.map(part => recapChoice(part, step)).join("")}</div>
    ${addons.length || notes.length ? `<div class="recap-extras">
      <div class="recap-choice-header"><h3>Дополнительно</h3>${recapEdit("Дополнительный декор · " + title.toLowerCase(), step, "extras-" + key)}</div>
      ${addons.length ? `<div class="recap-addon-grid">${addons.map(item => recapTile(item)).join("")}</div>` : ""}
      ${notes.map(note => `<p class="hint">${escapeHtml(note)}</p>`).join("")}
    </div>` : ""}
  </section>`;
}

function recapPalette() {
  return `<section class="recap-palette" aria-labelledby="recap-palette-title">
    <div class="recap-choice-header"><h2 id="recap-palette-title">Палитра</h2>${recapEdit("Палитра", 0)}</div>
    ${state.colors.length ? `<div class="recap-swatches">${state.colors.map(id => {
      const shade = shades.get(id);
      return `<span class="palette-tag">${dot(shade)}${escapeHtml(shade.label)}</span>`;
    }).join("")}</div>` : `<p class="hint">${escapeHtml(paletteText())}</p>`}
  </section>`;
}

function field(key, label, options = {}) {
  const value = attr(state.form[key] || "");
  const hint = options.placeholder ? `placeholder="${attr(options.placeholder)}"` : "";
  const control = options.multiline
    ? `<textarea data-field="${key}" rows="2" maxlength="1000" ${hint}>${value}</textarea>`
    : `<input data-field="${key}" type="${options.type || "text"}" ${key === "guests" ? 'min="1" max="10000" step="1" inputmode="numeric"' : 'maxlength="160"'} ${hint} value="${value}">`;
  return `<label class="field">${escapeHtml(label)}${control}</label>`;
}

function counts() {
  const guests = Number(state.form.guests);
  if (!Number.isInteger(guests) || guests < 1 || guests > 10000) return "";
  const count = Math.ceil(guests / 10);
  return `При рассадке до 10 человек за столом понадобится ориентировочно ${count} ${pluralTables(count)}. Точное количество зависит от рассадки.`;
}

function pluralTables(number) {
  if (number % 100 >= 11 && number % 100 <= 14) return "столов";
  if (number % 10 === 1) return "стол";
  if (number % 10 >= 2 && number % 10 <= 4) return "стола";
  return "столов";
}

function recap() {
  return `<div class="recap-preview">
    ${recapPalette()}
    ${recapZone("ceremony", "Церемония", 1, ["ceremony"])}
    ${recapZone("presidium", "Президиум", 2, presidiumParts)}
    ${recapZone("tables", "Гостевые столы", 3, tableKeys())}
  </div>
  <div class="recap-form">
    <h2>О вашей свадьбе</h2>
    <div class="field-grid">
      ${field("guests", "Количество гостей", { type: "number", placeholder: "Например, 60" })}
      ${field("names", "Имена пары", { placeholder: "Анна и Александр" })}
      ${field("date", "Дата", { type: "date" })}
      ${field("venue", "Площадка", { placeholder: "Название или адрес" })}
    </div>
    <p class="counts" id="counts" aria-live="polite">${escapeHtml(counts())}</p>
    ${field("comment", "Комментарий", { multiline: true, placeholder: "Что важно учесть при оформлении?" })}
  </div>
  <p class="hint">Доставка, монтаж и демонтаж входят в оформление под ключ. Наличие, состав и стоимость уточняются при согласовании.</p>
  <p class="hint">Тестовая подборка сохраняется у вас.</p>
  <div class="step-actions">
    <button class="plain" data-go="3">${brandIcon("right", "icon-back")} Назад</button>
    <button class="button" data-download>Скачать подборку ${brandIcon("right", "icon-download")}</button>
  </div>
  <p class="hint" id="export-status" role="status"></p>`;
}

const screens = [
  ["Выберите палитру", "Выберите до трёх оттенков. По ним можно отфильтровать варианты.", palette],
  ["Зона церемонии", "Выберите форму и оттенок в карточке. Можно сохранить основной и запасной варианты.", ceremony],
  ["Президиум", "Соберите оформление стола пары по частям: задник, скатерть и цветочная композиция.", presidium],
  ["Гостевые столы", "Композиции, салфетки и скатерти на одной странице. При желании включите фильтр по палитре.", tables],
  ["Ваше оформление", "Проверьте оформление каждой зоны и добавьте детали свадьбы.", recap],
];

function nextLabel() {
  return state.step === 3 ? "Проверить выбор" : "Продолжить";
}
function aside() {
  const ceremonyTitle = formatChoice("ceremony")[0];
  const presidiumTitle = presidiumParts.map(key => formatChoice(key)[0]).filter(Boolean).join(" · ");
  const tableTitles = tableKeys().map(key => formatChoice(key)[0]).filter(Boolean);
  return `<aside class="aside" aria-label="Текущий выбор">
    <h2>Ваша подборка</h2>
    <ul>
      <li><span>Палитра</span><b>${escapeHtml(paletteText())}</b></li>
      <li><span>Церемония</span><b>${escapeHtml(ceremonyTitle || "Пока не выбрана")}</b></li>
      <li><span>Президиум</span><b>${escapeHtml(presidiumTitle || "Пока не выбран")}</b></li>
      <li><span>Гостевые столы</span><b>${escapeHtml(tableTitles.join(" · ") || "Пока не выбраны")}</b></li>
    </ul>
    <button class="button" data-go="next" ${state.step === 0 && !hasPalette() ? "disabled" : ""}>${nextLabel()} ${brandIcon("right")}</button>
  </aside>`;
}

function wizard() {
  const [title, lead, section] = screens[state.step];
  const back = state.step === 0 ? "home" : state.step - 1;
  return `<div class="wrap">
    <nav class="step-bar" aria-label="Шаги конструктора">${steps.map((label, index) => `<button class="step-tab${index < state.reached && index !== state.step ? " visited" : ""}" data-go="${index}" ${index === state.step ? 'aria-current="step"' : ""} ${index > state.reached ? "disabled" : ""}><span class="step-number">${index + 1}</span>${label}</button>`).join("")}</nav>
    <div class="wizard-layout">
      <section class="step-panel" aria-labelledby="view-title">
        <div class="step-heading"><p class="kicker">Шаг ${state.step + 1} из ${steps.length}</p>
          <h1 id="view-title" tabindex="-1">${title}</h1><p>${lead}</p></div>
        ${section()}
        ${state.step < 4 ? `<div class="step-actions step-nav-actions">
          <button class="plain" data-go="${back}">${brandIcon("right", "icon-back")} Назад</button>
          <button class="button" data-go="next" ${state.step === 0 && !hasPalette() ? "disabled" : ""}>${nextLabel()} ${brandIcon("right")}</button>
        </div>` : ""}
      </section>
      ${state.step < 4 ? aside() : ""}
    </div>
  </div>`;
}

function render({ focusHeading = false, target = null } = {}) {
  main.innerHTML = state.step < 0 ? home() : wizard();
  document.querySelector("#home-nav").hidden = state.step >= 0;
  const header = document.querySelector("#header-action");
  header.dataset.go = state.step < 0 ? "start" : "summary";
  header.innerHTML = state.step < 0
    ? `Собрать декор ${brandIcon("arrow")}`
    : `Моя подборка ${brandIcon("bag")}`;
  if (focusHeading) {
    window.scrollTo(0, 0);
    document.querySelector("#view-title").focus({ preventScroll: true });
  } else if (target) {
    const focusTarget = [...main.querySelectorAll("button")].find(button => (
      Object.entries(target).every(([key, value]) => button.dataset[key] === value)
    ));
    focusTarget?.focus({ preventScroll: true });
  }
}

function notify(messageText) {
  document.querySelector("#announce").textContent = messageText;
}

function transition(action, part = "") {
  if (action === "next" && state.step === 0 && !hasPalette()) return;
  if (action === "summary" && !hasPalette()) action = "start";
  const destinations = { home: -1, start: 0, summary: 4, next: state.step + 1 };
  const next = destinations[action] ?? Number(action);
  if (!Number.isInteger(next) || next < -1 || next > 4) return;
  state.step = next;
  state.reached = Math.max(next, state.reached);
  save();
  render({ focusHeading: true });
  if (part) {
    const heading = document.getElementById("part-" + part);
    heading?.scrollIntoView({ block: "start" });
    heading?.focus({ preventScroll: true });
  }
}
function selectTone(id) {
  const index = state.colors.indexOf(id);
  if (index >= 0) {
    state.colors.splice(index, 1);
  } else if (state.colors.length < paletteLimit) {
    state.colors.push(id);
    state.undecided = false;
  } else {
    document.querySelector("#palette-limit").textContent = "Можно выбрать до трёх оттенков. Снимите один из выбранных.";
    notify("Можно выбрать до трёх оттенков. Снимите один из выбранных.");
    return;
  }
  state.filters = {};
  state.active = {};
  save();
  render({ target: { tone: id } });
  notify("Палитра: " + paletteText());
}

function selectPrimary(key, id) {
  const [primary, alternate] = selected(key);
  if (id === primary) state.choices[key] = alternate ? [alternate] : [];
  else if (id === alternate) state.choices[key] = [alternate, primary];
  else state.choices[key] = alternate ? [id, alternate] : [id];
  save();
  render({ target: { select: id, key } });
  const [main, reserve] = formatChoice(key);
  notify((main ? "Основной вариант: " + main : "Основной вариант убран.") + (reserve ? ". Запасной: " + reserve : ""));
}

function selectReserve(key, id) {
  const [primary, alternate] = selected(key);
  if (!primary || primary === id) return;
  state.choices[key] = id === alternate ? [primary] : [primary, id];
  save();
  render({ target: { reserve: id, key } });
  notify(id === alternate ? "Запасной вариант убран." : "Запасной вариант: " + items.get(id).title);
}

function showImage(id) {
  const item = items.get(id) || photos.get(id);
  if (!item) return;
  const dialog = document.querySelector("#image-dialog");
  const img = document.querySelector("#dialog-image");
  img.src = item.full || item.image;
  img.alt = item.alt || item.title;
  document.querySelector("#dialog-copy").innerHTML = `<h2 id="dialog-title">${escapeHtml(item.title || item.alt)}</h2>
    ${item.visualTag || item.visualization ? `<p class="kicker">${escapeHtml(item.visualTag || "Визуализация")}</p>` : ""}
    ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
    ${item.components?.length ? `<ul>${item.components.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul>` : ""}
    ${item.detailsNote ? `<p class="hint">${escapeHtml(item.detailsNote)}</p>` : ""}
    ${item.sourceUrl ? `<a class="plain" href="${attr(item.sourceUrl)}" target="_blank" rel="noopener">Открыть в каталоге ↗</a>` : ""}`;
  if (!dialog.open) dialog.showModal();
}

function exportRows() {
  return ["ceremony", ...presidiumParts, ...tableKeys()].flatMap(key => {
    const [id, alternate] = selected(key);
    const main = items.get(id);
    return main ? [{ name: sectionNames[key], main, alternate: items.get(alternate) }] : [];
  });
}

async function loadExportImage(src) {
  if (!src) return null;
  const local = new URL(src, document.baseURI);
  const picture = new Image();
  if (local.protocol !== "file:" && local.origin !== location.origin) picture.crossOrigin = "anonymous";
  picture.src = local.href;
  let timer;
  try {
    await Promise.race([picture.decode(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Изображение не загрузилось")), 3800);
    })]);
    const check = document.createElement("canvas");
    check.width = check.height = 1;
    const ctx = check.getContext("2d");
    ctx.drawImage(picture, 0, 0, 1, 1);
    ctx.getImageData(0, 0, 1, 1);
    return picture;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function paintLines(ctx, value, x, y, width, leading, limit) {
  let current = "";
  const lines = [];
  for (const original of String(value).trim().split(/\s+/u)) {
    let word = original;
    if (ctx.measureText(word).width > width) {
      while (word.length > 2 && ctx.measureText(word + "…").width > width) word = word.slice(0, -1);
      word += "…";
    }
    const merged = current ? current + " " + word : word;
    if (current && ctx.measureText(merged).width > width) {
      lines.push(current);
      current = word;
    } else current = merged;
  }
  if (current) lines.push(current);
  if (lines.length > limit) {
    lines.length = limit;
    while (ctx.measureText(lines[limit - 1] + "…").width > width) lines[limit - 1] = lines[limit - 1].slice(0, -1);
    lines[limit - 1] += "…";
  }
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * leading));
  return y + lines.length * leading;
}

function paintPreviewImage(ctx, picture, x, y, width, height, color) {
  ctx.fillStyle = picture ? "#f1eee7" : color || "#f1eee7";
  ctx.fillRect(x, y, width, height);
  if (!picture) return;
  const scale = Math.min(width / picture.naturalWidth, height / picture.naturalHeight);
  const imageWidth = picture.naturalWidth * scale;
  const imageHeight = picture.naturalHeight * scale;
  ctx.drawImage(picture, x + (width - imageWidth) / 2, y + (height - imageHeight) / 2, imageWidth, imageHeight);
}

async function exportImage() {
  await document.fonts.ready;
  const rows = exportRows();
  const colors = state.colors.map(id => shades.get(id)).filter(Boolean);
  const parts = rows.length ? rows : [{ name: "Конструктор", main: { title: "Подборка свадебного декора", image: hero.image } }];
  const pictures = await Promise.all(parts.map(row => loadExportImage(row.main.image)));
  const extras = [
    ...["ceremony", "presidium", "tables"].flatMap(key => [extrasText(key), state.notes["extras-" + key]]),
    state.notes.drape && "Драпировка стола: " + state.notes.drape,
    state.notes["ready-set"] && "Готовый гостевой сет: " + state.notes["ready-set"],
    state.form.comment,
  ].filter(Boolean);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  const cardCount = Math.ceil(parts.length / 2);
  canvas.height = 354 + cardCount * 378 + (extras.length ? 75 + extras.length * 52 : 0) + 82;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#faf9f4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#303330";
  ctx.font = '500 34px Montserrat, Arial, sans-serif';
  ctx.fillText("Амели Декор.", 56, 70);
  ctx.fillStyle = "#b8a23e";
  ctx.fillRect(56, 91, 968, 2);
  ctx.fillStyle = "#303330";
  ctx.font = '500 54px Montserrat, Arial, sans-serif';
  ctx.fillText("Ваше свадебное оформление", 56, 164);
  ctx.font = '400 22px Montserrat, Arial, sans-serif';
  ctx.fillStyle = "#60625e";
  const date = state.form.date?.split("-").reverse().join(".");
  const details = [
    state.form.names, date, state.form.venue, state.form.guests && state.form.guests + " гостей",
  ].filter(Boolean).join("  ·  ");
  if (details) paintLines(ctx, details, 56, 210, 968, 29, 2);
  if (colors.length) {
    colors.forEach((color, index) => {
      const x = 56 + index * 326;
      ctx.fillStyle = color.hex;
      ctx.fillRect(x, 259, 38, 38);
      ctx.strokeStyle = "#d7d6cd";
      ctx.strokeRect(x, 259, 38, 38);
      ctx.fillStyle = "#303330";
      paintLines(ctx, color.label, x + 50, 285, 262, 25, 2);
    });
  } else {
    ctx.fillText("Палитру подберём вместе", 56, 290);
  }
  parts.forEach((row, index) => {
    const x = 56 + index % 2 * 488;
    const y = 338 + Math.floor(index / 2) * 378;
    ctx.fillStyle = "#fffefa";
    ctx.fillRect(x, y, 468, 354);
    ctx.strokeStyle = "#d7d6cd";
    ctx.strokeRect(x, y, 468, 354);
    const color = shades.get(row.main.color || row.main.colors?.[0]) || colors[0];
    paintPreviewImage(ctx, pictures[index], x + 1, y + 1, 466, 206, color?.hex);
    ctx.fillStyle = "#60625e";
    ctx.font = '500 19px Montserrat, Arial, sans-serif';
    paintLines(ctx, row.name, x + 16, y + 235, 435, 24, 1);
    ctx.fillStyle = "#303330";
    ctx.font = '500 28px Montserrat, Arial, sans-serif';
    paintLines(ctx, row.main.title, x + 16, y + 267, 435, 31, 2);
    if (row.alternate) {
      ctx.fillStyle = "#60625e";
      ctx.font = '400 17px Montserrat, Arial, sans-serif';
      paintLines(ctx, "Запасной: " + row.alternate.title, x + 16, y + 330, 435, 20, 1);
    }
  });
  let y = 354 + cardCount * 378;
  if (extras.length) {
    ctx.fillStyle = "#303330";
    ctx.font = '500 29px Montserrat, Arial, sans-serif';
    ctx.fillText("Дополнительно", 56, y + 18);
    y += 52;
    ctx.font = '400 20px Montserrat, Arial, sans-serif';
    extras.forEach(text => {
      paintLines(ctx, text, 56, y, 968, 24, 2);
      y += 52;
    });
  }
  ctx.fillStyle = "#60625e";
  ctx.font = '400 17px Montserrat, Arial, sans-serif';
  ctx.fillText("Наличие, состав и стоимость уточняются при согласовании.", 56, canvas.height - 40);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error("Не удалось сохранить картинку")), "image/png");
  });
}

async function download() {
  const status = document.querySelector("#export-status");
  const button = document.querySelector("[data-download]");
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = "Собираем картинку…";
  try {
    const blob = await exportImage();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Амели Декор — свадебная подборка.png";
    document.body.append(link);
    link.click();
    link.remove();
    status.replaceChildren("Подборка готова. ");
    const open = document.createElement("a");
    open.href = url;
    open.target = "_blank";
    open.rel = "noopener";
    open.textContent = "Открыть картинку";
    status.append(open);
    setTimeout(() => URL.revokeObjectURL(url), 300000);
  } catch {
    status.textContent = "Картинка не скачалась. Попробуйте ещё раз.";
  } finally {
    button.disabled = false;
  }
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (data.go !== undefined) transition(data.go, data.part);
  if (data.family !== undefined) {
    state.family = data.family;
    render({ target: { family: data.family } });
  }
  if (data.tone) selectTone(data.tone);
  if (data.undecided !== undefined) {
    state.undecided = !state.undecided;
    if (state.undecided) state.colors = [];
    state.filters = {};
    state.active = {};
    save();
    render({ target: { undecided: "" } });
  }
  if (data.filter) {
    state.filters[data.filter] = data.mode;
    state.active = {};
    render({ target: { filter: data.filter, mode: data.mode } });
  }
  if (data.variant) {
    state.active[data.group] = data.variant;
    render({ target: { variant: data.variant, group: data.group } });
  }
  if (data.select) selectPrimary(data.key, data.select);
  if (data.reserve) selectReserve(data.key, data.reserve);
  if (data.extra) {
    const options = new Set(state.extras[data.key] || []);
    if (options.has(data.extra)) options.delete(data.extra);
    else {
      const model = catalog.extras[data.key]?.find(item => item.variants?.some(option => option.id === data.extra));
      for (const option of model?.variants || []) options.delete(option.id);
      if (model) options.delete(model.id);
      options.add(data.extra);
    }
    state.extras[data.key] = [...options];
    save();
    render({ target: { extra: data.extra, key: data.key } });
  }
  if (data.more) {
    state.expanded[data.more] = true;
    const nextCard = button.previousElementSibling?.children.length;
    render();
    const cards = main.querySelectorAll(".card-grid:first-of-type .card-visual");
    cards[nextCard]?.focus({ preventScroll: true });
  }
  if (data.photo) showImage(data.photo);
  if (data.download !== undefined) void download();
});

document.addEventListener("toggle", event => {
  const panel = event.target.dataset?.panel;
  if (panel && event.target.isConnected) state.expanded[panel] = event.target.open;
}, true);

main.addEventListener("input", event => {
  const input = event.target;
  if (input.dataset.note) state.notes[input.dataset.note] = input.value;
  if (formKeys.includes(input.dataset.field)) {
    state.form[input.dataset.field] = input.value;
    document.querySelector("#counts").textContent = counts();
  }
});

render();
