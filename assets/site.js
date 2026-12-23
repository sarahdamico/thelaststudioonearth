// Opens and closes the navigation menu on narrow screens.
document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.site-header');
  const button = header && header.querySelector('.menu-button');
  if (!button) return;

  button.addEventListener('click', () => {
    const isOpen = header.classList.toggle('menu-open');
    button.setAttribute('aria-expanded', String(isOpen));
  });
});

// Scrolls a screenshot strip a screenful at a time with its arrow buttons, hiding each arrow at its end.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.shots').forEach((shots) => {
    const track = shots.querySelector('.shots-track');
    const previous = shots.querySelector('.shots-prev');
    const next = shots.querySelector('.shots-next');
    if (!track || !previous || !next) return;

    const page = () => track.clientWidth * 0.8;
    previous.addEventListener('click', () => track.scrollBy({ left: -page() }));
    next.addEventListener('click', () => track.scrollBy({ left: page() }));

    const updateArrows = () => {
      previous.hidden = track.scrollLeft <= 4;
      next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    };
    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    updateArrows();
  });
});