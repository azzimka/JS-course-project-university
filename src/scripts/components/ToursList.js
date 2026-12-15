import { store } from '../state/store.js';
import { escapeHtml } from '../utils/toast.js';
import { openBookingModal } from './BookingModal.js';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'city', label: 'City' },
  { value: 'nature', label: 'Nature' },
  { value: 'gastro', label: 'Gastro' },
  { value: 'history', label: 'History' },
  { value: 'adventure', label: 'Adventure' },
];

const SORT_OPTIONS = [
  { value: 'date-asc', label: 'Date: Nearest First' },
  { value: 'date-desc', label: 'Date: Latest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'seats-desc', label: 'Free Seats: Most Available' },
];

function buildTourCard(tour) {
  const freeSeats = store.getFreeSeats(tour.id);
  const isSoldOut = freeSeats === 0;
  const isLow = freeSeats > 0 && freeSeats <= 3;

  let seatModifier = 'tour-card__seats--available';
  let seatText = `Free: ${freeSeats} / Total: ${tour.totalSeats}`;
  if (isSoldOut) {
    seatModifier = 'tour-card__seats--full';
    seatText = `Sold Out (0 / ${tour.totalSeats})`;
  } else if (isLow) {
    seatModifier = 'tour-card__seats--low';
    seatText = `Almost full: ${freeSeats} / ${tour.totalSeats} left`;
  }

  return `
    <article class="tour-card">
      <div class="tour-card__media">
        <img
          src="${escapeHtml(tour.image)}"
          alt="${escapeHtml(tour.title)}"
          class="tour-card__img"
          loading="lazy"
        />
        <span class="tour-card__badge">${escapeHtml(tour.category)}</span>
      </div>
      <div class="tour-card__body">
        <h2 class="tour-card__title">${escapeHtml(tour.title)}</h2>
        <p class="tour-card__desc">${escapeHtml(tour.description)}</p>
        <div class="tour-card__schedule">
          <span>&#128197; ${escapeHtml(tour.date)}</span>
          <span>&#128338; ${escapeHtml(tour.time)} (${escapeHtml(tour.duration)})</span>
          <span>&#128100; ${escapeHtml(tour.guide)}</span>
        </div>
        <div class="tour-card__seats ${seatModifier}">
          ${seatText}
        </div>
        <div class="tour-card__footer">
          <span class="tour-card__price">$${tour.price}</span>
          <button
            type="button"
            class="btn ${isSoldOut ? 'btn--secondary' : 'btn--primary'}"
            data-book-id="${tour.id}"
            ${isSoldOut ? 'disabled' : ''}
          >
            ${isSoldOut ? 'Sold Out' : 'Book Now'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function buildPagination(totalPages, currentPage) {
  if (totalPages <= 1) return '';

  const pageButtons = Array.from({ length: totalPages }, (_, index) => {
    const pageNum = index + 1;
    const isActive = pageNum === currentPage;
    return `
      <button
        type="button"
        class="pagination__btn ${isActive ? 'pagination__btn--active' : ''}"
        data-page-num="${pageNum}"
        aria-label="Page ${pageNum}"
        ${isActive ? 'aria-current="page"' : ''}
      >
        ${pageNum}
      </button>
    `;
  }).join('');

  return `
    <button
      type="button"
      class="pagination__btn"
      data-page-num="${currentPage - 1}"
      ${currentPage <= 1 ? 'disabled' : ''}
    >
      &larr; Prev
    </button>
    ${pageButtons}
    <button
      type="button"
      class="pagination__btn"
      data-page-num="${currentPage + 1}"
      ${currentPage >= totalPages ? 'disabled' : ''}
    >
      Next &rarr;
    </button>
  `;
}

/**
 * Renders the Excursions catalog page with real-time search, filtering, sorting, and pagination.
 * @param {HTMLElement} container
 * @returns {() => void} unsubscribe cleanup
 */
export function render(container) {
  const { search, category, onlyAvailable, sortBy } = store.filters;

  container.innerHTML = `
    <div class="main__container">
      <div class="section-header">
        <div>
          <h1 class="section-header__title">Excursions &amp; Tours</h1>
          <p class="section-header__subtitle" id="tours-summary">Loading excursions...</p>
        </div>
      </div>

      <section class="controls" aria-label="Search, filter and sort excursions">
        <div class="controls__group">
          <label class="controls__label" for="tours-search">Search</label>
          <input
            id="tours-search"
            type="search"
            class="controls__input"
            placeholder="Search by title, description, or guide..."
            value="${escapeHtml(search)}"
          />
        </div>

        <div class="controls__group">
          <label class="controls__label" for="tours-category">Category</label>
          <select id="tours-category" class="controls__select">
            ${CATEGORY_OPTIONS.map(
              (opt) =>
                `<option value="${opt.value}" ${opt.value === category ? 'selected' : ''}>${opt.label}</option>`
            ).join('')}
          </select>
        </div>

        <div class="controls__group">
          <label class="controls__label" for="tours-sort">Sort By</label>
          <select id="tours-sort" class="controls__select">
            ${SORT_OPTIONS.map(
              (opt) =>
                `<option value="${opt.value}" ${opt.value === sortBy ? 'selected' : ''}>${opt.label}</option>`
            ).join('')}
          </select>
        </div>

        <label class="controls__checkbox" for="tours-available">
          <input
            id="tours-available"
            type="checkbox"
            ${onlyAvailable ? 'checked' : ''}
          />
          <span>Available seats only</span>
        </label>
      </section>

      <div id="tours-results"></div>
      <nav class="pagination" id="tours-pagination" aria-label="Excursions pagination"></nav>
    </div>
  `;

  const searchInput = container.querySelector('#tours-search');
  const categorySelect = container.querySelector('#tours-category');
  const sortSelect = container.querySelector('#tours-sort');
  const availableCheckbox = container.querySelector('#tours-available');
  const summaryEl = container.querySelector('#tours-summary');
  const resultsEl = container.querySelector('#tours-results');
  const paginationEl = container.querySelector('#tours-pagination');

  const syncControls = () => {
    const f = store.filters;
    if (searchInput.value !== f.search) searchInput.value = f.search;
    if (categorySelect.value !== f.category) categorySelect.value = f.category;
    if (sortSelect.value !== f.sortBy) sortSelect.value = f.sortBy;
    if (availableCheckbox.checked !== f.onlyAvailable) availableCheckbox.checked = f.onlyAvailable;
  };

  const renderResults = () => {
    const { items, totalItems, totalPages, currentPage, pageSize } = store.getPaginatedTours();

    if (totalItems === 0) {
      summaryEl.textContent = 'No excursions match your current filters.';
      resultsEl.innerHTML = `
        <div class="error-state">
          <p>No excursions found matching your search or filter criteria.</p>
          <button type="button" class="btn btn--primary" id="tours-reset-btn">Reset Filters</button>
        </div>
      `;
      paginationEl.innerHTML = '';
      return;
    }

    const startIdx = (currentPage - 1) * pageSize + 1;
    const endIdx = Math.min(currentPage * pageSize, totalItems);
    summaryEl.textContent = `Showing ${startIdx}–${endIdx} of ${totalItems} excursions`;

    resultsEl.innerHTML = `
      <div class="tours-grid">
        ${items.map(buildTourCard).join('')}
      </div>
    `;
    paginationEl.innerHTML = buildPagination(totalPages, currentPage);
  };

  searchInput.addEventListener('input', (event) => {
    store.setFilter({ search: event.target.value });
  });

  categorySelect.addEventListener('change', (event) => {
    store.setFilter({ category: event.target.value });
  });

  sortSelect.addEventListener('change', (event) => {
    store.setFilter({ sortBy: event.target.value });
  });

  availableCheckbox.addEventListener('change', (event) => {
    store.setFilter({ onlyAvailable: event.target.checked });
  });

  resultsEl.addEventListener('click', (event) => {
    const bookBtn = event.target.closest('[data-book-id]');
    if (bookBtn) {
      const tourId = Number(bookBtn.dataset.bookId);
      openBookingModal(tourId);
      return;
    }

    if (event.target.closest('#tours-reset-btn')) {
      store.setFilter({
        search: '',
        category: 'all',
        onlyAvailable: false,
        sortBy: 'date-asc',
      });
    }
  });

  paginationEl.addEventListener('click', (event) => {
    const pageBtn = event.target.closest('[data-page-num]');
    if (!pageBtn || pageBtn.disabled) return;

    const targetPage = Number(pageBtn.dataset.pageNum);
    store.setFilter({ page: targetPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  renderResults();

  return store.subscribe(() => {
    syncControls();
    renderResults();
  });
}
