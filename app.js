"use strict";

const cover = document.querySelector("#cover");
const lesson = document.querySelector("#lesson");
const home = document.querySelector("#home");
const start = document.querySelector("#start-tour");
const progress = document.querySelector("#progress");
const pageNumber = document.querySelector("#page-number");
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
  pageNumber.textContent = "— " + (current + 2) + " —";
  previous.disabled = current === 0;
  next.disabled = current === tabs.length - 1;
  renderTimer();

  if (focusHeading) pages[current].querySelector("h2").focus();
}

function showBook() {
  cover.hidden = true;
  lesson.hidden = false;
  home.hidden = false;
  progress.hidden = false;
  goTo(current);
  tabs[current].focus();
}

start.addEventListener("click", showBook);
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
    if (lesson.hidden) showBook();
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

const values = document.querySelectorAll("#values button");
const selectionStatus = document.querySelector("#selection-status");
values.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedCount = Array.from(values).filter((value) => value.getAttribute("aria-pressed") === "true").length;
    const selected = button.getAttribute("aria-pressed") === "true";
    if (!selected && selectedCount === 2) {
      selectionStatus.textContent = "2 / 2 değer seçildi. Değiştirmek için önce bir seçimi kaldır.";
      return;
    }
    button.setAttribute("aria-pressed", String(!selected));
    selectionStatus.textContent = (selectedCount + (selected ? -1 : 1)) + " / 2 değer seçildi.";
  });
});

const scenarioButtons = document.querySelectorAll("[data-case]");
const scenarios = document.querySelectorAll("[data-scenario]");
scenarioButtons.forEach((button) => {
  button.addEventListener("click", () => {
    scenarioButtons.forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
    scenarios.forEach((scenario) => { scenario.hidden = scenario.id !== button.dataset.case; });
  });
});

goTo(0);
