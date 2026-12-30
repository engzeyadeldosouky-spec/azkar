





 
(function () {
  'use strict';

  if (!('serviceWorker' in navigator) || !window.isSecureContext) { return; }

  function ping(reg) {
    try {
      if (reg && reg.active) { reg.active.postMessage({ type: 'binyan-check' }); }
    } catch (e) {   }
  }

  function register() {
    navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })
      .then(function (reg) {
        ping(reg);
         
        navigator.serviceWorker.addEventListener('controllerchange', function () { ping(reg); });
      })
      .catch(function () {
         
      });
  }

  if (document.readyState === 'complete') { register(); }
  else { window.addEventListener('load', register); }
})();
