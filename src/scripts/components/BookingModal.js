import { store } from '../state/store.js';
import { escapeHtml, showToast } from '../utils/toast.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Opens an accessible modal dialog for booking seats on a specific tour.
 * @param {number} tourId
 */
export function openBookingModal(tourId) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const tour = store.getTourById(tourId);
  if (!tour) {
    showToast('Selected tour was not found.', 'error');
    return;
  }

  const freeSeats = store.getFreeSeats(tour.id);
  if (freeSeats <= 0) {
    showToast('Sorry, this excursion is already sold out.', 'error');
    return;
  }

  const previouslyFocused = document.activeElement;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="booking-backdrop" role="presentation">
      <div
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
      >
        <div class="modal__header">
          <h2 id="booking-modal-title">Book Excursion</h2>
          <button
            type="button"
            class="modal__close"
            id="booking-close-btn"
            aria-label="Close booking dialog"
          >
            &times;
          </button>
        </div>

        <div style="margin-bottom: 1rem; padding: 0.75rem; background: #f0f4f8; border-radius: 6px; font-size: 0.875rem;">
          <p style="font-weight: 700; margin-bottom: 0.25rem;">${escapeHtml(tour.title)}</p>
          <p style="color: #627d98;">
            ${escapeHtml(tour.date)} at ${escapeHtml(tour.time)} (${escapeHtml(tour.duration)}) &bull; Guide: ${escapeHtml(tour.guide)}
          </p>
          <p style="margin-top: 0.35rem; font-weight: 600;">
            Price: $${tour.price} / seat &bull; Free seats: ${freeSeats} of ${tour.totalSeats}
          </p>
        </div>

        <form class="modal__form" id="booking-form" novalidate>
          <div class="modal__field">
            <label for="booking-name">Full Name</label>
            <input
              id="booking-name"
              name="userName"
              type="text"
              class="modal__input"
              placeholder="e.g. Azimbek Gulyamov"
              autocomplete="name"
              required
            />
            <span class="modal__error" data-error-for="userName" aria-live="polite"></span>
          </div>

          <div class="modal__field">
            <label for="booking-email">Email Address</label>
            <input
              id="booking-email"
              name="email"
              type="email"
              class="modal__input"
              placeholder="you@example.com"
              autocomplete="email"
              required
            />
            <span class="modal__error" data-error-for="email" aria-live="polite"></span>
          </div>

          <div class="modal__field">
            <label for="booking-phone">Phone Number</label>
            <input
              id="booking-phone"
              name="phone"
              type="tel"
              class="modal__input"
              placeholder="+998 90 123 45 67"
              autocomplete="tel"
              required
            />
            <span class="modal__error" data-error-for="phone" aria-live="polite"></span>
          </div>

          <div class="modal__field">
            <label for="booking-seats">Number of Seats (max ${freeSeats})</label>
            <input
              id="booking-seats"
              name="seats"
              type="number"
              class="modal__input"
              min="1"
              max="${freeSeats}"
              value="1"
              required
            />
            <span class="modal__error" data-error-for="seats" aria-live="polite"></span>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; border-top: 1px solid #d9e2ec;">
            <strong id="booking-total">Total: $${tour.price}</strong>
            <div style="display: flex; gap: 0.5rem;">
              <button type="button" class="btn btn--secondary" id="booking-cancel-btn">Cancel</button>
              <button type="submit" class="btn btn--primary">Confirm Booking</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;

  const backdrop = document.getElementById('booking-backdrop');
  const closeBtn = document.getElementById('booking-close-btn');
  const cancelBtn = document.getElementById('booking-cancel-btn');
  const form = document.getElementById('booking-form');
  const seatsInput = document.getElementById('booking-seats');
  const totalEl = document.getElementById('booking-total');
  const nameInput = document.getElementById('booking-name');

  const closeModal = () => {
    document.removeEventListener('keydown', handleKeyDown);
    modalRoot.innerHTML = '';
    if (previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      closeModal();
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closeModal();
    }
  });

  seatsInput.addEventListener('input', () => {
    const count = Math.max(1, Math.min(freeSeats, Number(seatsInput.value) || 1));
    totalEl.textContent = `Total: $${count * tour.price}`;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const userName = form.querySelector('[name="userName"]').value.trim();
    const email = form.querySelector('[name="email"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    const seats = Number(form.querySelector('[name="seats"]').value);

    const errors = {
      userName: '',
      email: '',
      phone: '',
      seats: '',
    };

    if (userName.length < 2) {
      errors.userName = 'Please enter your full name (at least 2 characters).';
    }
    if (!EMAIL_PATTERN.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    const digitsCount = phone.replace(/\D/g, '').length;
    if (digitsCount < 7) {
      errors.phone = 'Please enter a valid phone number (at least 7 digits).';
    }
    if (!Number.isInteger(seats) || seats < 1 || seats > freeSeats) {
      errors.seats = `Please choose between 1 and ${freeSeats} seats.`;
    }

    let hasErrors = false;
    Object.entries(errors).forEach(([field, message]) => {
      const errorEl = form.querySelector(`[data-error-for="${field}"]`);
      if (errorEl) {
        errorEl.textContent = message;
      }
      if (message) hasErrors = true;
    });

    if (hasErrors) return;

    try {
      store.bookTour({
        tourId: tour.id,
        userName,
        email,
        phone,
        seats,
      });
      closeModal();
      showToast(`Booked ${seats} seat(s) for "${tour.title}"!`, 'success');
    } catch (error) {
      showToast(error.message || 'Could not complete booking.', 'error');
    }
  });

  nameInput?.focus();
}
