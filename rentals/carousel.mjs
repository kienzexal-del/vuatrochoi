import { RENTAL_PACKAGES } from '/rentals/packages.mjs?v=4';

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function initCarousel(host, featuredGames) {
  if (!host || !featuredGames.length) return;
  const track = host.querySelector('.rental-slides');
  const dots = host.querySelector('.rental-dots');
  if (!track || !dots) return;

  let index = 0;
  let timer = null;

  const buttons = featuredGames.map((game, i) => {
    const slide = document.createElement('img');
    slide.src = game.img;
    slide.alt = game.name;
    slide.width = 460;
    slide.height = 215;
    slide.loading = i === 0 ? 'eager' : 'lazy';
    track.append(slide);

    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', game.name);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      show(i);
      restart();
    });
    dots.append(button);
    return button;
  });

  function show(next) {
    index = (next + featuredGames.length) % featuredGames.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
  }

  function restart() {
    clearInterval(timer);
    if (!document.hidden) {
      timer = setInterval(() => show(index + 1), 5000);
    }
  }

  let touch = null;
  host.addEventListener('touchstart', (event) => {
    const point = event.touches[0];
    touch = { x: point.clientX, y: point.clientY };
  }, { passive: true });

  host.addEventListener('touchend', (event) => {
    if (!touch) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - touch.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(point.clientY - touch.y)) {
      show(index + (dx < 0 ? 1 : -1));
      restart();
    }
    touch = null;
  }, { passive: true });

  host.addEventListener('touchcancel', () => {
    touch = null;
  }, { passive: true });

  document.addEventListener('visibilitychange', restart);
  show(0);
  restart();
}

function makeCardElement(game, index) {
  const card = document.createElement('article');
  card.className = 'translation-card';
  card.dataset.search = normalizeText(game.name);

  if (game.img) {
    const img = document.createElement('img');
    img.src = game.img;
    img.alt = game.name;
    img.width = 460;
    img.height = 215;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      const fallback = document.createElement('div');
      fallback.className = 'rental-fallback-cover';
      fallback.textContent = game.name;
      img.replaceWith(fallback);
    }, { once: true });
    card.append(img);
  } else {
    const fallback = document.createElement('div');
    fallback.className = 'rental-fallback-cover';
    fallback.textContent = game.name;
    card.append(fallback);
  }

  const content = document.createElement('div');
  content.className = 'translation-content';
  const heading = document.createElement('h4');
  heading.textContent = `${index + 1}. ${game.name}`;
  content.append(heading);
  card.append(content);

  return card;
}

function initPackageSection(section) {
  const pkgKey = section.dataset.package;
  const pkgData = RENTAL_PACKAGES[pkgKey];
  if (!pkgData) return;

  const carouselHost = section.querySelector('.rental-carousel');
  initCarousel(carouselHost, pkgData.featured || []);

  const banner = section.querySelector('.rental-banner');
  const toggleBtn = section.querySelector('.rental-detail-btn');
  const btnText = toggleBtn?.querySelector('.btn-text');
  const drawer = section.querySelector('.rental-detail-drawer');
  const grid = drawer?.querySelector('.rental-game-grid');
  const searchInput = drawer?.querySelector('.rental-search-input');
  const countEl = drawer?.querySelector('.rental-drawer-count');
  const emptyEl = drawer?.querySelector('.rental-empty-state');
  const collapseBtns = drawer ? [...drawer.querySelectorAll('.rental-collapse-btn')] : [];

  if (!toggleBtn || !drawer || !grid) return;

  let rendered = false;
  let cardNodes = [];

  function updateCount(visibleCount) {
    if (!countEl) return;
    if (pkgData.games.length < pkgData.totalCount) {
      countEl.textContent = `Hiển thị ${visibleCount} game tiêu biểu (tổng thư viện ${pkgData.totalCount} game)`;
    } else {
      countEl.textContent = `Hiển thị ${visibleCount} / ${pkgData.games.length} game trong gói`;
    }
  }

  function ensureRendered() {
    if (rendered) return;
    const fragment = document.createDocumentFragment();
    cardNodes = pkgData.games.map((game, idx) => {
      const node = makeCardElement(game, idx);
      fragment.append(node);
      return node;
    });
    grid.append(fragment);
    if (pkgData.extraNote) {
      const note = document.createElement('p');
      note.className = 'rental-extra-note';
      note.textContent = pkgData.extraNote;
      grid.after(note);
    }
    rendered = true;
    updateCount(cardNodes.length);
  }

  function setDrawerOpen(open, shouldScroll = true) {
    if (open) {
      ensureRendered();
    }
    drawer.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    if (btnText) {
      btnText.textContent = open ? 'Thu gọn chi tiết' : 'Xem chi tiết';
    }
    if (open && shouldScroll) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  toggleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    setDrawerOpen(drawer.hidden);
  });

  if (banner) {
    banner.addEventListener('click', (event) => {
      if (event.target.closest('a, button, input, .rental-carousel')) return;
      setDrawerOpen(drawer.hidden);
    });
  }

  collapseBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setDrawerOpen(false, false);
      toggleBtn.focus();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      ensureRendered();
      const query = normalizeText(searchInput.value);
      let visible = 0;
      for (const card of cardNodes) {
        const match = !query || card.dataset.search.includes(query);
        card.hidden = !match;
        if (match) visible += 1;
      }
      updateCount(visible);
      if (emptyEl) {
        emptyEl.hidden = visible > 0;
      }
    });
  }
}

document.querySelectorAll('.rental-package[data-package]').forEach(initPackageSection);
