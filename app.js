"use strict";

const cover = document.querySelector("#cover");
const lesson = document.querySelector("#lesson");
const home = document.querySelector("#home");
const start = document.querySelector("#start-tour");
const progress = document.querySelector("#progress");
const viewPicker = document.querySelector("#site-view");
const viewKey = "deger-pusulam-gorunum";
const coverArt = document.querySelector(".cover-art");
const themeColor = document.querySelector('meta[name="theme-color"]');
const discoveryPrompt = document.querySelector(".discovery-prompt");
const scenarioArt = document.querySelectorAll(".scenario-art");
const scenarioText = document.querySelectorAll(".scenario-text");
const tablist = document.querySelector(".tabs");
const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
const pages = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
const dots = document.querySelectorAll("#dots span");
const previous = document.querySelector("#prev");
const next = document.querySelector("#next");

const timer = document.querySelector("#timer");
const timerSection = document.querySelector("#timer-section");
const timerDisplay = document.querySelector("#timer-display");
const timerToggle = document.querySelector("#timer-toggle");
const timerReset = document.querySelector("#timer-reset");
const timerBar = document.querySelector("#timer-bar");
const timerStatus = document.querySelector("#timer-status");
const timers = tabs.map((tab) => {
  const duration = Number(tab.dataset.minutes) * 60_000;
  return { duration, remaining: duration };
});

let current = 0;
let deadline = null;
let tick = null;

function applyView(view) {
  const isComic = view === "comic";
  const activeView = isComic ? "comic" : "workshop";
  document.documentElement.dataset.view = activeView;
  viewPicker.value = activeView;
  themeColor.content = isComic ? "#ffd468" : "#104846";
  coverArt.src = isComic ? "gorseller/cizgi-roman/takim-1.webp" : "gorseller/kesfetme.webp";
  coverArt.alt = isComic
    ? "Bir okul basketbol maçında potaya atış yapan öğrenci"
    : "Sınıfta değer kartlarını inceleyen öğrenci";
  discoveryPrompt.open = isComic;
  scenarioArt.forEach((panel) => { panel.open = isComic; });
  scenarioText.forEach((panel) => { panel.open = !isComic; });
}

let savedView = null;
try {
  savedView = localStorage.getItem(viewKey);
} catch {
  // Selection still works when storage is blocked.
}
applyView(savedView);

viewPicker.addEventListener("change", () => {
  applyView(viewPicker.value);
  try {
    localStorage.setItem(viewKey, viewPicker.value);
  } catch {
    // The new view remains active for this page.
  }
});

function renderTimer() {
  const { duration, remaining } = timers[current];
  const seconds = Math.ceil(remaining / 1000);
  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secondsText = String(seconds % 60).padStart(2, "0");
  timerSection.textContent = tabs[current].children[1].textContent;
  timerDisplay.textContent = minutesText + ":" + secondsText;
  timerBar.style.width = (remaining / duration) * 100 + "%";
  timer.classList.toggle("expired", remaining === 0);
  timerStatus.hidden = remaining > 0;
  timerToggle.textContent = deadline !== null ? "Duraklat" : remaining < duration && remaining > 0 ? "Sürdür" : "Başlat";
  timerToggle.disabled = remaining === 0;
}

function pauseTimer() {
  if (deadline !== null) {
    timers[current].remaining = Math.max(0, deadline - performance.now());
    deadline = null;
    clearInterval(tick);
    tick = null;
  }
  renderTimer();
}

function startTimer() {
  deadline = performance.now() + timers[current].remaining;
  tick = window.setInterval(() => {
    timers[current].remaining = Math.max(0, deadline - performance.now());
    if (timers[current].remaining === 0) {
      pauseTimer();
      return;
    }
    renderTimer();
  }, 200);
  renderTimer();
}

