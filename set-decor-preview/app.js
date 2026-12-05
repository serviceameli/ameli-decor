"use strict";

const catalog = window.SET_DECOR_CATALOG;
const main = document.querySelector("#main");
const steps = ["Палитра", "Церемония", "Президиум", "Гостевые столы", "Ваш выбор"];
const sectionNames = {
  ceremony: "Церемония", presidium: "Президиум", guestSets: "Готовый сет",
  compositions: "Композиции", napkins: "Салфетки", tablecloths: "Скатерти",
};
const guestTabs = ["guestSets", "compositions", "napkins", "tablecloths"];
const formKeys = ["names", "date", "venue", "guests", "comment"];
const wishParts = { backdrop: "Задник", drape: "Драпировка стола", flowers: "Флористика" };
const storeKey = "set-decor-local-preview-v1";
const state = {
  step: -1, reached: 0, colors: [], undecided: false, family: "",
  active: {}, choices: {}, extras: {}, notes: {}, form: {}, filters: {}, expanded: {},
  tab: catalog.guestSets?.length ? "guestSets" : "compositions",
};
const shades = new Map(catalog.palette.flatMap(group => group.colors.map(color => [color.id, color])));
const allItems = [
  ...catalog.ceremony.flatMap(group => group.variants), ...catalog.presidium,
  ...guestTabs.flatMap(key => catalog[key] || []), ...Object.values(catalog.extras).flat(),
];
const items = new Map(allItems.map(item => [item.id, item]));
const photos = new Map([catalog.hero, ...catalog.portfolio].map(item => [item.id, item]));
const sectionItems = {
  ceremony: catalog.ceremony.flatMap(group => group.variants), presidium: catalog.presidium,
  ...Object.fromEntries(guestTabs.map(key => [key, catalog[key] || []])),
};

try {
  const saved = JSON.parse(sessionStorage.getItem(storeKey) || "{}");
  if (saved.colors) state.colors = saved.colors.filter(id => shades.has(id)).slice(0, 2);
  if (saved.choices) {
    for (const [key, options] of Object.entries(saved.choices)) {
      const list = sectionItems[key];
      if (list) state.choices[key] = options.filter(id => list.some(item => item.id === id)).slice(0, 2);
    }
  }
  if (saved.extras) {
    for (const [key, options] of Object.entries(saved.extras)) {
      const list = catalog.extras[key];
      if (list) state.extras[key] = options.filter(id => list.some(item => item.id === id));
    }
  }
  state.undecided = Boolean(saved.undecided) && !state.colors.length;
  state.reached = Math.min(4, Math.max(0, Number(saved.reached) || 0));
  if (guestTabs.includes(saved.tab) && sectionItems[saved.tab].length) state.tab = saved.tab;
  state.family = catalog.palette.find(group => group.colors.some(color => color.id === state.colors[0]))?.id || "";
} catch {
  // The preview remains usable when session storage is unavailable.
}

