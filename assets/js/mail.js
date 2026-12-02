/* Respaldo para enlaces mailto.
   El mailto se abre siempre (Gmail en Chrome, app de correo, selector en el celular).
   Si después de un momento la página no perdió el foco, asumimos que no hay
   proveedor de correo configurado: copiamos la dirección y avisamos. */
(function () {
  var WAIT = 1200;
  var toast;

  function showToast(email, copied) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'mail-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = '';
    if (copied) {
      toast.appendChild(document.createTextNode('Correo copiado: ' + email));
    } else {
      // Sin permiso para copiar solos: ofrecemos un botón (nuevo clic = permiso).
      toast.appendChild(document.createTextNode('Escríbenos a ' + email + ' '));
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Copiar';
      btn.addEventListener('click', function () {
        copy(email).then(function () { showToast(email, true); }, function () {});
      });
      toast.appendChild(btn);
    }
    toast.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('is-on'); }, copied ? 3500 : 8000);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a) return;
    var email = decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
    var left = false;
    function onLeave() { left = true; }
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onLeave);
    setTimeout(function () {
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onLeave);
      if (left || document.hidden) return; // se abrió Gmail, una app o el selector
      copy(email).then(function () { showToast(email, true); }, function () { showToast(email, false); });
    }, WAIT);
  });
})();