function goTo(index, focusHeading = false) {
  if (index < 0 || index >= tabs.length) return;

  if (index !== current) {
    pauseTimer();
    pages[current].classList.remove("turn");
    current = index;
    pages[current].querySelector(".page-content").scrollTop = 0;
    pages[current].classList.add("turn");
  }

  tabs.forEach((tab, i) => {
    const active = i === current;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    pages[i].hidden = !active;
    dots[i].classList.toggle("current", active);
  });
  progress.textContent = "Bölüm " + (current + 1) + " / " + tabs.length;
  previous.disabled = current === 0;
  next.disabled = current === tabs.length - 1;
  renderTimer();

  if (focusHeading) pages[current].querySelector("h2").focus();
}

function startLesson() {
  cover.hidden = true;
  lesson.hidden = false;
  home.hidden = false;
  progress.hidden = false;
  goTo(current);
  tabs[current].focus();
}

start.addEventListener("click", startLesson);
home.addEventListener("click", () => {
  pauseTimer();
  lesson.hidden = true;
  home.hidden = true;
  progress.hidden = true;
  cover.hidden = false;
  start.focus();
});

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => goTo(index));
});
tablist.addEventListener("keydown", (event) => {
  const focused = tabs.indexOf(event.target);
  if (focused === -1) return;
  const destinations = {
    ArrowDown: (focused + 1) % tabs.length,
    ArrowRight: (focused + 1) % tabs.length,
    ArrowUp: (focused - 1 + tabs.length) % tabs.length,
    ArrowLeft: (focused - 1 + tabs.length) % tabs.length,
    Home: 0,
    End: tabs.length - 1
  };
  if (!Object.hasOwn(destinations, event.key)) return;
  event.preventDefault();
  goTo(destinations[event.key]);
  tabs[current].focus();
});

previous.addEventListener("click", () => goTo(current - 1, true));
next.addEventListener("click", () => goTo(current + 1, true));
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.closest("input, textarea, select, button, a, summary, [contenteditable]")) return;

  if (event.key === "ArrowRight") {
    event.preventDefault();
    if (lesson.hidden) startLesson();
    else goTo(current + 1, true);
  }
  if (event.key === "ArrowLeft" && !lesson.hidden) {
    event.preventDefault();
    goTo(current - 1, true);
  }
});

timerToggle.addEventListener("click", () => {
  if (deadline === null) startTimer();
  else pauseTimer();
});
timerReset.addEventListener("click", () => {
  pauseTimer();
  timers[current].remaining = timers[current].duration;
  renderTimer();
});

const ranking = document.querySelector("#ranking-list");
const rankingStatus = document.querySelector("#ranking-status");
const rankingNotes = Array.from(document.querySelectorAll(".ranking-note"), (note) => ({
  title: note.querySelector(".ranking-note-value"),
  input: note.querySelector("textarea")
}));
const notesByValue = new WeakMap();
let drag = null;

function rankValue(item) {
  return item.querySelector(".rank-value").textContent;
}

function updateRanking() {
  Array.from(ranking.children).forEach((item, index) => {
    item.querySelector(".rank-number").textContent = index + 1;
    item.querySelector('[data-move="-1"]').disabled = index === 0;
    item.querySelector('[data-move="1"]').disabled = index === ranking.children.length - 1;
  });

  rankingNotes.forEach(({ title, input }, index) => {
    const item = ranking.children[index];
    title.textContent = rankValue(item);
    const note = notesByValue.get(item) ?? "";
    if (input.value !== note) input.value = note;
  });
}

rankingNotes.forEach(({ input }, index) => {
  input.addEventListener("input", () => {
    notesByValue.set(ranking.children[index], input.value);
  });
});

function placeRank(item, before) {
  if (before === item || before === item.nextElementSibling) return;
  ranking.insertBefore(item, before);
  updateRanking();
}

function announceRank(item) {
  rankingStatus.textContent = rankValue(item) + ", " + item.querySelector(".rank-number").textContent + ". sırada.";
}

