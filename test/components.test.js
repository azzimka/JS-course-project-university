import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { store } from '../src/scripts/state/store.js';
import { Slider } from '../src/scripts/components/Slider.js';
import { render as renderHome } from '../src/scripts/components/Home.js';
import { render as renderToursList } from '../src/scripts/components/ToursList.js';
import { openBookingModal } from '../src/scripts/components/BookingModal.js';
import { render as renderCalendar } from '../src/scripts/components/Calendar.js';
import { render as renderGallery } from '../src/scripts/components/Gallery.js';
import { render as renderContacts } from '../src/scripts/components/Contacts.js';
import {
  parseRouteFromHash,
  buildHash,
  updateActiveNavigation,
  updateBreadcrumbs,
} from '../src/scripts/main.js';

function createSampleTours() {
  const categories = ['city', 'nature', 'gastro', 'history', 'adventure'];
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  return Array.from({ length: 12 }, (_, idx) => {
    const id = idx + 1;
    const day = String((idx % 28) + 1).padStart(2, '0');
    return {
      id,
      title: id === 4 ? 'Royal Castle & Fortress Secrets' : `Excursion ${id}`,
      category: categories[idx % categories.length],
      description: `Guided route #${id}`,
      date: `${year}-${month}-${day}`,
      time: '10:00',
      duration: '3 hours',
      price: 25 + idx * 5,
      totalSeats: 15,
      bookedSeats: id === 3 ? 15 : 5,
      guide: `Guide ${id}`,
      image: `./assets/images/tour-${String(id).padStart(2, '0')}.jpg`,
    };
  });
}

function setupShellDom() {
  document.body.innerHTML = `
    <nav>
      <a href="#home" class="nav__link" data-page="home">Home</a>
      <a href="#tours" class="nav__link" data-page="tours">Excursions</a>
      <a href="#tours" class="nav__submenu-link" data-page="tours" data-category="all">All</a>
      <a href="#tours" class="nav__submenu-link" data-page="tours" data-category="nature">Nature</a>
    </nav>
    <section class="slider">
      <div id="slider-track"></div>
      <button id="slider-prev" type="button">Prev</button>
      <button id="slider-next" type="button">Next</button>
      <div id="slider-dots"></div>
    </section>
    <nav aria-label="Breadcrumb"><ol id="breadcrumbs-list"></ol></nav>
    <main id="app-content"></main>
    <div id="modal-root"></div>
    <div id="toast-container"></div>
  `;
}

