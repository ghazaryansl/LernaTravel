/* Lerna Travel — progressive enhancement only.
   Without this file the page still works: nav is a plain link row,
   tour details are static sections reachable via #tour-<id>. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var main = document.getElementById('main');
  var footer = document.querySelector('.site-footer');
  var mobileCta = document.getElementById('mobile-cta');

  function setInert(on) {
    [main, footer, mobileCta].forEach(function (el) {
      if (el) el.inert = on;
    });
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  var desktop = window.matchMedia('(min-width: 1080px)');

  function setNav(open, returnFocus) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    root.classList.toggle('nav-open', open);
    setInert(open);
    if (open) {
      var first = nav.querySelector('a');
      if (first) first.focus();
    } else if (returnFocus) {
      toggle.focus();
    }
  }

  if (toggle && nav) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.classList.contains('is-open')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) setNav(false, true);
    });
    var onBreakpoint = function () {
      if (desktop.matches && nav.classList.contains('is-open')) setNav(false);
    };
    if (desktop.addEventListener) desktop.addEventListener('change', onBreakpoint);
    else if (desktop.addListener) desktop.addListener(onBreakpoint);
  }

  /* ---------- Active section in nav ---------- */
  if (nav && 'IntersectionObserver' in window) {
    var navLinks = {};
    nav.querySelectorAll('.site-nav__list a[href^="#"]').forEach(function (a) {
      navLinks[a.getAttribute('href').slice(1)] = a;
    });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Object.keys(navLinks).forEach(function (id) {
          if (id === entry.target.id) navLinks[id].setAttribute('aria-current', 'true');
          else navLinks[id].removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['tours', 'about', 'booking', 'faq', 'contact'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }

  /* Move keyboard focus to the section heading after an in-page jump */
  function focusSectionHeading(hash) {
    var target = document.getElementById(hash.slice(1));
    var heading = target && target.querySelector('h2[tabindex="-1"]');
    if (heading) {
      window.requestAnimationFrame(function () { heading.focus({ preventScroll: true }); });
    }
  }

  /* ---------- Tour details dialog ---------- */
  var supportsDialog = typeof window.HTMLDialogElement === 'function' &&
    'showModal' in window.HTMLDialogElement.prototype;

  var dialog, dialogTitle, dialogBody, dialogFoot, lastTrigger = null;

  function tourIdFromHash(hash) {
    var m = /^#tour-([a-z0-9-]+)$/.exec(hash || '');
    if (!m) return null;
    var article = document.getElementById('tour-' + m[1]);
    return article && article.classList.contains('tour-detail') ? m[1] : null;
  }

  function buildDialog() {
    var svgNS = 'http://www.w3.org/2000/svg';
    dialog = document.createElement('dialog');
    dialog.className = 'tour-dialog';
    dialog.setAttribute('aria-labelledby', 'tour-dialog-title');

    var head = document.createElement('div');
    head.className = 'tour-dialog__head';
    dialogTitle = document.createElement('h2');
    dialogTitle.id = 'tour-dialog-title';

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'tour-dialog__close';
    close.setAttribute('aria-label', 'Փակել');
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(svgNS, 'use');
    use.setAttribute('href', '#i-close');
    svg.appendChild(use);
    close.appendChild(svg);
    close.addEventListener('click', function () { dialog.close(); });

    head.appendChild(dialogTitle);
    head.appendChild(close);

    dialogBody = document.createElement('div');
    dialogBody.className = 'tour-dialog__body';
    dialogFoot = document.createElement('div');
    dialogFoot.className = 'tour-dialog__foot';

    dialog.appendChild(head);
    dialog.appendChild(dialogBody);
    dialog.appendChild(dialogFoot);
    document.body.appendChild(dialog);

    // Click on the backdrop (the dialog element itself, outside its content) closes it
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener('close', function () {
      root.classList.remove('dialog-open');
      if (tourIdFromHash(location.hash)) {
        if (history.state && history.state.lernaTour) {
          history.back(); // removes the #tour-<id> entry we pushed
        } else {
          history.replaceState(null, '', location.pathname + location.search);
        }
      }
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    });
  }

  function openTour(id, trigger) {
    var article = document.getElementById('tour-' + id);
    if (!article) return;
    if (!dialog) buildDialog();

    dialogTitle.textContent = article.querySelector('.tour-detail__title').textContent;

    var body = article.querySelector('.tour-detail__body').cloneNode(true);
    // h4 inside the static section becomes h3 under the dialog's h2
    body.querySelectorAll('h4').forEach(function (h4) {
      var h3 = document.createElement('h3');
      h3.textContent = h4.textContent;
      h4.parentNode.replaceChild(h3, h4);
    });
    body.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
    while (dialogBody.firstChild) dialogBody.removeChild(dialogBody.firstChild);
    dialogBody.appendChild(body);

    while (dialogFoot.firstChild) dialogFoot.removeChild(dialogFoot.firstChild);
    dialogFoot.appendChild(article.querySelector('.tour-detail__cta').cloneNode(true));

    lastTrigger = trigger || document.querySelector('.tour-open[data-tour="' + id + '"]');
    root.classList.add('dialog-open');
    if (!dialog.open) dialog.showModal();
    dialogBody.scrollTop = 0;
  }

  if (supportsDialog) {
    root.classList.add('js-dialog');

    window.addEventListener('popstate', function () {
      var id = tourIdFromHash(location.hash);
      if (id) openTour(id, null);
      else if (dialog && dialog.open) dialog.close();
    });

    var initial = tourIdFromHash(location.hash);
    if (initial) openTour(initial, null);
  }

  /* ---------- One delegated click handler for in-page links ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var hash = link.getAttribute('href');

    var id = supportsDialog ? tourIdFromHash(hash) : null;
    if (id) {
      e.preventDefault();
      if (location.hash !== hash) history.pushState({ lernaTour: id }, '', hash);
      openTour(id, link);
      return;
    }
    if (hash.length > 1) focusSectionHeading(hash);
  });
})();
