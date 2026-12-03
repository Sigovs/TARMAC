/*
  TARMAC MOTORS — shared page behaviour (preview mockup, no dependencies).
  Runs on index.html (home), inventory.html (SRP) and vehicle.html (VDP); every block checks
  that its elements exist.
  1. Inventory grid: cards with photo swipe and arrows.
     Home (V2): every car in a sideways rail (three in view, side arrows) and a search bar that goes to the SRP.
     SRP (data-limit="all"): keyword search + Year from / to + Make + Model + sort, every car.
  2. Mobile menu (<dialog>), nav "you are here", header bar.
  3. Side drawer (Ask / Text to Phone / Share) and preview forms: nothing is sent.
*/
(() => {
  const cars = window.TARMAC_INVENTORY || [];
  const HOME_LIMIT = 3; // cards shown on the home page before "Show all" (a link to the SRP); V2: Kirsten asked for three

  const grid = document.querySelector('[data-grid]');
  const search = document.querySelector('[data-search]');
  const filters = document.querySelector('[data-filters]');   // SRP only: Year, Make, Model (dropdowns)
  const f = filters ? Object.fromEntries([...filters.querySelectorAll('[data-f]')].map((el) => [el.dataset.f, el])) : {};
  const sortSelect = document.querySelector('[data-sort]');
  const count = document.querySelector('[data-count]');
  const showAllBtn = document.querySelector('[data-show-all]');
  const isRail = !!grid && grid.dataset.limit === 'rail';   // home V2: every car in a sideways rail, three in view
  const limit = grid && (grid.dataset.limit === 'all' || isRail) ? Infinity : HOME_LIMIT;
  // the contact form lives on the home page; other pages link to it
  const contactHref = document.getElementById('contact') ? '#contact' : 'index.html#contact';

  /* ---------- icons (one stroke set, 24px grid) ---------- */
  const ICON = {
    manual: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 5v14M12 5v14M18 5v7H6"/><circle cx="6" cy="5" r="1.4"/><circle cx="12" cy="5" r="1.4"/><circle cx="18" cy="5" r="1.4"/><circle cx="6" cy="19" r="1.4"/><circle cx="12" cy="19" r="1.4"/></svg>',
    automatic: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M12 7v10"/><circle cx="12" cy="10" r="2.4"/></svg>',
    miles: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M4.5 16a8 8 0 1 1 15 0"/><path d="m12 13 3.5-4"/><circle cx="12" cy="13" r="1"/></svg>',
    prev: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></svg>',
    next: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></svg>',
    save: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/></svg>',
    text: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/></svg>',
    share: '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12v7.5h14V12"/></svg>',
  };

  const money = (n) => '$' + n.toLocaleString('en-US');
  const name = (c) => [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ');
  // Deep link per car (client: buyers share cars by text). VDP = vehicle.html, next in the build.
  const carURL = (c) => new URL(`vehicle.html?car=${encodeURIComponent(c.id)}`, location.href).href;

  // Saved cars: a per-visitor convenience, so localStorage is fine (wrapped: it can throw).
  const SAVED_KEY = 'tarmac-saved';
  const readSaved = () => { try { return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || '[]')); } catch { return new Set(); } };
  const writeSaved = (set) => { try { localStorage.setItem(SAVED_KEY, JSON.stringify([...set])); } catch { /* private mode */ } };
  const saved = readSaved();
  const statusRank = { null: 0, 'coming-soon': 1, sold: 2 };

  /* ---------- filtering (SRP) ---------- */
  const val = (el) => (el && el.value !== 'all' ? el.value : null);

  const matchesFilters = (c) => {
    const make = val(f.make), model = val(f.model);
    const year = val(f.year);
    return (!year || c.year === +year) && (!make || c.make === make) && (!model || c.model === model);
  };
  const filtersOn = () => ['year', 'make', 'model'].some((k) => val(f[k]));

  // options come from the inventory itself, so a filter can never offer a year or make that isn't on the lot
  const uniq = (arr) => [...new Set(arr)];
  const fillSelect = (el, values, keep) => {
    const first = el.options[0];   // the "Any" option
    el.replaceChildren(first, ...values.map((v) => new Option(String(v), String(v))));
    el.value = values.map(String).includes(keep) ? keep : 'all';
  };
  const fillModels = () => {
    const make = val(f.make);
    const models = uniq(cars.filter((c) => !make || c.make === make).map((c) => c.model)).sort();
    fillSelect(f.model, models, f.model.value);
  };
  if (filters) {
    fillSelect(f.year, uniq(cars.map((c) => c.year)).sort((a, b) => b - a), 'all');   // newest first
    fillSelect(f.make, uniq(cars.map((c) => c.make)).sort(), 'all');
    fillModels();
  }

  const matchesQuery = (c, q) => {
    if (!q) return true;
    const hay = [name(c), c.transmissionLabel, c.note].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every((word) => hay.includes(word));
  };

  // every sort keeps available cars first, then coming soon, then sold
  const byStatus = (a, b) => statusRank[a.status] - statusRank[b.status];
  const then = (fn) => (a, b) => byStatus(a, b) || fn(a, b);
  const sorters = {
    featured: byStatus,
    'year-desc': then((a, b) => b.year - a.year),
    'year-asc': then((a, b) => a.year - b.year),
    // cars without a price go last in both price sorts
    'price-asc': then((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)),
    'price-desc': then((a, b) => (b.price ?? -1) - (a.price ?? -1)),
  };

  /* ---------- card markup ---------- */
  const cardHTML = (c) => {
    const title = name(c);
    const href = `vehicle.html?car=${encodeURIComponent(c.id)}`; // VDP: next page in the build
    const many = c.photos.length > 1;
    // Clicking a photo opens the VDP (Alex). The links stay out of the tab order: the title and
    // "Details" are the keyboard routes. A finger swipe scrolls the track and never counts as a click.
    const slides = c.photos.map((src, i) => `
      <li><a class="car__photo" href="${href}" tabindex="-1" aria-hidden="true"><img src="${src}" alt="${i === 0 ? title : `${title}, photo ${i + 1}`}" width="1600" height="1067"
        loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async"></a></li>`).join('');

    const status = c.status === 'sold' ? 'Sold' : c.status === 'coming-soon' ? 'Coming soon' : '';
    const price = c.status === 'sold' ? 'Sold' : c.price ? money(c.price) : 'Call for price';

    const specs = [];
    if (c.transmission) specs.push(`<li>${ICON[c.transmission]}<span>${c.transmissionLabel}</span></li>`);
    if (c.miles != null) specs.push(`<li>${ICON.miles}<span>${c.miles.toLocaleString('en-US')} miles</span></li>`);

    return `
    <li class="car${c.status ? ' car--' + c.status : ''}" data-car>
      <div class="car__media">
        <ul class="car__track" data-track aria-label="Photos of ${title}">${slides}</ul>
        ${status ? `<span class="tag tag--status car__status">${status}</span>` : ''}
        ${many ? `
          <button class="car__arrow car__arrow--prev" type="button" data-prev aria-label="Previous photo of ${title}">${ICON.prev}</button>
          <button class="car__arrow car__arrow--next" type="button" data-next aria-label="Next photo of ${title}">${ICON.next}</button>
          <span class="car__count" data-counter aria-hidden="true">1 / ${c.photos.length}</span>` : ''}
      </div>
      <div class="car__body">
        <h3 class="car__title"><a href="${href}"><span class="car__year">${c.year} ${c.make}</span>${[c.model, c.trim].filter(Boolean).join(' ')}</a></h3>
        <p class="car__price">${price}</p>
        <ul class="car__specs">${specs.join('')}</ul>
        <p class="car__note">${c.note}</p>
      </div>
      <div class="car__actions">
        <button class="car__action" type="button" data-save="${c.id}" aria-pressed="${saved.has(c.id)}" title="Save">${ICON.save}<span>${saved.has(c.id) ? 'Saved' : 'Save'}</span></button>
        <button class="car__action" type="button" data-drawer="text" data-car="${c.id}" title="Text to phone">${ICON.text}<span>Text to phone</span></button>
        <button class="car__action" type="button" data-drawer="share" data-car="${c.id}" title="Share">${ICON.share}<span>Share</span></button>
        <a class="car__action car__action--details" href="${href}" aria-label="Details: ${title}"><span>Details</span>${ICON.next}</a>
      </div>
    </li>`;
  };

  /* ---------- render ---------- */
  const render = () => {
    const q = search ? search.value.trim() : '';
    const sorted = cars
      .filter((c) => matchesFilters(c) && matchesQuery(c, q))
      .sort(sortSelect ? sorters[sortSelect.value] || sorters.featured : sorters.featured);

    const visible = sorted.slice(0, limit);

    if (!sorted.length) {
      grid.innerHTML = `
        <li class="empty">
          <h3 class="car__title">No cars match${q ? ` “${escapeHTML(q)}”` : ' these filters'}</h3>
          <p>The lot changes often. Clear the search and filters, or tell us what you’re looking for and we’ll keep an eye out.</p>
          <div class="empty__actions">
            <button class="button button--secondary" type="button" data-clear>Clear all</button>
            <a class="button button--primary" href="${contactHref}" data-topic="Looking for a car">Tell us what you want</a>
          </div>
        </li>`;
    } else {
      grid.innerHTML = visible.map(cardHTML).join('');
    }

    if (count) count.textContent = sorted.length === cars.length
      ? `${cars.length} cars`
      : `${sorted.length} of ${cars.length} cars`;

    if (showAllBtn) {
      showAllBtn.hidden = !isRail && sorted.length - visible.length <= 0;
      const total = showAllBtn.querySelector('[data-total]');
      if (total) total.textContent = `${cars.length} cars`;
    }
  };

  const escapeHTML = (s) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  if (grid) {
    // the home search lands here as ?q=…
    const fromURL = new URLSearchParams(location.search).get('q');
    if (search && fromURL) search.value = fromURL;
    if (search) search.addEventListener('input', render);
    if (filters) filters.addEventListener('change', (e) => {
      if (e.target === f.make) { fillModels(); f.model.dispatchEvent(new Event('change')); }   // Model follows Make (and resyncs its dropdown)
      render();
    });
    if (sortSelect) sortSelect.addEventListener('change', render);
    const finder = document.querySelector('[data-finder]');
    if (finder) finder.addEventListener('submit', (e) => e.preventDefault());

    /* Phones: Year / Make / Model and Sort fold under "View search filters" (Alex 2026-12-03); the keyword search
       stays open. The badge counts the filters that are set, so a folded panel never hides an active filter.
       From 768px the CSS shows everything and hides the toggle. */
    const filtersToggle = document.querySelector('[data-filters-toggle]');
    if (finder && filtersToggle && filters) {
      const label = filtersToggle.querySelector('[data-filters-label]');
      const badge = filtersToggle.querySelector('[data-filters-badge]');
      const still = window.matchMedia('(prefers-reduced-motion: reduce)');
      let settle = 0;
      finder.classList.add('finder--collapsible');
      const setOpen = (open) => {
        clearTimeout(settle);
        finder.classList.remove('is-filters-settled');
        finder.classList.toggle('is-filters-open', open);
        filtersToggle.setAttribute('aria-expanded', String(open));
        label.textContent = open ? 'Hide search filters' : 'View search filters';
        // once it has finished growing, let the custom dropdown lists spill out of the panel
        if (open) settle = setTimeout(() => finder.classList.add('is-filters-settled'), still.matches ? 0 : 440);
      };
      filtersToggle.addEventListener('click', () => setOpen(filtersToggle.getAttribute('aria-expanded') !== 'true'));
      const syncBadge = () => {
        const n = ['year', 'make', 'model'].filter((k) => f[k] && f[k].value !== 'all').length;
        badge.hidden = !n;
        badge.innerHTML = n ? `${n}<span class="visually-hidden"> set</span>` : '';
      };
      filters.addEventListener('change', syncBadge);
      syncBadge();
    }
    // reset Year / Make / Model (each select's own change keeps its custom dropdown in sync), then one change on
    // the fieldset so the count, the badge and the tags all follow
    const clearFilters = () => {
      if (!filters) return;
      ['year', 'make'].forEach((k) => { f[k].value = 'all'; f[k].dispatchEvent(new Event('change')); });
      fillModels(); f.model.value = 'all'; f.model.dispatchEvent(new Event('change'));
      filters.dispatchEvent(new Event('change'));
    };
    grid.addEventListener('click', (e) => {
      if (!e.target.closest('[data-clear]')) return;
      if (search) search.value = '';
      clearFilters();
      render();
      if (search) search.focus();
    });

    /* Selected-filter tags (Alex 2026-12-03): one removable tag per set filter (Year, Make, Model), and
       "Clear all" once two or more are set. Shown on every screen size, right above the cars, so a filter
       is never hidden (on phones the panel folds away). The keyword stays in its own field. */
    const tagsBox = document.querySelector('[data-filter-tags]');
    if (tagsBox && filters) {
      const X = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/></svg>';
      const renderTags = () => {
        const on = ['year', 'make', 'model'].filter((k) => val(f[k]));
        tagsBox.hidden = !on.length;
        tagsBox.innerHTML = on.map((k) => {
          const v = escapeHTML(f[k].value);
          return `<button type="button" class="filter-tag" data-tag="${k}" aria-label="Remove filter: ${v}">${v}${X}</button>`;
        }).join('') + (on.length > 1 ? '<button type="button" class="filter-tags__clear" data-tags-clear>Clear all</button>' : '');
      };
      filters.addEventListener('change', renderTags);
      renderTags();
      tagsBox.addEventListener('click', (e) => {
        const tag = e.target.closest('[data-tag]');
        const byKey = e.detail === 0;   // keyboard: keep focus in the tag row
        if (tag) {
          const k = tag.dataset.tag;
          f[k].value = 'all';
          f[k].dispatchEvent(new Event('change', { bubbles: true }));   // the fieldset listener refills Model and re-renders
        } else if (e.target.closest('[data-tags-clear]')) {
          clearFilters();
        } else return;
        if (!byKey) return;
        const next = tagsBox.querySelector('.filter-tag');
        const toggle = document.querySelector('[data-filters-toggle]');
        if (next) next.focus();
        else if (toggle && toggle.offsetParent) toggle.focus();
        else if (search) search.focus();
      });
    }
  }

  /* ---------- Save (cards and the VDP); Text to phone / Share open the drawer (below) ---------- */
  document.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('[data-save]');
    if (saveBtn) {
      const id = saveBtn.dataset.save;
      saved.has(id) ? saved.delete(id) : saved.add(id);
      writeSaved(saved);
      saveBtn.setAttribute('aria-pressed', saved.has(id));
      saveBtn.querySelector('span').textContent = saved.has(id) ? 'Saved' : 'Save';
      return;
    }
  });

  /* ---------- hero slides: manual prev / next, crossfade, wraps around. No autoplay (client). ---------- */
  const heroSlides = document.querySelector('[data-hero-slides]');
  const heroPager = document.querySelector('[data-hero-pager]');
  if (heroSlides && heroPager) {
    const slides = [...heroSlides.querySelectorAll('.hero__slide')];
    const indexEl = heroPager.querySelector('[data-hero-index]');
    const pad = (n) => String(n).padStart(2, '0');
    let current = 0;
    heroPager.querySelector('[data-hero-total]').textContent = pad(slides.length);
    const heroTitle = document.querySelector('.hero__title');
    const heroLede = document.querySelector('.hero__lede');
    let busy = false;
    // Each slide carries its own headline + lede (data-title / data-lede). With motion on,
    // motion.js animates the swap (window.tarmacHeroSwap: old lines rise out, new lines rise in,
    // same move as the intro). Without it (reduced motion, module blocked) the text just changes.
    const swapCopy = (img) => {
      const t = img.dataset.title, l = img.dataset.lede;
      if (!t || !heroTitle || heroTitle.textContent.trim() === t) return Promise.resolve();
      if (window.tarmacHeroSwap) return window.tarmacHeroSwap(t, l);
      heroTitle.textContent = t;
      if (heroLede && l) heroLede.textContent = l;
      return Promise.resolve();
    };
    // dir: 1 = next (the new photo settles in from the right), -1 = previous (from the left)
    const show = async (i, dir = 1) => {
      if (busy) return;   // one change at a time: the text swap takes ~0.4 s before the next can start
      busy = true;
      const next = (i + slides.length) % slides.length;
      const img = slides[next];
      img.loading = 'eager';
      // decode first, so the photo never pops in halfway through the fade
      if (img.decode) await img.decode().catch(() => {});
      // start the new photo on the side it comes from, without animating there
      img.style.transition = 'none';
      img.style.setProperty('--dir', dir);
      getComputedStyle(img).transform;   // commit the start position
      img.style.transition = '';
      current = next;
      slides.forEach((s, k) => {
        s.classList.toggle('is-active', k === current);
        if (k === current) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
      });
      indexEl.textContent = pad(current + 1);
      swapCopy(img).finally(() => { busy = false; });
    };
    heroPager.querySelector('[data-hero-prev]').addEventListener('click', () => show(current - 1, -1));
    heroPager.querySelector('[data-hero-next]').addEventListener('click', () => show(current + 1, 1));

    /* Swipe / drag (Alex 2026-12-03): a horizontal drag of at least 48px changes the photo, left = next,
       right = previous. The photo does not follow the finger; the change is the same crossfade as the
       buttons. Vertical moves stay page scroll (touch-action: pan-y in site.css). */
    const hero = heroSlides.closest('.hero');
    if (hero && slides.length > 1) {
      hero.classList.add('hero--swipe');
      let pid = null, sx = 0, sy = 0, dragging = false, dragged = false;
      const reset = () => { pid = null; dragging = false; hero.classList.remove('is-dragging'); };
      hero.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('a, button, input, select, textarea, label')) return;
        pid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
      });
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerId !== pid || dragging) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          dragging = true;
          hero.classList.add('is-dragging');
          if (hero.setPointerCapture) hero.setPointerCapture(pid);
          const sel = window.getSelection && window.getSelection();
          if (sel) sel.removeAllRanges();
        } else if (Math.abs(dy) > 12) {
          reset();   // a vertical move: it is a scroll, not a swipe
        }
      });
      hero.addEventListener('pointerup', (e) => {
        if (e.pointerId !== pid) return;
        const dx = e.clientX - sx;
        if (dragging && Math.abs(dx) >= 48) { dragged = true; show(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }
        reset();
      });
      hero.addEventListener('pointercancel', reset);
      heroSlides.addEventListener('dragstart', (e) => e.preventDefault());   // no native image drag ghost
      // a drag that ends over a link or button must not click it
      hero.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
      hero.addEventListener('pointerdown', () => { dragged = false; }, true);
    }
    if (slides.length > 1) heroPager.hidden = false;
  }

  /* ---------- card photo swipe: native scroll-snap, arrows step one photo ----------
     Both arrows are always shown (Alex) and wrap around: next on the last photo goes back
     to the first, prev on the first goes to the last. */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-car] [data-prev], [data-car] [data-next]');
    if (!btn) return;
    const track = btn.closest('[data-car]').querySelector('[data-track]');
    const total = track.children.length;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    const step = btn.hasAttribute('data-next') ? 1 : -1;
    const target = (i + step + total) % total;
    track.scrollTo({ left: target * track.clientWidth, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  });

  /* ---------- home rail: side arrows move the row one car at a time; they switch off at the ends ---------- */
  const rail = document.querySelector('[data-rail]');
  if (rail && grid) {
    const prev = rail.querySelector('[data-rail-prev]'), next = rail.querySelector('[data-rail-next]');
    const cardStep = () => {
      const first = grid.children[0];
      return first ? first.getBoundingClientRect().width + (parseFloat(getComputedStyle(grid).columnGap) || 0) : grid.clientWidth;
    };
    const syncRail = () => {
      const max = grid.scrollWidth - grid.clientWidth;
      prev.disabled = grid.scrollLeft <= 2;
      next.disabled = grid.scrollLeft >= max - 2;
      rail.classList.toggle('rail--static', max <= 2);   // everything fits: no arrows at all
    };
    const move = (dir) => grid.scrollBy({ left: dir * cardStep(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    grid.addEventListener('scroll', syncRail, { passive: true });
    window.addEventListener('resize', syncRail);
    requestAnimationFrame(syncRail);
  }

  // keep the counter in step with swipes and arrow clicks
  document.addEventListener('scroll', (e) => {
    const track = e.target;
    if (!track.matches || !track.matches('[data-track]')) return;
    const card = track.closest('[data-car]');
    const total = track.children.length;
    const i = Math.round(track.scrollLeft / track.clientWidth);
    const counter = card.querySelector('[data-counter]');
    if (counter) counter.textContent = `${i + 1} / ${total}`;
  }, true); // capture: scroll events do not bubble

  if (grid) render();

  /* ---------- mobile menu ---------- */
  /* The menu's top bar sits exactly where the header is, so on open the logo and the button stay put while
     the page fades into the menu ground and the links rise once (12px, no overshoot). Close = one short fade.
     Same mechanics as the drawer: .is-open / .is-closing, page scroll held while open, instant under reduced motion. */
  const menu = document.getElementById('menu');
  const menuOpener = document.querySelector('[data-menu-open]');
  const menuQuiet = window.matchMedia('(prefers-reduced-motion: reduce)');
  menu.querySelectorAll('.menu__list li, .menu__contact').forEach((el, i) => el.style.setProperty('--i', i));

  // Header controls must not take focus on tap: the header is sticky and the page has scroll-padding-top,
  // so a focused header button counts as "hidden under the header" and Chrome scrolled the page ~430px up.
  document.querySelector('.site-header').addEventListener('mousedown', (e) => {
    if (e.target.closest('a, button')) e.preventDefault();
  });

  let menuTimer = 0;
  let menuByKey = false;
  const menuReset = () => {
    clearTimeout(menuTimer);
    menu.classList.remove('is-open', 'is-closing');
    if (menu.open) menu.close();
    document.documentElement.classList.remove('has-menu');
    if (window.tarmacLenis) window.tarmacLenis.start();
  };
  const menuClose = menu.querySelector('[data-menu-close]');
  const openMenu = (e) => {
    if (menu.open) return;
    // showModal() focuses Close; show its ring only to keyboard users (a tap or click has e.detail > 0)
    if (e && e.detail > 0) {
      menuClose.classList.add('no-ring');
      menuClose.addEventListener('blur', () => menuClose.classList.remove('no-ring'), { once: true });
    }
    clearTimeout(menuTimer);
    menu.classList.remove('is-closing');
    menu.showModal();
    menu.scrollTop = 0;
    document.documentElement.classList.add('has-menu');
    if (window.tarmacLenis) window.tarmacLenis.stop();
    if (menuQuiet.matches) { menu.classList.add('is-open'); return; }
    menu.getBoundingClientRect();   // commit the hidden start state before fading in
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
  };
  const closeMenu = (then) => {
    if (!menu.open || menu.classList.contains('is-closing')) return;
    menu.classList.add('is-closing');
    menu.classList.remove('is-open');
    const done = () => {
      menuReset();
      if (menuByKey) menuOpener.focus({ preventScroll: true });
      else menuOpener.blur();
      menuByKey = false;
      if (typeof then === 'function') then();
    };
    if (menuQuiet.matches) done();
    else menuTimer = setTimeout(done, 300);   // = the .menu.is-closing fade in site.css (100ms delay + 200ms)
  };

  menuOpener.addEventListener('click', openMenu);
  menuClose.addEventListener('click', () => closeMenu());
  menuClose.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') menuByKey = true; });
  menu.addEventListener('cancel', (e) => { e.preventDefault(); menuByKey = true; closeMenu(); });   // Esc
  menu.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', (e) => {
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname) return;   // another page: stay open until it loads (no flash of this page)
    e.preventDefault();                                // this page: fade out, then go to the anchor if there is one
    closeMenu(() => {
      const target = url.hash && document.querySelector(url.hash);
      if (!target) return;
      if (window.tarmacLenis) window.tarmacLenis.scrollTo(target);
      else target.scrollIntoView({ behavior: menuQuiet.matches ? 'auto' : 'smooth' });
    });
  }));
  // Back from the next page restores this one from the back/forward cache with the menu still open
  window.addEventListener('pageshow', (e) => { if (e.persisted && menu.open) menuReset(); });
  // Closed by the browser without our fade (a second Esc right away): still release the page
  menu.addEventListener('close', () => { if (document.documentElement.classList.contains('has-menu')) menuReset(); });
  // Grown past the phone layout with the menu open (rotate, resize): the header nav is back, so drop the menu
  window.matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches && menu.open) menuReset(); });

  /* ---------- nav: "you are here" ----------
     V2: no capsule around the links (Kirsten 2026-11-16); the hover pill stays. The link of the section currently
     crossing the middle of the screen gets aria-current="true" (white text, see site.css). */
  const navList = document.querySelector('.nav__list');
  if (navList) {
    // hover highlight: the pill slides to the hovered / focused link, fades when the pointer leaves
    const pill = navList.querySelector('.nav__pill');
    if (pill) {
      const moveTo = (a) => {
        if (!a) { pill.classList.remove('is-on'); return; }
        const box = navList.getBoundingClientRect(), r = a.getBoundingClientRect();
        pill.style.setProperty('--pill-x', `${r.left - box.left - navList.clientLeft}px`);
        pill.style.setProperty('--pill-w', `${r.width}px`);
        pill.classList.add('is-on');
      };
      navList.querySelectorAll('a').forEach((a) => {
        a.addEventListener('mouseenter', () => moveTo(a));
        a.addEventListener('focus', () => moveTo(a));
      });
      navList.addEventListener('mouseleave', () => moveTo(null));
      navList.addEventListener('focusout', (e) => { if (!navList.contains(e.relatedTarget)) moveTo(null); });
    }
    // 2026-12-03: the nav links go to the pages (about.html …); on the home page each also names its
    // section (data-section), so the link of the section in view still lights up there.
    const onHome = !!document.querySelector('.hero');
    const hashLinks = onHome ? [...navList.querySelectorAll('a[data-section]')] : [];
    const clear = () => hashLinks.forEach((a) => a.removeAttribute('aria-current'));
    const targets = hashLinks.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const link = hashLinks.find((a) => a.dataset.section === en.target.id);
        clear();
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach((t) => spy.observe(t));
    // the hero (top of the page) has no nav item: clear the mark there
    const hero = document.querySelector('.hero');
    if (hero) new IntersectionObserver(([en]) => {
      if (en.isIntersecting && en.intersectionRatio > 0.5) clear();
    }, { threshold: [0.5] }).observe(hero);
  }

  /* ---------- header bar appears after the page starts scrolling ---------- */
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    document.documentElement.classList.add('js-header');
    const overHero = !!document.querySelector('.hero, .page-hero');   // home and the photo pages start transparent
    const onScroll = () => siteHeader.classList.toggle('is-scrolled', !overHero || window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- "Ask about storage" etc. prefill the contact message ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-topic]');
    if (!link) return;
    const msg = document.querySelector('[data-message]');
    if (msg && !msg.value) msg.value = `${link.dataset.topic}: `;
  });

  /* ---------- Sell form: Year dropdown, newest first (next model year down to 1950, then "Older") ---------- */
  document.querySelectorAll('[data-year-select]').forEach((select) => {
    const top = new Date().getFullYear() + 1;
    const frag = document.createDocumentFragment();
    for (let y = top; y >= 1950; y -= 1) frag.append(new Option(String(y), String(y)));
    frag.append(new Option('Older', 'older'));
    select.append(frag);
  });

  /* ---------- forms: preview only ---------- */
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-preview-form]');
    if (!form) return;
    e.preventDefault();
    const status = form.querySelector('[data-form-status]');
    // Preview: nothing is sent. On the platform this posts to the dealer's lead inbox (or SMS / mailer).
    status.textContent = form.dataset.success || 'Thanks, we’ll get back to you soon.';
    status.classList.add('is-done');
    form.reset();
  });

  /* ---------- side drawer: Ask About Services / Storage, Text to Phone, Share ----------
     One <dialog> (focus trap + Esc), content cloned from <template id="tpl-…">. Slides in from
     the right; under reduced motion it simply appears. Page scroll is held while it is open. */
  const drawer = document.getElementById('drawer');
  if (drawer) {
    const body = drawer.querySelector('[data-drawer-body]');
    const titleEl = drawer.querySelector('#drawer-title');
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)');
    const TITLES = { services: 'Ask About Services', storage: 'Ask About Storage', text: 'Text to Phone', share: 'Share This Car', car: 'Ask About This Car' };
    const ASK = { carfax: { title: 'Contact Us for CARFAX', question: (t) => `Hi, could you send me the CARFAX report for the ${t}?` } };
    let opener = null;

    const fill = (car, ask) => {
      if (!car) return;
      const title = name(car);
      const url = carURL(car);
      const msg = `${title} at Tarmac Motors: ${url}`;
      const price = car.status === 'sold' ? 'Sold' : car.price ? money(car.price) : 'Call for price';
      body.querySelectorAll('[data-car-title]').forEach((el) => { el.textContent = title; });
      body.querySelectorAll('[data-car-price]').forEach((el) => { el.textContent = price; });
      body.querySelectorAll('[data-car-img]').forEach((el) => { el.src = car.photos[0]; });
      body.querySelectorAll('[data-car-message]').forEach((el) => { el.textContent = msg; });
      body.querySelectorAll('[data-car-question]').forEach((el) => { el.value = ask ? ask.question(title) : `Hi, is the ${title} still available?`; });
      body.querySelectorAll('[data-car-sms]').forEach((el) => { el.href = `sms:?&body=${encodeURIComponent(msg)}`; });
      body.querySelectorAll('[data-car-mailto]').forEach((el) => {
        el.href = `mailto:?subject=${encodeURIComponent(`${title} at Tarmac Motors`)}&body=${encodeURIComponent(msg)}`;
      });
      const native = body.querySelector('[data-native-share]');
      if (native && navigator.share) {
        native.hidden = false;
        native.addEventListener('click', () => navigator.share({ title, url }).catch(() => {}));
      }
      const copy = body.querySelector('[data-copy-link]');
      if (copy) copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(url); copy.textContent = 'Link copied'; }
        catch { copy.textContent = 'Copy failed'; }
        setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
      });
      body.querySelectorAll('[data-drawer-switch]').forEach((b) => {
        b.addEventListener('click', () => render(b.dataset.drawerSwitch, car));
      });
    };

    const render = (kind, car, topic) => {
      const tpl = document.getElementById(`tpl-${kind}`);
      if (!tpl) return false;
      const ask = ASK[topic];
      titleEl.textContent = ask ? ask.title : TITLES[kind];
      body.replaceChildren(tpl.content.cloneNode(true));
      fill(car, ask);
      body.scrollTop = 0;
      const first = body.querySelector('input:not([type=checkbox]):not([type=radio]), textarea');
      if (first && drawer.open) first.focus({ preventScroll: true });
      return true;
    };

    const open = (kind, car, from) => {
      if (!render(kind, car, from && from.dataset.ask)) return;
      // Services page: "Ask About Ceramic Coating" etc. opens the drawer with that service ticked
      if (from && from.dataset.service) body.querySelectorAll('input[name="service"]').forEach((i) => { i.checked = i.value === from.dataset.service; });
      opener = from || null;
      drawer.showModal();
      drawer.scrollLeft = 0;   // focus must not scroll the dialog toward the off-screen panel (see site.css)
      document.documentElement.classList.add('has-drawer');
      if (window.tarmacLenis) window.tarmacLenis.stop();
      drawer.getBoundingClientRect();   // commit the off-screen start position before sliding in
      requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
    };

    let closedByKey = false;
    const close = () => {
      if (!drawer.open) return;
      drawer.classList.add('is-closing');
      drawer.classList.remove('is-open');
      const done = () => {
        drawer.classList.remove('is-closing');
        drawer.close();
        document.documentElement.classList.remove('has-drawer');
        if (window.tarmacLenis) window.tarmacLenis.start();
        if (opener) {
          // back to the button that opened it; show the focus ring only if the visitor used the keyboard
          if (!closedByKey) {
            opener.classList.add('no-ring');
            opener.addEventListener('blur', () => opener.classList.remove('no-ring'), { once: true });
          }
          opener.focus({ preventScroll: true });
        }
        closedByKey = false;
      };
      if (quiet.matches) { done(); return; }
      setTimeout(done, 380);   // = --drawer-out in site.css
    };

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-drawer]');
      if (trigger) {
        e.preventDefault();
        const car = trigger.dataset.car ? cars.find((c) => c.id === trigger.dataset.car) : null;
        open(trigger.dataset.drawer, car, trigger);
      }
    });
    drawer.querySelector('[data-drawer-close]').addEventListener('click', close);
    drawer.addEventListener('cancel', (e) => { e.preventDefault(); closedByKey = true; close(); });   // Esc
    drawer.querySelector('[data-drawer-close]').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') closedByKey = true;
    });
    drawer.addEventListener('click', (e) => { if (e.target === drawer) close(); });          // backdrop
  }

  /* ---------- custom dropdowns (Alex: the browser's own list looked foreign) ----------
     Each .field <select> gets a button + listbox in the site's style. The native <select> stays
     in the form (visually hidden) and keeps the value, so filters, forms and reset work as before.
     Keyboard: ↑/↓, Home/End, Enter/Space, Esc, type-ahead. Touch devices keep the native picker. */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const CHEVRON = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg>';
  const CHECK = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m5.5 12.5 4 4 9-9"/></svg>';
  let ddCount = 0;
  let openDD = null;

  const enhanceSelect = (select) => {
    if (select.dataset.dd) return;
    select.dataset.dd = 'on';
    const uid = `dd-${++ddCount}`;
    const wrap = document.createElement('div');
    wrap.className = 'dd';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'dd__trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', `${uid}-list`);
    const label = select.closest('label')?.querySelector('.field__label, .visually-hidden');
    if (label) { label.id = label.id || `${uid}-label`; trigger.setAttribute('aria-labelledby', `${label.id} ${uid}-value`); }
    trigger.innerHTML = `<span class="dd__value" id="${uid}-value"></span>${CHEVRON}`;
    const list = document.createElement('ul');
    list.className = 'dd__list';
    list.id = `${uid}-list`;
    list.setAttribute('role', 'listbox');
    list.setAttribute('data-lenis-prevent', '');
    if (label) list.setAttribute('aria-labelledby', label.id);
    list.hidden = true;

    select.classList.add('dd__native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.after(wrap);
    wrap.append(trigger, list);

    const options = () => [...list.children];
    const build = () => {
      // the empty "Select" option is the nothing-chosen state, not a choice: it stays out of the list
      list.innerHTML = [...select.options].map((o, i) => (o.value === '' ? '' :
        `<li role="option" id="${uid}-o${i}" data-i="${i}" tabindex="-1" aria-selected="${o.selected}">${CHECK}<span>${o.textContent}</span></li>`)).join('');
    };
    const sync = () => {
      const o = select.options[select.selectedIndex];
      trigger.querySelector('.dd__value').textContent = o ? o.textContent : '';
      trigger.classList.toggle('is-placeholder', !!o && o.value === '');
      options().forEach((li) => li.setAttribute('aria-selected', String(+li.dataset.i === select.selectedIndex)));
    };
    const focusOpt = (pos) => {   // position in the visible list
      const opts = options();
      const n = Math.max(0, Math.min(opts.length - 1, pos));
      opts[n].focus({ preventScroll: true });
      opts[n].scrollIntoView({ block: 'nearest' });
    };
    const posOf = (optionIndex) => Math.max(0, options().findIndex((li) => +li.dataset.i === optionIndex));
    const open = () => {
      if (openDD && openDD !== close) openDD();
      build(); sync();
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-open');
      // flip up when there isn't room below
      const r = trigger.getBoundingClientRect();
      wrap.classList.toggle('dd--up', window.innerHeight - r.bottom < Math.min(list.scrollHeight, 300) + 16 && r.top > 320);
      focusOpt(posOf(select.selectedIndex));
      openDD = close;
    };
    function close(refocus = true) {
      if (list.hidden) return;
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      wrap.classList.remove('is-open', 'dd--up');
      if (refocus) trigger.focus({ preventScroll: true });
      if (openDD === close) openDD = null;
    }
    const choose = (i) => {
      if (select.selectedIndex !== i) {
        select.selectedIndex = i;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      sync();
      close();
    };

    trigger.addEventListener('click', (e) => { e.preventDefault(); list.hidden ? open() : close(); });
    trigger.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
    });
    list.addEventListener('click', (e) => {
      const li = e.target.closest('[role="option"]');
      if (li) choose(+li.dataset.i);
    });
    let typed = '', typedAt = 0;
    list.addEventListener('keydown', (e) => {
      const cur = options().indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focusOpt(cur + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusOpt(cur - 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusOpt(0); }
      else if (e.key === 'End') { e.preventDefault(); focusOpt(options().length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (cur >= 0) choose(+options()[cur].dataset.i); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { close(false); }
      else if (e.key.length === 1) {   // type-ahead
        const now = Date.now();
        typed = (now - typedAt > 700 ? '' : typed) + e.key.toLowerCase();
        typedAt = now;
        const hit = options().findIndex((li) => li.textContent.trim().toLowerCase().startsWith(typed));
        if (hit >= 0) focusOpt(hit);
      }
    });
    select.addEventListener('change', sync);
    select.form?.addEventListener('reset', () => setTimeout(sync));
    sync();
  };

  document.addEventListener('pointerdown', (e) => {
    if (openDD && !e.target.closest('.dd')) openDD(false);
  });
  window.addEventListener('resize', () => { if (openDD) openDD(false); });

  const enhanceAll = (scope = document) => {
    if (!finePointer.matches) return;
    scope.querySelectorAll('.field select').forEach(enhanceSelect);
  };
  enhanceAll();
  window.tarmacEnhanceSelects = enhanceAll;   // vdp / drawer content can call it after rendering
})();
