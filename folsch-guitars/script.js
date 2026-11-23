// Folsch Guitars — interacciones
// Todo el código está protegido contra elementos que no existen en la página actual
// (por ejemplo, el formulario solo está en index.html), así un elemento ausente
// nunca vuelve a detener el resto del script.
// Avisa al script en línea del <head> que este archivo cargó (si no llega, el contenido se muestra igual)
window.folschReady = true;

document.addEventListener('DOMContentLoaded', () => {

  // ---------- Año dinámico en el footer ----------
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---------- Header: fondo sólido al hacer scroll ----------
  const header = document.getElementById('site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------- Menú móvil ----------
  const navToggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');

  // Mientras el menú móvil está abierto, el resto de la página queda "inerte":
  // no se puede entrar con Tab ni lo lee un lector de pantalla (queda detrás del menú).
  const pageParts = Array.from(document.querySelectorAll('.skip-link, main, footer'));

  const setMobileMenu = (open) => {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open);
    pageParts.forEach((el) => { el.inert = open; });
    if (open) {
      const first = nav.querySelector('a, button');
      if (first) setTimeout(() => first.focus(), 60);  // tras empezar la transición de visibilidad
    }
  };

  // Si se agranda la ventana (o se gira el dispositivo) con el menú abierto, se cierra solo
  window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => {
    if (e.matches) setMobileMenu(false);
  });

  if (navToggle && nav) {
    navToggle.addEventListener('click', () => setMobileMenu(!nav.classList.contains('is-open')));
  }

  // ---------- Dropdowns (Guitarras, Bajos) ----------
  const dropdowns = Array.from(document.querySelectorAll('.has-dropdown'))
    .map((item) => ({
      item,
      trigger: item.querySelector('.dropdown-trigger'),
      menu: item.querySelector('.dropdown-menu'),
    }))
    .filter((d) => d.trigger && d.menu);

  const closeDropdown = (d) => {
    d.menu.classList.remove('is-open');
    d.trigger.setAttribute('aria-expanded', 'false');
  };
  const closeAllDropdowns = (except) => {
    dropdowns.forEach((d) => { if (d !== except) closeDropdown(d); });
  };

  dropdowns.forEach((d) => {
    d.trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = d.menu.classList.toggle('is-open');
      d.trigger.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) closeAllDropdowns(d);
    });
    d.menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        closeDropdown(d);
        setMobileMenu(false);
      });
    });
  });

  // Links normales del nav también cierran el menú móvil
  if (nav) {
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });
  }

  document.addEventListener('click', (e) => {
    dropdowns.forEach((d) => { if (!d.item.contains(e.target)) closeDropdown(d); });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeAllDropdowns();
    if (nav && nav.classList.contains('is-open')) {
      setMobileMenu(false);
      if (navToggle) navToggle.focus();
    }
  });

  // ---------- Animación de entrada al hacer scroll ----------
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ---------- Botones que precargan un mensaje en el formulario ----------
  document.querySelectorAll('[data-prefill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msg = document.getElementById('message');
      if (!msg) return;
      const current = msg.value.trim();
      // No pisa lo que la persona escribió; sí reemplaza un mensaje precargado por otro botón
      if (current && msg.dataset.autofill !== current) return;
      msg.value = btn.dataset.prefill;
      msg.dataset.autofill = btn.dataset.prefill.trim();
      msg.dispatchEvent(new Event('input'));  // actualiza el contador
    });
  });

  // ---------- Formulario de contacto ----------
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const CONTACT_EMAIL = 'folschguitars@gmail.com';

  const say = (msg, type) => {
    if (!status) return;
    // Los errores interrumpen al lector de pantalla; el resto se anuncia con calma
    status.setAttribute('role', type === 'error' ? 'alert' : 'status');
    status.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
    status.textContent = msg;
    status.className = 'form-status' + (type ? ' is-' + type : '');
  };

    if (form) {
    const f = form.elements;
    const MAX_MSG = 1000;
    const countEl = document.getElementById('message-count');

    // --- Filtros en vivo: lo que no se permite, ni siquiera se escribe (también al pegar) ---
    f.name.addEventListener('input', () => {
      f.name.value = f.name.value
        .replace(/[^\p{L}\s'’-]/gu, '')   // solo letras (con tildes y ñ), espacio, ' y -
        .replace(/^[\s'’-]+/, '')          // no puede empezar con espacio o símbolo
        .replace(/\s{2,}/g, ' ');          // sin espacios dobles
    });
    f.phone.addEventListener('input', () => {
      f.phone.value = f.phone.value.replace(/\D/g, '');   // solo dígitos
    });
    // --- hCaptcha (opcional): se activa al poner la clave pública en data-hcaptcha-sitekey del <form> ---
    const siteKey = (form.dataset.hcaptchaSitekey || '').trim();
    const captchaSlot = document.getElementById('hcaptcha-slot');
    let captchaId = null;
    if (siteKey && captchaSlot) {
      window.folschCaptchaReady = () => {
        captchaId = window.hcaptcha.render(captchaSlot, { sitekey: siteKey, theme: 'dark', hl: 'es' });
      };
      const cs = document.createElement('script');
      cs.src = 'https://js.hcaptcha.com/1/api.js?render=explicit&onload=folschCaptchaReady&recaptchacompat=off&hl=es';
      cs.async = true;
      cs.defer = true;
      document.head.appendChild(cs);
    }

    const updateCount = () => {
      if (!countEl) return;
      const n = f.message.value.length;
      countEl.textContent = n + ' / ' + MAX_MSG;
      countEl.classList.toggle('is-near', n >= MAX_MSG * 0.9);
    };
    f.message.addEventListener('input', updateCount);
    updateCount();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Campo trampa anti-spam: si lo llenó un bot, se ignora en silencio
      if (form.elements.botcheck && form.elements.botcheck.value) return;

      // Validación con mensajes en español (el navegador ya limita el largo; esto es la segunda barrera)
      const name = f.name.value.replace(/\s+/g, ' ').trim();
      const email = f.email.value.trim();
      const phone = f.phone.value.trim();
      const message = f.message.value.trim();

      ['name', 'email', 'phone', 'message'].forEach((k) => f[k].removeAttribute('aria-invalid'));
      const fail = (field, msg) => {
        say(msg, 'error');
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      };

      if (!/^\p{L}[\p{L}\s'’-]{1,59}$/u.test(name)) return fail(f.name, 'El nombre debe tener solo letras (entre 2 y 60 caracteres).');
      if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(f.email, 'Revisa tu correo: parece que no es válido.');
      if (phone && !/^\d{9,11}$/.test(phone)) return fail(f.phone, 'El teléfono debe tener solo números (entre 9 y 11 dígitos).');
      if (message.length > MAX_MSG) return fail(f.message, 'El mensaje es muy largo: el máximo es ' + MAX_MSG + ' caracteres.');

      if (captchaId !== null && !window.hcaptcha.getResponse(captchaId)) {
        say('Marca la casilla de verificación para enviar el mensaje.', 'error');
        return;
      }

      // Se envía la versión ya limpia
      f.name.value = name;

      const endpoint = (form.dataset.endpoint || '').trim();

      // Modo directo: envía a Formspree / Web3Forms / endpoint propio
      if (endpoint) {
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        say('Enviando…', '');
        // Web3Forms valida el token en el campo "h-captcha-response": se envía explícitamente
        const payload = new FormData(form);
        if (captchaId !== null) {
          payload.set('h-captcha-response', window.hcaptcha.getResponse(captchaId));
          payload.delete('g-recaptcha-response');
        }
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: payload,
          });
          let data = null;
          try { data = await res.json(); } catch (_) { /* respuesta sin JSON */ }
          if (!res.ok || !data || data.success !== true) {
            console.warn('Formulario: el servicio respondió', res.status, data);  // ayuda a diagnosticar
            throw new Error('Respuesta no válida');
          }
          form.reset();
          if (captchaId !== null) window.hcaptcha.reset(captchaId);
          updateCount();   // vuelve el contador a 0 / 1000
          say('¡Gracias! Recibimos tu mensaje y te responderemos pronto.', 'ok');
        } catch (err) {
          if (!(err instanceof Error && err.message === 'Respuesta no válida')) console.warn('Formulario: fallo de red o bloqueo', err);
          say('No pudimos enviar el mensaje. Escríbenos a ' + CONTACT_EMAIL + ' o por Instagram.', 'error');
        } finally {
          submitBtn.disabled = false;
        }
        return;
      }

      // Modo de respaldo: abre el correo del visitante con los datos cargados
      const subject = encodeURIComponent('Consulta de ' + name + ' — Folsch Guitars');
      const body = encodeURIComponent(
        'Nombre: ' + name + '\nCorreo: ' + email + '\nTeléfono: ' + phone + '\n\nMensaje:\n' + message
      );
      say('Abriendo tu correo… si no se abre, escríbenos a ' + CONTACT_EMAIL, '');
      window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + subject + '&body=' + body;
    });
  }
});