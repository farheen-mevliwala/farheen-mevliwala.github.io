/* =========================================================
   Farheen: sustainability consulting website
   ========================================================= */
(() => {
  'use strict';

  /* ---------- EDIT THESE ----------
     email:        where messages from the contact form should arrive.
                   It also appears in the contact section once filled in.
     formEndpoint: where the form sends messages. It is set to FormSubmit, which
                   forwards each message to your inbox (see the note in the chat).
                   Leave it empty to fall back to opening the visitor's email app. */
  const CONFIG = {
    email: 'farheen@artishome.org',
    formEndpoint: 'https://formsubmit.co/ajax/farheen@artishome.org'
  };

  /* ---------- Contact details (only shown when filled in) ---------- */
  const contactList = document.getElementById('contact-list');
  const emailRow = document.getElementById('contact-email-row');

  if (CONFIG.email) {
    const link = emailRow.querySelector('[data-email]');
    link.href = 'mailto:' + CONFIG.email;
    link.textContent = CONFIG.email;
    emailRow.hidden = false;
  }
  contactList.hidden = emailRow.hidden;

  /* ---------- Play the About picture once when it scrolls into view ---------- */
  const art = document.querySelector('.about-art');
  if (art) {
    if ('IntersectionObserver' in window) {
      const artObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            art.classList.add('in-view');
            obs.disconnect();
          }
        });
      }, { threshold: 0.4 });
      artObserver.observe(art);
    } else {
      art.classList.add('in-view');
    }
  }

  /* ---------- Footer year ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Header border once the page scrolls ---------- */
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.nav-toggle-label').textContent = open ? 'Close' : 'Menu';
  };

  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- Highlight the current section in the nav ---------- */
  const navLinks = [...nav.querySelectorAll('ul a')];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            const match = a.getAttribute('href') === '#' + entry.target.id;
            if (match) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
  }

  /* ---------- Buttons that pre-select a topic in the form ---------- */
  const topicSelect = document.getElementById('topic');
  document.querySelectorAll('[data-topic]').forEach((el) => {
    el.addEventListener('click', () => {
      topicSelect.value = el.dataset.topic;
      if (topicSelect.closest('.field').classList.contains('invalid')) showError(topicSelect, '');
    });
  });

  /* ---------- Contact form ---------- */
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');

  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Please enter your name.' : ''),
    email: (v) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.',
    topic: (v) => (v ? '' : 'Please choose what you are interested in.'),
    message: (v) =>
      v.trim().length < 10 ? 'Please write a sentence or two so I can understand what you need.' : ''
  };

  function showError(field, message) {
    const wrapper = field.closest('.field');
    const errorEl = document.getElementById(field.id + '-error');
    wrapper.classList.toggle('invalid', Boolean(message));
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (errorEl) errorEl.textContent = message;
    if (message) field.setAttribute('aria-describedby', field.id + '-error');
    else field.removeAttribute('aria-describedby');
  }

  const validateField = (field) => {
    const rule = rules[field.name];
    if (!rule) return true;
    const message = rule(field.value);
    showError(field, message);
    return !message;
  };

  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.closest('.field').classList.contains('invalid')) validateField(field);
    });
  });

  const setStatus = (text, type) => {
    statusEl.textContent = text;
    statusEl.className = 'form-status' + (type ? ' ' + type : '');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setStatus('', '');

    const fields = Object.keys(rules).map((name) => form.elements[name]);
    const results = fields.map(validateField);
    if (results.includes(false)) {
      const firstInvalid = fields.find((f) => f.getAttribute('aria-invalid') === 'true');
      if (firstInvalid) firstInvalid.focus();
      setStatus('Please fix the highlighted fields and send again.', 'fail');
      return;
    }

    const data = new FormData(form);

    // Spam trap: real visitors never see or fill this hidden field
    if (data.get('_honey')) {
      form.reset();
      setStatus('Thank you, your message is sent. I will be in touch soon.', 'ok');
      return;
    }
    data.set('_subject', 'Website inquiry: ' + data.get('topic'));
    data.set('_template', 'table');

    // Option A: send through a form service such as Formspree
    if (CONFIG.formEndpoint) {
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      setStatus('Sending...', '');
      try {
        const response = await fetch(CONFIG.formEndpoint, {
          method: 'POST',
          body: data,
          headers: { Accept: 'application/json' }
        });
        if (!response.ok) throw new Error('Request failed');
        form.reset();
        setStatus('Thank you, your message is sent. I will be in touch soon.', 'ok');
      } catch (err) {
        setStatus(
          CONFIG.email
            ? 'Sorry, that did not send. Please email me directly at ' + CONFIG.email + '.'
            : 'Sorry, that did not send. Please try again in a moment.',
          'fail'
        );
      } finally {
        button.disabled = false;
      }
      return;
    }

    // Option B: open the visitor's email app with the message filled in
    if (CONFIG.email) {
      const subject = 'Website inquiry: ' + data.get('topic');
      const body = [
        'Name: ' + data.get('name'),
        'Email: ' + data.get('email'),
        'Company: ' + (data.get('company') || 'n/a'),
        '',
        data.get('message')
      ].join('\n');

      window.location.href =
        'mailto:' + CONFIG.email +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      setStatus('Your email app should open with the message ready to send.', 'ok');
      return;
    }

    // Neither is set up yet
    setStatus('The form is not connected yet. Add your email address in script.js to switch it on.', 'fail');
  });
})();
