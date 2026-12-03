function initProjectFilters() {
  const filters = document.querySelector("#project-filters");
  const cards = [...document.querySelectorAll(".project-card")];
  const feedback = document.querySelector("#filter-feedback");
  const buttons = [...filters.querySelectorAll("button")];

  function showCategory(category) {
    let visible = 0;
    for (const card of cards) {
      card.hidden = category !== "all" && category !== card.dataset.category;
      if (!card.hidden) visible += 1;
    }
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    }
    feedback.textContent = category ? `Showing ${visible} of ${cards.length} projects` : "Choose a category to see its projects.";
  }

  function revealLinkedCard() {
    const heading = document.getElementById(location.hash.slice(1));
    const card = heading?.closest(".project-card");
    if (!card?.hidden) return;
    showCategory(card.dataset.category);
    heading.scrollIntoView();
  }

  for (const button of buttons) {
    button.addEventListener("click", () => showCategory(button.dataset.filter));
  }
  filters.hidden = false;
  showCategory();
  revealLinkedCard();
  window.addEventListener("hashchange", revealLinkedCard);
}

function initSnowballRange() {
  const range = document.querySelector("#range-scene");
  const canvas = document.querySelector("#range-canvas");
  const effects = document.querySelector("#effects");
  const feedback = document.querySelector("#range-feedback");
  const instructions = document.querySelector("#range-instructions");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let scene;
  let throwing = false;

  // The range and its links work independently of WebGL.
  if (location.protocol !== "file:") {
    import("./range.mjs").then(({ makeRange }) => {
      scene = makeRange(canvas);
      range.dataset.renderer = "three";
      canvas.addEventListener("webglcontextlost", () => {
        scene = undefined;
        delete range.dataset.renderer;
      }, { once: true });
    }).catch(() => {
      delete range.dataset.renderer;
    });
  }
  range.dataset.ready = "";

  function describeControls() {
    instructions.textContent = motion.matches ? "Pick a sign to open a section." : "Pick a sign to throw a snowball.";
    feedback.textContent = motion.matches ? "" : "Snowballs ready";
  }
  describeControls();
  motion.addEventListener("change", describeControls);

  async function flyInOverlay(from, to) {
    const ball = document.createElement("i");
    ball.className = "snowball";
    effects.append(ball);
    const animation = ball.animate([
      { left: `${from.x * 100}%`, top: `${from.y * 100}%`, transform: "translate(-50%, -50%) scale(1.3)" },
      { left: `${(from.x + to.x) * 50}%`, top: `${(from.y + to.y) * 50 - 11}%`, transform: "translate(-50%, -50%) scale(1.05)" },
      { left: `${to.x * 100}%`, top: `${to.y * 100}%`, transform: "translate(-50%, -50%) scale(.66)" },
    ], { duration: 310 });
    try {
      await animation.finished;
    } finally {
      ball.remove();
    }
  }

  function puff(point) {
    for (let n = 0; n < 14; n += 1) {
      const speck = document.createElement("i");
      const angle = n * (Math.PI * 2 / 14);
      const distance = 15 + Math.random() * 33;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      speck.className = "snow-speck";
      speck.style.left = `${point.x * 100}%`;
      speck.style.top = `${point.y * 100}%`;
      effects.append(speck);
      speck.animate([
        { transform: "translate(-50%, -50%) scale(1.6)", opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0 },
      ], { duration: 360, easing: "ease-out" }).finished.then(() => speck.remove(), () => speck.remove());
    }
  }

  range.addEventListener("click", async (event) => {
    const target = event.target.closest(".target");
    if (event.detail === 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || motion.matches) return;
    if (!target && event.target !== range) return;
    if (!Element.prototype.animate) return;

    event.preventDefault();
    if (throwing) return;
    throwing = true;
    const rect = range.getBoundingClientRect();
    const from = { x: .5, y: .91 };
    const point = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
    const initialHash = location.hash;

    try {
      if (scene) {
        try {
          await scene.throwBall(from, point);
        } catch {
          scene = undefined;
          delete range.dataset.renderer;
          await flyInOverlay(from, point);
        }
      } else {
        await flyInOverlay(from, point);
      }

      puff(point);
      if (!target) {
        feedback.textContent = "Missed. Try one of the signs.";
        return;
      }
      target.classList.add("hit");
      feedback.textContent = `Hit: ${target.textContent.trim()}`;
      await new Promise((resolve) => setTimeout(resolve, 290));
      target.classList.remove("hit");
      if (location.hash === initialHash) {
        const section = document.getElementById(target.hash.slice(1));
        if (target.hash === location.hash) section.scrollIntoView();
        else location.hash = target.hash;
        section.focus({ preventScroll: true });
      }
    } finally {
      throwing = false;
    }
  });
}

initProjectFilters();
initSnowballRange();
