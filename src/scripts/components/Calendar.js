import { store } from '../state/store.js';
import { escapeHtml, showToast } from '../utils/toast.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatDateKey(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayKey() {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Renders the interactive user Calendar page showing registered tours and booking controls.
 * @param {HTMLElement} container
 * @returns {() => void} unsubscribe cleanup
 */
export function render(container) {
  const todayKey = getTodayKey();
  const initialDate = new Date();
  let viewYear = initialDate.getFullYear();
  let viewMonth = initialDate.getMonth();
  let selectedDate = todayKey;

  container.innerHTML = `
    <div class="main__container">
      <div class="section-header">
        <div>
          <h1 class="section-header__title">My Excursion Calendar</h1>
          <p class="section-header__subtitle">
            Track your registered tours by date and manage your bookings in real time.
          </p>
        </div>
      </div>

      <div class="calendar">
        <section class="calendar__board" aria-label="Monthly bookings calendar">
          <div class="calendar__header">
            <button type="button" class="btn btn--secondary" id="cal-prev-btn" aria-label="Previous month">
              &larr; Prev
            </button>
            <h2 class="calendar__month" id="cal-month-label"></h2>
            <button type="button" class="btn btn--secondary" id="cal-next-btn" aria-label="Next month">
              Next &rarr;
            </button>
          </div>

          <div class="calendar__weekdays">
            ${WEEKDAYS.map((day) => `<div class="calendar__weekday">${day}</div>`).join('')}
          </div>
          <div class="calendar__days" id="cal-days-grid"></div>
        </section>

        <aside class="calendar__details" id="cal-details-panel" aria-live="polite"></aside>
      </div>
    </div>
  `;

  const monthLabelEl = container.querySelector('#cal-month-label');
  const daysGridEl = container.querySelector('#cal-days-grid');
  const detailsPanelEl = container.querySelector('#cal-details-panel');
  const prevBtn = container.querySelector('#cal-prev-btn');
  const nextBtn = container.querySelector('#cal-next-btn');

  const renderCalendar = () => {
    monthLabelEl.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;

    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push('<div class="calendar__day calendar__day--empty" aria-hidden="true"></div>');
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = formatDateKey(viewYear, viewMonth, day);
      const dayBookings = store.getBookingsByDate(dateKey);
      const isToday = dateKey === todayKey;
      const isBooked = dayBookings.length > 0;
      const isSelected = dateKey === selectedDate;

      const classes = ['calendar__day'];
      if (isToday) classes.push('calendar__day--today');
      if (isBooked) classes.push('calendar__day--booked');
      if (isSelected) classes.push('calendar__day--selected');

      const badge = isBooked
        ? `<span class="calendar__dot">${dayBookings.length} ${dayBookings.length === 1 ? 'tour' : 'tours'}</span>`
        : '';

      cells.push(`
        <button
          type="button"
          class="${classes.join(' ')}"
          data-date="${dateKey}"
          aria-label="${dateKey}${isBooked ? `, ${dayBookings.length} booked` : ''}"
          aria-pressed="${isSelected}"
        >
          <span>${day}</span>
          ${badge}
        </button>
      `);
    }

    daysGridEl.innerHTML = cells.join('');
    renderDetails();
  };

  const renderDetails = () => {
    const allBookings = store.getBookingsWithTours();
    const dateBookings = store.getBookingsByDate(selectedDate);

    let html = `
      <h2 style="font-size: 1.125rem; margin-bottom: 0.75rem;">
        Schedule for ${escapeHtml(selectedDate)}
      </h2>
    `;

    if (dateBookings.length > 0) {
      html += dateBookings
        .map(
          (item) => `
          <article style="padding: 0.75rem; border: 1px solid #d9e2ec; border-radius: 6px; margin-bottom: 0.75rem;">
            <h3 style="font-size: 1rem; margin-bottom: 0.25rem;">${escapeHtml(item.tour.title)}</h3>
            <p style="font-size: 0.85rem; color: #627d98; margin-bottom: 0.35rem;">
              &#128338; ${escapeHtml(item.tour.time)} (${escapeHtml(item.tour.duration)}) &bull; Guide: ${escapeHtml(item.tour.guide)}
            </p>
            <p style="font-size: 0.875rem; margin-bottom: 0.5rem;">
              <strong>Seats booked:</strong> ${item.seats} &bull;
              <strong>Total:</strong> $${item.seats * item.tour.price}<br />
              <span style="color: #627d98;">Guest: ${escapeHtml(item.userName)}</span>
            </p>
            <button
              type="button"
              class="btn btn--danger"
              data-cancel-booking="${escapeHtml(item.id)}"
            >
              Cancel Booking
            </button>
          </article>
        `
        )
        .join('');
    } else if (allBookings.length === 0) {
      html += `
        <p style="color: #627d98; font-size: 0.9rem; margin-bottom: 1rem;">
          You have not registered for any excursions yet. Pick a tour from our catalog to see it on your calendar!
        </p>
        <a href="#tours" class="btn btn--primary" data-page="tours" data-category="all">
          Browse Excursions
        </a>
      `;
    } else {
      html += `
        <p style="color: #627d98; font-size: 0.9rem; margin-bottom: 1rem;">
          No excursions scheduled on this date. Click a highlighted green date or choose one of your upcoming bookings below.
        </p>
      `;
    }

    if (allBookings.length > 0) {
      html += `
        <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid #d9e2ec;">
          <h3 style="font-size: 0.95rem; margin-bottom: 0.5rem;">All Your Registered Tours (${allBookings.length})</h3>
          <ul style="display: grid; gap: 0.5rem;">
            ${allBookings
              .map(
                (b) => `
                <li>
                  <button
                    type="button"
                    class="btn btn--secondary"
                    style="width: 100%; justify-content: space-between; font-size: 0.8rem;"
                    data-jump-date="${escapeHtml(b.tour.date)}"
                  >
                    <span>${escapeHtml(b.tour.date)} &mdash; ${escapeHtml(b.tour.title)}</span>
                    <span>${b.seats} seat(s)</span>
                  </button>
                </li>
              `
              )
              .join('')}
          </ul>
        </div>
      `;
    }

    detailsPanelEl.innerHTML = html;
  };

  prevBtn.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  nextBtn.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  daysGridEl.addEventListener('click', (event) => {
    const dayBtn = event.target.closest('[data-date]');
    if (!dayBtn) return;

    selectedDate = dayBtn.dataset.date;
    renderCalendar();
  });

  detailsPanelEl.addEventListener('click', (event) => {
    const cancelBtn = event.target.closest('[data-cancel-booking]');
    if (cancelBtn) {
      const bookingId = cancelBtn.dataset.cancelBooking;
      try {
        store.cancelBooking(bookingId);
        showToast('Booking cancelled and seats returned to the catalog.', 'info');
      } catch (error) {
        showToast(error.message || 'Could not cancel booking.', 'error');
      }
      return;
    }

    const jumpBtn = event.target.closest('[data-jump-date]');
    if (jumpBtn) {
      const targetDate = jumpBtn.dataset.jumpDate;
      const [y, m] = targetDate.split('-').map(Number);
      if (y && m) {
        viewYear = y;
        viewMonth = m - 1;
        selectedDate = targetDate;
        renderCalendar();
      }
    }
  });

  renderCalendar();

  return store.subscribe(() => {
    renderCalendar();
  });
}