function moveRank(button, direction) {
  const row = button.closest(".rank-item");
  const neighbor = direction < 0 ? row.previousElementSibling : row.nextElementSibling;
  if (!neighbor) return;

  placeRank(row, direction < 0 ? neighbor : neighbor.nextElementSibling);
  const focusTarget = button.disabled ? row.querySelector(".rank-grip") : button;
  focusTarget.focus({ preventScroll: true });
  row.scrollIntoView({ block: "nearest", inline: "nearest" });
  announceRank(row);
}

ranking.addEventListener("click", (event) => {
  const button = event.target.closest("[data-move]");
  if (button) moveRank(button, Number(button.dataset.move));
});
ranking.addEventListener("keydown", (event) => {
  const grip = event.target.closest(".rank-grip");
  if (!grip || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
  event.preventDefault();
  moveRank(grip, event.key === "ArrowUp" ? -1 : 1);
});

function placeDraggedRank() {
  const before = Array.from(ranking.children).find((row) => {
    if (row === drag.row) return false;
    const { top, height } = row.getBoundingClientRect();
    return drag.y < top + height / 2;
  });
  placeRank(drag.row, before ?? null);
}

function scrollWhileDragging() {
  const { scroller, row, y } = drag;
  const bounds = scroller === document.scrollingElement
    ? { top: 0, bottom: window.innerHeight }
    : scroller.getBoundingClientRect();
  const top = Math.max(bounds.top, 0);
  const bottom = Math.min(bounds.bottom, window.innerHeight);
  const edge = 60;
  const scrollTop = scroller.scrollTop;

  if (y < top + edge && row.previousElementSibling) {
    scroller.scrollTop -= Math.min(18, (top + edge - y) / 3);
  } else if (y > bottom - edge && row.nextElementSibling) {
    scroller.scrollTop += Math.min(18, (y - bottom + edge) / 3);
  }
  if (scroller.scrollTop !== scrollTop) placeDraggedRank();
  drag.frame = requestAnimationFrame(scrollWhileDragging);
}

ranking.addEventListener("pointerdown", (event) => {
  const grip = event.target.closest(".rank-grip");
  if (!grip || drag || !event.isPrimary || event.button !== 0) return;

  const panel = ranking.closest(".page-content");
  const panelScrolls = getComputedStyle(panel).overflowY === "auto" && panel.scrollHeight > panel.clientHeight;
  const row = grip.closest(".rank-item");
  const restoreFocus = event.pointerType === "mouse" || document.activeElement === grip;
  event.preventDefault();
  if (restoreFocus) grip.focus({ preventScroll: true });
  ranking.setPointerCapture(event.pointerId);
  drag = {
    id: event.pointerId,
    row,
    grip,
    restoreFocus,
    originalNext: row.nextElementSibling,
    scroller: panelScrolls ? panel : document.scrollingElement,
    startY: event.clientY,
    y: event.clientY,
    frame: null
  };
});

ranking.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  drag.y = event.clientY;
  if (drag.frame === null) {
    if (Math.abs(drag.y - drag.startY) < 5) return;
    drag.row.classList.add("is-dragging");
    drag.frame = requestAnimationFrame(scrollWhileDragging);
  }
  placeDraggedRank();
});

function finishRankDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const { row, grip, restoreFocus, originalNext, frame } = drag;
  if (frame !== null) cancelAnimationFrame(frame);
  drag = null;
  row.classList.remove("is-dragging");
  if (event.type !== "pointerup") placeRank(row, originalNext);
  if (restoreFocus) grip.focus({ preventScroll: true });
  if (row.nextElementSibling !== originalNext) announceRank(row);
}

ranking.addEventListener("pointerup", finishRankDrag);
ranking.addEventListener("pointercancel", finishRankDrag);
ranking.addEventListener("lostpointercapture", finishRankDrag);

const scenarioButtons = document.querySelectorAll("[data-case]");
const scenarios = document.querySelectorAll("[data-scenario]");
scenarioButtons.forEach((button) => {
  button.addEventListener("click", () => {
    scenarioButtons.forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
    scenarios.forEach((scenario) => { scenario.hidden = scenario.id !== button.dataset.case; });
  });
});

goTo(0);