describe('UI Components & Router', () => {
  beforeEach(() => {
    localStorage.clear();
    setupShellDom();
    store.bookings = [];
    store.filters = {
      search: '',
      category: 'all',
      onlyAvailable: false,
      sortBy: 'date-asc',
      page: 1,
      pageSize: 10,
    };
    store.setTours(createSampleTours());
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.location.hash = '';
  });

  it('Slider renders slides, navigates next/prev/dot, and pauses on hover', () => {
    vi.useFakeTimers();
    const slider = new Slider(store.getTours(), { intervalMs: 1000 });

    expect(document.querySelectorAll('.slider__slide')).toHaveLength(5);
    expect(slider.currentIndex).toBe(0);

    document.getElementById('slider-next').click();
    expect(slider.currentIndex).toBe(1);

    document.getElementById('slider-prev').click();
    expect(slider.currentIndex).toBe(0);

    document.querySelector('[data-slide-index="3"]').click();
    expect(slider.currentIndex).toBe(3);

    const sliderEl = document.querySelector('.slider');
    sliderEl.dispatchEvent(new Event('mouseenter'));
    vi.advanceTimersByTime(2500);
    expect(slider.currentIndex).toBe(3);

    sliderEl.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(1100);
    expect(slider.currentIndex).toBe(4);
    slider.stopAutoplay();

    const emptySlider = new Slider([]);
    expect(emptySlider.slides).toHaveLength(0);
  });

  it('Home.render displays bureau stats and upcoming tours', () => {
    const container = document.getElementById('app-content');
    renderHome(container);

    expect(container.textContent).toContain('Welcome to Horizon Travel Bureau');
    expect(container.querySelectorAll('.about__stat')).toHaveLength(4);
    expect(container.querySelectorAll('.tour-card')).toHaveLength(3);
  });

  it('ToursList.render supports search, filtering, sorting, pagination, reset, and modal open', () => {
    const container = document.getElementById('app-content');
    const cleanup = renderToursList(container);

    expect(container.querySelectorAll('.tour-card')).toHaveLength(10);
    expect(container.querySelectorAll('.tour-card__seats--full')).toHaveLength(1);

    const page2Btn = container.querySelector('[data-page-num="2"]');
    page2Btn.click();
    expect(container.querySelectorAll('.tour-card')).toHaveLength(2);
    expect(window.scrollTo).toHaveBeenCalled();

    const searchInput = container.querySelector('#tours-search');
    searchInput.value = 'Royal Castle';
    searchInput.dispatchEvent(new Event('input'));
    expect(container.querySelectorAll('.tour-card')).toHaveLength(1);

    searchInput.value = 'NonExistentTourXYZ';
    searchInput.dispatchEvent(new Event('input'));
    expect(container.querySelector('#tours-reset-btn')).not.toBeNull();
    container.querySelector('#tours-reset-btn').click();
    expect(container.querySelectorAll('.tour-card')).toHaveLength(10);

    const categorySelect = container.querySelector('#tours-category');
    categorySelect.value = 'nature';
    categorySelect.dispatchEvent(new Event('change'));
    expect(container.querySelectorAll('.tour-card').length).toBeGreaterThan(0);

    const availableCheckbox = container.querySelector('#tours-available');
    availableCheckbox.checked = true;
    availableCheckbox.dispatchEvent(new Event('change'));

    const sortSelect = container.querySelector('#tours-sort');
    sortSelect.value = 'price-desc';
    sortSelect.dispatchEvent(new Event('change'));

    container.querySelector('[data-book-id]')?.click();
    expect(document.getElementById('booking-form')).not.toBeNull();

    cleanup();
  });

  it('BookingModal validates inputs, updates store, and closes on Escape or Cancel', () => {
    openBookingModal(999);
    expect(document.getElementById('toast-container').textContent).toContain('not found');

    openBookingModal(3); // Sold out
    expect(document.getElementById('toast-container').textContent).toContain('sold out');

    openBookingModal(1);
    const form = document.getElementById('booking-form');
    const seatsInput = document.getElementById('booking-seats');
    seatsInput.value = '2';
    seatsInput.dispatchEvent(new Event('input'));
    expect(document.getElementById('booking-total').textContent).toBe('Total: $50');

    // Submit invalid form first
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(form.querySelector('[data-error-for="userName"]').textContent).not.toBe('');

    // Submit valid form
    form.querySelector('[name="userName"]').value = 'Azimbek Gulyamov';
    form.querySelector('[name="email"]').value = 'azim@example.com';
    form.querySelector('[name="phone"]').value = '+998 90 123 45 67';
    form.querySelector('[name="seats"]').value = '2';
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(document.getElementById('modal-root').innerHTML).toBe('');
    expect(store.getFreeSeats(1)).toBe(8);

    // Open again and test Escape close
    openBookingModal(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.getElementById('modal-root').innerHTML).toBe('');
  });

  it('Calendar.render shows empty prompt, booked tour details, month nav, and cancellation', () => {
    const container = document.getElementById('app-content');
    const cleanup = renderCalendar(container);

    expect(container.textContent).toContain('Browse Excursions');

    store.bookTour({
      tourId: 1,
      userName: 'Azim',
      email: 'azim@example.com',
      phone: '+998901234567',
      seats: 2,
    });

    const jumpBtn = container.querySelector('[data-jump-date]');
    expect(jumpBtn).not.toBeNull();
    jumpBtn.click();

    const cancelBtn = container.querySelector('[data-cancel-booking]');
    expect(cancelBtn).not.toBeNull();
    cancelBtn.click();
    expect(store.getFreeSeats(1)).toBe(10);

    const monthBefore = container.querySelector('#cal-month-label').textContent;
    container.querySelector('#cal-next-btn').click();
    expect(container.querySelector('#cal-month-label').textContent).not.toBe(monthBefore);
    container.querySelector('#cal-prev-btn').click();
    expect(container.querySelector('#cal-month-label').textContent).toBe(monthBefore);

    cleanup();
  });

  it('Gallery.render switches Cover/Contain modes and opens/closes lightbox', () => {
    const container = document.getElementById('app-content');
    renderGallery(container);

    expect(container.querySelectorAll('.gallery__card')).toHaveLength(12);

    const containBtn = container.querySelector('[data-fit="contain"]');
    containBtn.click();
    expect(container.querySelector('.gallery__img').classList.contains('gallery__img--contain')).toBe(
      true
    );

    const firstCard = container.querySelector('[data-lightbox-id]');
    firstCard.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(document.getElementById('lightbox-backdrop')).not.toBeNull();

    document.getElementById('lightbox-close-btn').click();
    expect(document.getElementById('modal-root').innerHTML).toBe('');
  });

  it('Contacts.render renders map iframe and validates inquiry form', () => {
    const container = document.getElementById('app-content');
    renderContacts(container);

    const iframe = container.querySelector('iframe.contacts__map');
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('src')).toContain('openstreetmap.org');

    const form = container.querySelector('#contact-form');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(form.querySelector('[data-contact-error="name"]').textContent).not.toBe('');

    form.querySelector('[name="name"]').value = 'Azim';
    form.querySelector('[name="email"]').value = 'azim@example.com';
    form.querySelector('[name="message"]').value = 'Hello, I would like to ask about group tours.';
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    expect(document.getElementById('toast-container').textContent).toContain('Thank you');
  });

  it('main.js helpers parse routes, build hashes, and update nav and breadcrumbs', () => {
    window.location.hash = '';
    expect(parseRouteFromHash()).toEqual({ page: 'home', category: 'all' });

    window.location.hash = '#tours?category=nature';
    expect(parseRouteFromHash()).toEqual({ page: 'tours', category: 'nature' });

    window.location.hash = '#unknown?category=weird';
    expect(parseRouteFromHash()).toEqual({ page: 'home', category: 'all' });

    expect(buildHash('tours', 'nature')).toBe('#tours?category=nature');
    expect(buildHash('gallery', 'all')).toBe('#gallery');

    updateActiveNavigation('tours', 'nature');
    expect(
      document.querySelector('.nav__link[data-page="tours"]').classList.contains('nav__link--active')
    ).toBe(true);
    expect(
      document
        .querySelector('.nav__submenu-link[data-category="nature"]')
        .classList.contains('nav__submenu-link--active')
    ).toBe(true);

    updateBreadcrumbs('tours', 'nature');
    const crumbs = document.querySelectorAll('#breadcrumbs-list li');
    expect(crumbs).toHaveLength(3);
    expect(crumbs[2].textContent).toBe('Nature');
  });
});
