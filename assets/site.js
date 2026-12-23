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
