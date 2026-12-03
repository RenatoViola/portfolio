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
  const canvas = range.querySelector(".range-canvas");
  const flight = range.querySelector(".range-flight");
  const launcher = range.querySelector(".range-launcher");
  const preview = range.querySelector(".range-trajectory");
  const path = preview.querySelector("polyline");
  const targets = [...range.querySelectorAll(".range-targets a")];
  const settingLabel = range.querySelector(".range-setting");
  const itemLabel = range.querySelector(".range-item");
  const status = range.querySelector(".range-status");
  const instructions = document.getElementById("range-instructions");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const launchPoint = { x: .5, y: .86 };
  const loadouts = {
    sketch: { setting: "Painted hills", item: "Paper airplane", duration: 680, arc: .10 },
    winter: { setting: "Norwegian snowfield", item: "Snowball", duration: 590, arc: .14 },
    kratos: { setting: "Greek hillside", item: "Throwing axe", duration: 640, arc: .09 },
    bond: { setting: "Estate at dusk", item: "Pulse blaster", duration: 330, arc: 0 }
  };
  let renderer;
  let aimingPointer;
  let aimedTarget;
  let activeShot;

  function useFlatRange() {
    renderer = undefined;
    delete range.dataset.renderer;
  }

  const whenVisible = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    whenVisible.disconnect();
    import("./range.mjs").then(({ makeRange }) => {
      renderer = makeRange(canvas, range.dataset.theme, launchPoint);
      range.dataset.renderer = "three";
    }).catch(useFlatRange);
  });
  whenVisible.observe(range);
  canvas.addEventListener("webglcontextlost", useFlatRange);

  function stopAiming() {
    if (aimingPointer === undefined) return;
    const pointer = aimingPointer;
    aimingPointer = undefined;
    if (launcher.hasPointerCapture(pointer)) launcher.releasePointerCapture(pointer);
    aimedTarget?.classList.remove("is-aimed");
    aimedTarget = undefined;
    preview.setAttribute("hidden", "");
    delete range.dataset.aiming;
  }

  function cancelInteraction() {
    stopAiming();
    activeShot?.abort();
  }

  function selectTheme(theme) {
    if (theme === range.dataset.theme) return;
    cancelInteraction();
    status.textContent = "";
    range.dataset.theme = theme;
    const { setting, item } = loadouts[theme];
    settingLabel.textContent = setting;
    itemLabel.textContent = item;
    renderer?.setTheme(theme);
  }

  function makeTrajectory(to) {
    const arc = loadouts[range.dataset.theme].arc;
    return progress => ({
      x: launchPoint.x + (to.x - launchPoint.x) * progress,
      y: launchPoint.y + (to.y - launchPoint.y) * progress - 4 * arc * progress * (1 - progress)
    });
  }

  function sampleTrajectory(trajectory) {
    return Array.from({ length: 25 }, (_, index) => trajectory(index / 24));
  }

  function readAim(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = (event.clientY - top) / height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;

    const distance = Math.hypot((x - launchPoint.x) * width, (y - launchPoint.y) * height);
    const target = targets.find(sign => {
      const bounds = sign.getBoundingClientRect();
      return event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    });
    return { point: { x, y }, target, distance };
  }

  function updateAim(event) {
    const aim = readAim(event);
    aimedTarget?.classList.remove("is-aimed");
    aimedTarget = aim?.target;
    aimedTarget?.classList.add("is-aimed");
    preview.toggleAttribute("hidden", !aim);
    if (!aim) return;

    const endpoint = aim.distance >= 24 ? aim.point : { x: .5, y: .44 };
    const points = sampleTrajectory(makeTrajectory(endpoint));
    path.setAttribute("points", points.map(({ x, y }) => `${x},${y}`).join(" "));
  }

  function animateFlat(trajectory, { duration, signal }) {
    flight.hidden = false;
    const frames = sampleTrajectory(trajectory).map(({ x, y }, index) => ({
      left: `${x * 100}%`,
      top: `${y * 100}%`,
      transform: `translate(-50%, -50%) scale(${1.35 - .85 * index / 24})`
    }));
    const animation = flight.animate(frames, { duration });
    signal.addEventListener("abort", () => animation.cancel(), { once: true });
    return animation.finished.catch(() => {}).finally(() => { flight.hidden = true; });
  }

  async function launch({ point, target }) {
    const shot = new AbortController();
    activeShot = shot;
    const { signal } = shot;
    const startingHash = window.location.hash;
    const options = { ...loadouts[range.dataset.theme], signal };
    const trajectory = makeTrajectory(point);

    try {
      if (!reduceMotion.matches) {
        range.dataset.flying = "";
        const rendered = await renderer?.launch(trajectory, options);
        if (!rendered && !signal.aborted) await animateFlat(trajectory, options);
        delete range.dataset.flying;
      }

      if (signal.aborted || window.location.hash !== startingHash) return;
      if (!target) {
        status.textContent = "Missed. Aim at a sign.";
        return;
      }

      target.classList.add("is-hit");
      await new Promise(resolve => setTimeout(resolve, 160));
      if (!signal.aborted && window.location.hash === startingHash) window.location.hash = target.hash;
    } finally {
      target?.classList.remove("is-hit");
      delete range.dataset.flying;
      activeShot = undefined;
    }
  }

  launcher.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || activeShot || aimingPointer !== undefined) return;
    event.preventDefault();
    launcher.setPointerCapture(event.pointerId);
    aimingPointer = event.pointerId;
    status.textContent = "";
    range.dataset.aiming = "";
    updateAim(event);
  });
  launcher.addEventListener("pointermove", event => {
    if (event.pointerId === aimingPointer) updateAim(event);
  });
  launcher.addEventListener("pointerup", event => {
    if (event.pointerId !== aimingPointer) return;
    const aim = readAim(event);
    stopAiming();
    if (aim && aim.distance >= 24) void launch(aim);
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    launcher.addEventListener(type, event => {
      if (event.pointerId === aimingPointer) stopAiming();
    });
  }

  window.addEventListener("keydown", event => {
    if (event.key === "Escape" && aimingPointer !== undefined) stopAiming();
  });
  window.addEventListener("blur", cancelInteraction);
  window.addEventListener("hashchange", cancelInteraction);
  reduceMotion.addEventListener("change", cancelInteraction);

  launcher.style.left = `${launchPoint.x * 100}%`;
  launcher.style.top = `${launchPoint.y * 100}%`;
  launcher.hidden = false;
  range.dataset.throwing = "";
  instructions.textContent = "Hold the item, drag to aim, then release to throw. Hit a sign to open its section.";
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
