

 
(function () {
  'use strict';

  var retry = document.getElementById('retry');
  var note = document.getElementById('net-note');
  if (!retry) { return; }

  function setReady(ready) {
    if (ready) { retry.removeAttribute('aria-disabled'); }
    else { retry.setAttribute('aria-disabled', 'true'); }
  }

  retry.addEventListener('click', function (ev) {
    ev.preventDefault();
    if (retry.getAttribute('aria-disabled') === 'true') { return; }
     
    location.reload();
  });

  setReady(navigator.onLine !== false);

  window.addEventListener('online', function () {
    setReady(true);
    if (note) { note.hidden = false; }
  });
  window.addEventListener('offline', function () {
    setReady(false);
    if (note) { note.hidden = true; }
  });
})();