function save() {
  try {
    const { colors, choices, extras, undecided, reached, tab } = state;
    sessionStorage.setItem(storeKey, JSON.stringify({ colors, choices, extras, undecided, reached, tab }));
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
  const hero = catalog.hero;
  return `<section class="wrap hero">
    <div class="hero-copy">
      <p class="kicker">Ameli Rental</p>
      <h1 id="view-title" tabindex="-1">Свадебный<br>декор под ключ</h1>
      <p>Оформляем церемонию, стол пары и гостевые столы. Соберите свой вариант из нашей коллекции и сохраните подборку для обсуждения с декоратором.</p>
      <div class="hero-actions">
        <button class="button" data-go="start">Собрать оформление <span aria-hidden="true">↗</span></button>
        <a class="plain" href="#portfolio">Посмотреть работы</a>
      </div>
    </div>
    <figure>${image(hero, `fetchpriority="high" style="object-position:${attr(hero.position || "center")}"`)}<figcaption>${escapeHtml(hero.alt)} · Портфолио Ameli Rental</figcaption></figure>
  </section>
  <section class="how" id="how">
    <div class="wrap how-inner">
      <div><h2>Как это работает</h2></div>
      <ol>
        <li><strong>Выберите палитру</strong><p>Один или два оттенка из коллекции.</p></li>
        <li><strong>Соберите три зоны</strong><p>Церемония, президиум и гостевые столы.</p></li>
        <li><strong>Сохраните подборку</strong><p>Укажите число гостей и детали свадьбы в конце.</p></li>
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
  const group = catalog.palette.find(item => item.id === state.family);
  const visible = group?.colors || catalog.palette.flatMap(item => item.colors);
  return `<div class="pill-list" role="group" aria-label="Группы оттенков">
    <button class="pill" data-family="" ${pressed(!group)}>Все оттенки</button>
    ${catalog.palette.map(item => `<button class="pill" data-family="${attr(item.id)}" ${pressed(group?.id === item.id)}>${escapeHtml(item.label)}</button>`).join("")}
  </div>
  <div class="palette-grid">${visible.map(color => {
    const isSelected = state.colors.includes(color.id);
    return `<button class="tone" data-tone="${attr(color.id)}" ${pressed(isSelected)} style="--tone:${attr(color.hex)}">
      <span class="tone-visual">${color.image ? image(color, 'loading="lazy"') : ""}</span>
      <span class="tone-copy">${dot(color)}${escapeHtml(color.label)}<span class="tone-check" aria-hidden="true">${isSelected ? "✓" : ""}</span></span></button>`;
  }).join("")}</div>
  <div class="palette-options">
    <button class="pill" data-undecided ${pressed(state.undecided)}>Подберём вместе</button>
    <p class="hint">Оттенки на экране приблизительные. Цвет и наличие на дату уточним при согласовании.</p>
  </div><p class="hint feedback" id="palette-limit" aria-live="polite"></p>`;
}

function matches(item) {
  return item.colors?.some(id => state.colors.includes(id));
}

function filterControls(key) {
  if (!state.colors.length) return "";
  return `<div class="pill-list" role="group" aria-label="Фильтр вариантов">
    <button class="pill" data-filter="${key}" data-mode="match" ${pressed(state.filters[key] !== "all")}>По палитре</button>
    <button class="pill" data-filter="${key}" data-mode="all" ${pressed(state.filters[key] === "all")}>Все варианты</button>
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
  const contain = ["napkins", "tablecloths"].includes(key);
  return `<article class="card${current ? " selected" : ""}">
    <button class="image-button card-visual" data-photo="${attr(item.id)}" aria-label="Открыть: ${attr(item.title)}">
      ${image(item, `loading="lazy"${contain ? ' class="contain"' : ""}`)}
      ${item.visualization ? '<small class="visual-label">Визуализация</small>' : ""}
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
  const limit = state.expanded[key] ? rows.length : 9;
  return `<div class="card-grid">${rows.slice(0, limit).map(renderRow).join("")}</div>
    ${rows.length > limit ? `<button class="button secondary show-more" data-more="${key}">Показать ещё ${rows.length - limit}</button>` : ""}`;
}

function noMatches(key) {
  return `<div class="empty"><p>Для выбранных оттенков здесь пока нет точного совпадения.</p>
    <button class="plain" data-filter="${key}" data-mode="all">Посмотреть все варианты ↗</button></div>`;
}

function ceremony() {
  const key = "ceremony";
  const filtered = state.colors.length && state.filters[key] !== "all";
  const groups = catalog.ceremony.filter(group => !filtered || group.variants.some(matches));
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
  return filterControls(key) + grid + extras(key);
}

function flatCollection(key) {
  const list = sectionItems[key];
  const filtered = state.colors.length && state.filters[key] !== "all";
  const exact = list.filter(matches);
  if (key === "presidium" && filtered && !exact.length) {
    const families = catalog.palette.filter(group => group.colors.some(color => state.colors.includes(color.id))).map(group => group.id);
    const similar = list.filter(item => item.toneGroups?.some(group => families.includes(group)));
    if (similar.length) return filterControls(key) + notice("Показываем сочетания близкой гаммы. Точный оттенок можно указать в пожеланиях.") + paginated(key, similar, item => card(item, { key }));
  }
  const rows = filtered ? exact : list;
  return filterControls(key) + (rows.length ? paginated(key, rows, item => card(item, { key })) : noMatches(key));
}

function noteInput(key, label, placeholder = "") {
  return `<label class="field">${escapeHtml(label)}<input data-note="${key}" maxlength="120" value="${attr(state.notes[key] || "")}" placeholder="${attr(placeholder)}"></label>`;
}

function extras(key) {
  const list = catalog.extras[key] || [];
  return `<details class="subsection" data-panel="extras-${key}" ${state.expanded["extras-" + key] ? "open" : ""}>
    <summary>Дополнительный декор</summary>
    <p class="hint">Дополнительные позиции рассчитываются отдельно от комплекта.</p>
    ${list.length ? `<div class="card-grid">${list.map(item => card(item, { key, extra: true })).join("")}</div>` : ""}
    ${noteInput("extras-" + key, "Что ещё добавить?", "Название, количество или пожелание")}
  </details>`;
}

function presidium() {
  return flatCollection("presidium") + `<details class="subsection" data-panel="presidium-wishes" ${state.expanded["presidium-wishes"] ? "open" : ""}>
    <summary>Пожелания к заднику, драпировке и флористике</summary>
    <p class="hint">Укажите желаемые изменения. Декоратор проверит сочетание и наличие.</p>
    <div class="field-grid">${Object.entries(wishParts).map(([key, label]) => noteInput(key, label, "Желаемый оттенок или детали")).join("")}</div>
  </details>` + extras("presidium");
}

function tables() {
  const tabs = guestTabs.filter(key => sectionItems[key].length);
  const mini = state.tab === "guestSets";
  return `<p class="hint selection-hint">В комплект входят композиции и цветные салфетки. Бархатные скатерти доступны по условиям спецпредложения.</p>
    <div class="pill-list" role="group" aria-label="Категории для гостевого стола">
    ${tabs.map(key => `<button class="pill" data-tab="${key}" ${pressed(key === state.tab)}>${key === "guestSets" ? "Готовые сеты" : sectionNames[key]}</button>`).join("")}
    </div>
    ${mini ? notice("Сохраните понравившийся готовый сет. Состав и стоимость уточним по выбранному комплекту.") : ""}
    ${state.tab === "tablecloths" ? notice("Бархатные скатерти доступны по условиям спецпредложения. Форму и нужное количество уточним на вашу дату.") : ""}
    ${flatCollection(state.tab)}
    <details class="subsection" data-panel="ready-sets" ${state.expanded["ready-sets"] ? "open" : ""}>
      <summary>Готовые гостевые сеты</summary>
      <p class="hint">Если удобнее выбрать сервировку целиком, посмотрите готовые сеты Ameli Rental. Такой сет согласуется отдельно. Название понравившегося сета можно указать ниже.</p>
      <a class="plain catalog-link" href="https://catalog.ameli-rental.ru/catalog/gostevye-stoly-bop" target="_blank" rel="noopener">Посмотреть сеты в каталоге ↗</a>
      ${noteInput("ready-set", "Понравившийся сет", "Название или ссылка")}
    </details>${extras("tables")}`;
}

function formatChoice(key) {
  const [id, alternate] = selected(key);
  return [items.get(id)?.title, items.get(alternate)?.title];
}

function tableKeys() {
  const separate = ["compositions", "napkins", "tablecloths"];
  if (!sectionItems.guestSets.length) return separate;
  return state.tab === "guestSets" ? ["guestSets"] : separate;
}

function recapRow(title, value, alt, step, tab = "") {
  return `<div class="recap-row">
    <strong>${escapeHtml(title)}</strong>
    <p>${escapeHtml(value || "Пока не выбрано")}${alt ? `<br>Запасной: ${escapeHtml(alt)}` : ""}</p>
    <button class="plain" data-go="${step}" ${tab ? `data-tab="${attr(tab)}"` : ""} aria-label="Изменить: ${attr(title)}">Изменить ↗</button>
  </div>`;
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
  return `<div class="recap-list">
    ${recapRow("Палитра", paletteText(), "", 0)}
    ${recapRow("Церемония", ...formatChoice("ceremony"), 1)}
    ${recapRow("Президиум", ...formatChoice("presidium"), 2)}
    ${tableKeys().map(key => recapRow(sectionNames[key], ...formatChoice(key), 3, key)).join("")}
    ${state.notes["ready-set"] ? recapRow("Готовый гостевой сет · отдельно", state.notes["ready-set"], "", 3) : ""}
    ${Object.keys(catalog.extras).map(key => {
      const value = [extrasText(key), state.notes["extras-" + key]].filter(Boolean).join(" · ");
      return value ? recapRow("Дополнительно · " + ({ ceremony: "церемония", presidium: "президиум", tables: "гостевые столы" })[key], value, "", ({ ceremony: 1, presidium: 2, tables: 3 })[key]) : "";
    }).join("")}
    ${Object.entries(wishParts).filter(([key]) => state.notes[key]).map(([key, title]) => recapRow("Президиум · " + title.toLowerCase(), state.notes[key], "", 2)).join("")}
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
    <button class="plain" data-go="3">← Назад</button>
    <button class="button secondary" data-download>Скачать подборку</button>
    <button class="button" data-copy>Скопировать подборку</button>
  </div>
  <p class="hint" id="copy-status" role="status"></p>
  <details data-panel="text" ${state.expanded.text ? "open" : ""}>
    <summary>Текст подборки</summary>
    <textarea id="recap-text" class="recap-text" rows="9" readonly aria-label="Текст подборки">${escapeHtml(message())}</textarea>
  </details>`;
}

const screens = [
  ["Выберите палитру", "Отметьте до двух оттенков. По ним конструктор подберёт варианты с готовыми превью.", palette],
  ["Зона церемонии", "Выберите форму, затем посмотрите оттенки прямо в карточке. Можно сохранить основной и один запасной вариант.", ceremony],
  ["Президиум", "Начните с готового оформления стола пары. Пожелания к отдельным деталям можно оставить ниже.", presidium],
  ["Гостевые столы", "Подберите текстиль и композиции. Можно оставить один запасной вариант в каждой категории.", tables],
  ["Ваше оформление", "Проверьте выбор и добавьте детали свадьбы, если они уже известны.", recap],
];

function aside() {
  const ceremonyTitle = formatChoice("ceremony")[0];
  const presidiumTitle = formatChoice("presidium")[0];
  const tableTitles = tableKeys().map(key => formatChoice(key)[0]).filter(Boolean);
  return `<aside class="aside" aria-label="Текущий выбор">
    <h2>Ваша подборка</h2>
    <ul>
      <li><span>Палитра</span><b>${escapeHtml(paletteText())}</b></li>
      <li><span>Церемония</span><b>${escapeHtml(ceremonyTitle || "Пока не выбрана")}</b></li>
      <li><span>Президиум</span><b>${escapeHtml(presidiumTitle || "Пока не выбран")}</b></li>
      <li><span>Гостевые столы</span><b>${escapeHtml(tableTitles.join(" · ") || "Пока не выбраны")}</b></li>
    </ul>
    <button class="button" data-go="next" ${state.step === 0 && !hasPalette() ? "disabled" : ""}>${state.step === 3 ? "Проверить выбор" : "Продолжить"} <span aria-hidden="true">→</span></button>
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
          <button class="plain" data-go="${back}">← Назад</button>
          <button class="button" data-go="next" ${state.step === 0 && !hasPalette() ? "disabled" : ""}>${state.step === 3 ? "Проверить выбор" : "Продолжить"} <span aria-hidden="true">→</span></button>
        </div>` : ""}
      </section>
      ${state.step < 4 ? aside() : ""}
    </div>
  </div>`;
}

function message() {
  const lines = ["SET DECOR · Подборка свадебного оформления", "", "Палитра: " + paletteText()];
  const append = (label, key) => {
    const [primary, alternate] = formatChoice(key);
    if (primary) lines.push(label + ": " + primary);
    if (alternate) lines.push("Запасной вариант: " + alternate);
  };
  append("Церемония", "ceremony");
  append("Президиум", "presidium");
  tableKeys().forEach(key => append(sectionNames[key], key));
  if (state.notes["ready-set"]?.trim()) lines.push("Готовый гостевой сет · отдельно: " + state.notes["ready-set"].trim());
  Object.entries(wishParts).forEach(([key, label]) => {
    if (state.notes[key]?.trim()) lines.push(label + " · пожелания: " + state.notes[key].trim());
  });
  const extrasLabels = { ceremony: "церемония", presidium: "президиум", tables: "гостевые столы" };
  Object.entries(extrasLabels).forEach(([key, label]) => {
    const value = [extrasText(key), state.notes["extras-" + key]?.trim()].filter(Boolean).join(", ");
    if (value) lines.push("Дополнительно · " + label + ": " + value);
  });
  const formLabels = { names: "Имена", date: "Дата", venue: "Площадка", guests: "Количество гостей", comment: "Комментарий" };
  const hasForm = formKeys.some(key => state.form[key]?.trim());
  if (hasForm) {
    lines.push("");
    formKeys.forEach(key => {
      const value = state.form[key]?.trim();
      if (value) lines.push(formLabels[key] + ": " + (key === "date" ? value.split("-").reverse().join(".") : value));
    });
    if (counts()) lines.push(counts());
  }
  return lines.join("\n");
}

function render({ focusHeading = false, target = null } = {}) {
  main.innerHTML = state.step < 0 ? home() : wizard();
  document.querySelector("#home-nav").hidden = state.step >= 0;
  const header = document.querySelector("#header-action");
  header.dataset.go = state.step < 0 ? "start" : "summary";
  header.innerHTML = state.step < 0
    ? 'Собрать декор <span aria-hidden="true">↗</span>'
    : 'Моя подборка <span aria-hidden="true">↗</span>';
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

function transition(action) {
  if (action === "next" && state.step === 0 && !hasPalette()) return;
  if (action === "summary" && !hasPalette()) action = "start";
  const destinations = { home: -1, start: 0, summary: 4, next: state.step + 1 };
  const next = destinations[action] ?? Number(action);
  if (!Number.isInteger(next) || next < -1 || next > 4) return;
  state.step = next;
  state.reached = Math.max(next, state.reached);
  if (next === 4 && action === "summary") state.reached = 4;
  save();
  render({ focusHeading: true });
}

function selectTone(id) {
  const index = state.colors.indexOf(id);
  if (index >= 0) {
    state.colors.splice(index, 1);
  } else if (state.colors.length < 2) {
    state.colors.push(id);
    state.undecided = false;
  } else {
    document.querySelector("#palette-limit").textContent = "Можно выбрать два оттенка. Снимите один из выбранных.";
    notify("Можно выбрать два оттенка. Снимите один из выбранных.");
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
    ${item.visualization ? '<p class="kicker">Визуализация</p>' : ""}
    ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
    ${item.components?.length ? `<ul>${item.components.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul>` : ""}
    ${item.detailsNote ? `<p class="hint">${escapeHtml(item.detailsNote)}</p>` : ""}
    ${item.sourceUrl ? `<a class="plain" href="${attr(item.sourceUrl)}" target="_blank" rel="noopener">Открыть в каталоге ↗</a>` : ""}`;
  if (!dialog.open) dialog.showModal();
}

async function copy() {
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(message());
    status.textContent = "Подборка скопирована.";
  } catch {
    const text = document.querySelector("#recap-text");
    text.closest("details").open = true;
    text.focus();
    text.select();
    status.textContent = "Текст выделен. Скопируйте его через меню или сочетание клавиш.";
  }
}

function download() {
  const url = URL.createObjectURL(new Blob([message()], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "Set Decor — подборка.txt";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  document.querySelector("#copy-status").textContent = "Подборка подготовлена к скачиванию.";
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const data = button.dataset;
  if (data.go !== undefined) transition(data.go);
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
    else options.add(data.extra);
    state.extras[data.key] = [...options];
    save();
    render({ target: { extra: data.extra, key: data.key } });
  }
  if (data.tab) {
    state.tab = data.tab;
    save();
    render({ target: { tab: data.tab } });
  }
  if (data.more) {
    state.expanded[data.more] = true;
    const nextCard = button.previousElementSibling?.children.length;
    render();
    const cards = main.querySelectorAll(".card-grid:first-of-type .card-visual");
    cards[nextCard]?.focus({ preventScroll: true });
  }
  if (data.photo) showImage(data.photo);
  if (data.copy !== undefined) void copy();
  if (data.download !== undefined) download();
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
    document.querySelector("#recap-text").value = message();
  }
});

render();
