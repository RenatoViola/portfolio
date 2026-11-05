const portrait = document.querySelector('#portrait-card');
const story = document.querySelector('#portrait-story');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

function resetPortrait() {
  portrait.style.setProperty('--rx', '0deg');
  portrait.style.setProperty('--ry', '0deg');
}

portrait.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || !finePointer.matches || portrait.getAttribute('aria-expanded') === 'true') return;
  const rect = portrait.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  portrait.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
  portrait.style.setProperty('--ry', `${(x - 0.5) * 7}deg`);
  portrait.style.setProperty('--mx', `${x * 100}%`);
  portrait.style.setProperty('--my', `${y * 100}%`);
});
portrait.addEventListener('pointerleave', resetPortrait);
portrait.addEventListener('blur', resetPortrait);
reducedMotion.addEventListener('change', resetPortrait);
finePointer.addEventListener('change', resetPortrait);

function toggleStory(open) {
  portrait.setAttribute('aria-expanded', String(open));
  portrait.setAttribute('aria-label', open ? 'Close the introduction about Renato' : 'A little more about Renato');
  story.hidden = !open;
  resetPortrait();
}

portrait.addEventListener('click', () => toggleStory(portrait.getAttribute('aria-expanded') !== 'true'));
portrait.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') toggleStory(false);
});

if ('IntersectionObserver' in window) {
  const sectionLinks = [...document.querySelectorAll('.main-nav a')];
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      sectionLinks.forEach((link) => {
        if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-10% 0px -60% 0px', threshold: 0 });
  document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
}
