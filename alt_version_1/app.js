"use strict";

function setupNavigation() {
  const screens = [...document.querySelectorAll("main > .screen")];
  const navLinks = [...document.querySelectorAll(".menu a")];
  const sectionJumps = new Map([
    ["#archive-title", document.getElementById("archive-title")],
    ["#range-title", document.getElementById("range-title")]
  ]);

  function showScreen(moveFocus) {
    const hash = window.location.hash;
    if (moveFocus && hash === "#main") return;

    const jump = sectionJumps.get(hash);
    const active = jump?.closest(".screen") || screens.find(screen => "#" + screen.id === hash) || screens[0];
    for (const screen of screens) screen.hidden = screen !== active;

    for (const link of navLinks) {
      if (link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }

    if (jump) {
      const positionJump = () => {
        jump.focus({ preventScroll: true });
        jump.scrollIntoView({ block: "start" });
      };
      if (moveFocus) positionJump();
      else requestAnimationFrame(positionJump);
    } else if (moveFocus) {
      document.getElementById(active.getAttribute("aria-labelledby")).focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }

  showScreen(false);
  window.addEventListener("hashchange", () => showScreen(true));
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hash !== window.location.hash || link.hash === "#main") return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showScreen(true);
  });
}

function setupPortrait(onSelect) {
  const stage = document.querySelector(".portrait-stage");
  const controls = document.querySelector(".portrait-controls");
  const choices = [...controls.querySelectorAll("button")].map(button => ({
    button,
    image: document.getElementById(button.getAttribute("aria-controls")),
    caption: button.dataset.caption
  }));
  const caption = document.querySelector(".portrait-label");
  const canTilt = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  for (const choice of choices) {
    choice.button.addEventListener("click", () => {
      for (const entry of choices) {
        const selected = choice === entry;
        entry.image.hidden = !selected;
        entry.button.setAttribute("aria-pressed", String(selected));
      }
      caption.textContent = choice.caption;
      onSelect(choice.button.dataset.portrait);
    });
  }
  controls.hidden = false;

  function resetTilt() {
    stage.style.removeProperty("--tilt-x");
    stage.style.removeProperty("--tilt-y");
  }

  stage.addEventListener("pointermove", event => {
    if (!canTilt.matches || event.pointerType !== "mouse") return;
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    stage.style.setProperty("--tilt-x", (-y * 9) + "deg");
    stage.style.setProperty("--tilt-y", (x * 9) + "deg");
  });
  stage.addEventListener("pointerleave", resetTilt);
  canTilt.addEventListener("change", resetTilt);
}

