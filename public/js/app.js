document.addEventListener('submit', function (event) {
  const button = event.submitter;
  if (event.defaultPrevented || !button) return;

  setTimeout(function () {
    button.dataset.label = button.textContent;
    button.textContent = 'Please wait...';
    button.disabled = true;
  }, 0);
});

window.addEventListener('pageshow', function () {
  document.querySelectorAll('button[data-label]').forEach(function (button) {
    button.textContent = button.dataset.label;
    button.disabled = false;
  });
});
