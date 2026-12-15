import { showToast, renderErrorState, escapeHtml } from './utils/toast.js';

const PAGE_META = {
  home: { label: 'Home', modulePath: './components/Home.js' },
  tours: { label: 'Excursions', modulePath: './components/ToursList.js' },
  gallery: { label: 'Gallery', modulePath: './components/Gallery.js' },
  calendar: { label: 'My Calendar', modulePath: './components/Calendar.js' },
  contacts: { label: 'Contacts', modulePath: './components/Contacts.js' },
};

const CATEGORY_LABELS = {
  all: 'All Tours',
  city: 'City',
  nature: 'Nature',
  gastro: 'Gastro',
  history: 'History',
  adventure: 'Adventure',
};

let storeRef = null;
let currentPage = 'home';
let currentCategory = 'all';
let unsubscribeStore = null;

export function parseRouteFromHash() {
  const raw = window.location.hash.replace(/^#/, '').trim();
  if (!raw) {
    return { page: 'home', category: 'all' };
  }

  const [pagePart, queryPart] = raw.split('?');
  const page = PAGE_META[pagePart] ? pagePart : 'home';
  const params = new URLSearchParams(queryPart || '');
  const category = params.get('category') || 'all';

  return {
    page,
    category: CATEGORY_LABELS[category] ? category : 'all',
  };
}

export function buildHash(page, category = 'all') {
  if (page === 'tours' && category && category !== 'all') {
    return `#tours?category=${encodeURIComponent(category)}`;
  }
  return `#${page}`;
}

export function updateActiveNavigation(page, category) {
  document.querySelectorAll('.nav__link').forEach((link) => {
    link.classList.toggle('nav__link--active', link.dataset.page === page);
  });

  document.querySelectorAll('.nav__submenu-link').forEach((link) => {
    const isActive = page === 'tours' && (link.dataset.category || 'all') === category;
    link.classList.toggle('nav__submenu-link--active', isActive);
  });
}

export function updateBreadcrumbs(page, category) {
  const list = document.getElementById('breadcrumbs-list');
  if (!list) return;

  const crumbs = [{ label: 'Home', page: 'home', category: 'all' }];

  if (page !== 'home') {
    crumbs.push({
      label: PAGE_META[page]?.label || page,
      page,
      category: 'all',
    });
  }

  if (page === 'tours' && category && category !== 'all') {
    crumbs.push({
      label: CATEGORY_LABELS[category] || category,
      page: 'tours',
      category,
    });
  }

  list.innerHTML = crumbs
    .map((crumb, index) => {
      const isLast = index === crumbs.length - 1;
      if (isLast) {
        return `<li class="breadcrumbs__item breadcrumbs__item--active" aria-current="page">${escapeHtml(crumb.label)}</li>`;
      }
      return `
        <li class="breadcrumbs__item">
          <a
            href="${buildHash(crumb.page, crumb.category)}"
            class="breadcrumbs__link"
            data-page="${escapeHtml(crumb.page)}"
            data-category="${escapeHtml(crumb.category)}"
          >${escapeHtml(crumb.label)}</a>
        </li>
      `;
    })
    .join('');
}

function closeSubmenus() {
  document.querySelectorAll('.nav__item--open').forEach((item) => {
    item.classList.remove('nav__item--open');
    const toggle = item.querySelector('.nav__submenu-toggle');
    toggle?.setAttribute('aria-expanded', 'false');
  });
}

function closeMobileMenu() {
  const nav = document.getElementById('main-nav');
  const burger = document.getElementById('burger-btn');
  nav?.classList.remove('nav--open');
  burger?.setAttribute('aria-expanded', 'false');
  closeSubmenus();
}

async function renderPage(page, category = 'all') {
  const container = document.getElementById('app-content');
  if (!container) return;

  currentPage = PAGE_META[page] ? page : 'home';
  currentCategory = CATEGORY_LABELS[category] ? category : 'all';

  if (currentPage === 'tours' && storeRef) {
    storeRef.setFilter({ category: currentCategory });
  }

  updateActiveNavigation(currentPage, currentCategory);
  updateBreadcrumbs(currentPage, currentCategory);

  if (unsubscribeStore) {
    unsubscribeStore();
    unsubscribeStore = null;
  }

  container.scrollTop = 0;

  try {
    const meta = PAGE_META[currentPage];
    const module = await import(meta.modulePath);

    if (typeof module.render === 'function') {
      const cleanup = module.render(container, { page: currentPage, category: currentCategory });
      if (typeof cleanup === 'function') {
        unsubscribeStore = cleanup;
      }
    } else {
      container.innerHTML = `
        <div class="main__container">
          <section class="about__hero">
            <h1 class="section-header__title">${escapeHtml(meta.label)}</h1>
            <p class="section-header__subtitle">This section is being built in the next step of our development plan.</p>
          </section>
        </div>
      `;
    }
  } catch (error) {
    console.error(`Failed to render page "${currentPage}":`, error);
    showToast(`Error loading ${currentPage} page.`, 'error');
    renderErrorState(container, error.message || 'Unable to load this section.', () => {
      renderPage(currentPage, currentCategory);
    });
  }
}

function bindGlobalNavigation() {
  const burgerBtn = document.getElementById('burger-btn');
  const mainNav = document.getElementById('main-nav');

  burgerBtn?.addEventListener('click', () => {
    const isOpen = mainNav?.classList.toggle('nav--open');
    burgerBtn.setAttribute('aria-expanded', String(Boolean(isOpen)));
  });

  document.addEventListener('click', (event) => {
    const submenuToggle = event.target.closest('.nav__submenu-toggle');
    if (submenuToggle) {
      event.preventDefault();
      event.stopPropagation();
      const parentItem = submenuToggle.closest('.nav__item--has-submenu');
      if (parentItem) {
        const isOpen = parentItem.classList.toggle('nav__item--open');
        submenuToggle.setAttribute('aria-expanded', String(isOpen));
      }
      return;
    }

    if (!event.target.closest('.nav__item--has-submenu')) {
      closeSubmenus();
    }

    const link = event.target.closest('[data-page]');
    if (!link) return;

    event.preventDefault();
    const targetPage = link.dataset.page || 'home';
    const targetCategory = link.dataset.category || 'all';
    const nextHash = buildHash(targetPage, targetCategory);

    closeMobileMenu();

    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      renderPage(targetPage, targetCategory);
    }
  });

  window.addEventListener('hashchange', () => {
    const route = parseRouteFromHash();
    renderPage(route.page, route.category);
  });
}

async function initApp() {
  const container = document.getElementById('app-content');

  try {
    // Dynamic imports to initialize core modules cleanly
    const [{ fetchTours }, { store }, { Slider }] = await Promise.all([
      import('./api/toursApi.js'),
      import('./state/store.js'),
      import('./components/Slider.js'),
    ]);

    storeRef = store;
    const tours = await fetchTours();
    store.setTours(tours);

    // Initialize hero slider from API data
    new Slider(tours);

    // Bind navigation and render initial route
    bindGlobalNavigation();
    const initialRoute = parseRouteFromHash();
    await renderPage(initialRoute.page, initialRoute.category);
  } catch (error) {
    console.error('Application initialization failed:', error);
    showToast(error.message || 'Failed to load application data.', 'error', 5000);
    renderErrorState(
      container,
      error.message || 'Could not load tours from the server. Please check your connection.',
      () => initApp()
    );
  }
}

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  showToast('An unexpected error occurred. Please try again.', 'error');
});

document.addEventListener('DOMContentLoaded', () => {
  initApp();
});