function setupTargetRange() {
  const range = document.querySelector(".target-range");
  const field = range.querySelector(".range-field");
  const canvas = range.querySelector(".range-canvas");
  const flight = range.querySelector(".range-flight");
  const targets = range.querySelector(".range-targets");
  const settingLabel = range.querySelector(".range-setting");
  const itemLabel = range.querySelector(".range-item");
  const instructions = document.getElementById("range-instructions");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const loadouts = {
    sketch: { setting: "Painted hills", item: "Paper airplane", verb: "Fly a paper airplane", duration: 540, arc: .10 },
    winter: { setting: "Norwegian snowfield", item: "Snowball", verb: "Throw a snowball", duration: 460, arc: .15 },
    kratos: { setting: "Greek hillside", item: "Throwing axe", verb: "Throw an axe", duration: 520, arc: .09 },
    bond: { setting: "Estate at dusk", item: "Pulse blaster", verb: "Fire a pulse", duration: 290, arc: 0 }
  };
  let renderer;
  let activeShot;

  function useFlatRange() {
    renderer = undefined;
    delete range.dataset.renderer;
  }

  const whenVisible = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    whenVisible.disconnect();
    import("./range.mjs").then(({ makeRange }) => {
      renderer = makeRange(canvas, range.dataset.theme);
      range.dataset.renderer = "three";
    }).catch(useFlatRange);
  });
  whenVisible.observe(range);
  canvas.addEventListener("webglcontextlost", useFlatRange);

  function updateInstructions() {
    instructions.textContent = reduceMotion.matches
      ? "Choose a sign to open a section."
      : loadouts[range.dataset.theme].verb + " at a sign to open that section.";
  }

  function selectTheme(theme) {
    if (theme === range.dataset.theme) return;
    activeShot?.abort();
    range.dataset.theme = theme;
    const { setting, item } = loadouts[theme];
    settingLabel.textContent = setting;
    itemLabel.textContent = item;
    updateInstructions();
    renderer?.setTheme(theme);
  }

  function animateFlat(from, to, { duration, arc, signal }) {
    const { width, height } = field.getBoundingClientRect();
    const { x, y } = from;
    const dx = (to.x - x) * width;
    const dy = (to.y - y) * height;
    flight.style.left = `${x * 100}%`;
    flight.style.top = `${y * 100}%`;
    flight.hidden = false;
    const animation = flight.animate([
      { transform: "translate(-50%, -50%) scale(1.3)" },
      { transform: `translate(-50%, -50%) translate(${dx / 2}px, ${dy / 2 - arc * height}px)` },
      { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.5)` }
    ], { duration });
    signal.addEventListener("abort", () => animation.cancel(), { once: true });
    return animation.finished.catch(() => {}).finally(() => { flight.hidden = true; });
  }

  targets.addEventListener("click", async event => {
    const target = event.target.closest("a");
    if (!target || reduceMotion.matches || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (activeShot) return;

    const shot = new AbortController();
    activeShot = shot;
    const { signal } = shot;
    const startingHash = window.location.hash;
    const { left, top, width, height } = field.getBoundingClientRect();
    const mark = target.querySelector(".range-bullseye").getBoundingClientRect();
    const from = { x: .5, y: .91 };
    const to = { x: (mark.left + mark.width / 2 - left) / width, y: (mark.top + mark.height / 2 - top) / height };
    const options = { ...loadouts[range.dataset.theme], signal };

    try {
      if (renderer) {
        const rendered = await renderer.launch(from, to, options);
        if (!rendered && !signal.aborted) await animateFlat(from, to, options);
      } else {
        await animateFlat(from, to, options);
      }

      if (!signal.aborted) {
        target.classList.add("is-hit");
        await new Promise(resolve => setTimeout(resolve, 135));
      }
    } finally {
      target.classList.remove("is-hit");
      if (activeShot === shot) activeShot = undefined;
      if (!signal.aborted && window.location.hash === startingHash) window.location.hash = target.hash;
    }
  });

  window.addEventListener("hashchange", () => activeShot?.abort());
  reduceMotion.addEventListener("change", () => {
    activeShot?.abort();
    updateInstructions();
  });
  updateInstructions();
  return selectTheme;
}

function setupInterestPhotos() {
  const hover = window.matchMedia("(hover: hover)");

  for (const card of document.querySelectorAll(".interest")) {
    let timer;

    card.addEventListener("pointerenter", event => {
      if (!hover.matches || event.pointerType === "touch") return;

      clearTimeout(timer);
      card.classList.remove("is-revealing");
      // Reflow restarts the fade when the pointer reenters the card.
      void card.offsetWidth;
      card.classList.add("is-revealing");
      timer = setTimeout(() => card.classList.remove("is-revealing"), 6100);
    });
  }
}

function setupProjects() {
  const browser = document.querySelector(".project-browser");
  const controls = browser.querySelector(".browser-controls");
  const filters = browser.querySelector(".project-filters");
  const list = browser.querySelector(".project-list");
  const details = browser.querySelector(".project-details");
  const back = details.querySelector(".project-back");
  const count = document.querySelector(".project-count");
  const mobile = window.matchMedia("(max-width: 53rem)");
  const categories = [
    "All", "Cloud", "Full Stack", "Graphics & Vision", "Geospatial",
    "Machine Learning", "Parallel & Concurrent", "Programming Languages"
  ];
  const projects = [...details.querySelectorAll(".project-card")].map(card => {
    const heading = document.getElementById(card.getAttribute("aria-labelledby"));
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = heading.textContent;
    button.setAttribute("aria-controls", "project-details");
    row.append(button);
    list.append(row);
    return { card, heading, category: card.dataset.category, row, button };
  });
  let activeCategory = "All";
  let activeProject = projects[0];

  function select(project) {
    activeProject = project;
    for (const entry of projects) {
      const selected = entry === activeProject;
      entry.card.hidden = !selected;
      entry.button.setAttribute("aria-pressed", String(selected));
    }
  }

  function closeDetails(restoreFocus = false) {
    browser.classList.remove("is-inspecting");
    back.hidden = true;
    if (restoreFocus) activeProject.button.focus();
  }

  for (const project of projects) {
    project.button.addEventListener("click", () => {
      select(project);
      if (!mobile.matches) return;
      browser.classList.add("is-inspecting");
      back.hidden = false;
      details.scrollIntoView({ block: "start" });
      project.heading.focus({ preventScroll: true });
    });
  }

  back.addEventListener("click", () => closeDetails(true));
  mobile.addEventListener("change", () => {
    const focusWasInDetails = details.contains(document.activeElement);
    closeDetails(focusWasInDetails);
  });

  const filterButtons = categories.map(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    filters.append(button);
    button.addEventListener("click", () => showCategory(category));
    return { category, button };
  });

  function showCategory(category) {
    activeCategory = category;
    const visible = projects.filter(project => category === "All" || project.category === category);
    for (const project of projects) project.row.hidden = !visible.includes(project);
    for (const entry of filterButtons) {
      entry.button.setAttribute("aria-pressed", String(entry.category === activeCategory));
    }
    if (!visible.includes(activeProject)) select(visible[0]);
    count.textContent = visible.length + (visible.length === 1 ? " project" : " projects");
  }

  select(activeProject);
  showCategory(activeCategory);
  controls.hidden = false;
  count.hidden = false;
  browser.classList.add("is-enhanced");
}

setupPortrait(setupTargetRange());
setupInterestPhotos();
setupProjects();
setupNavigation();
