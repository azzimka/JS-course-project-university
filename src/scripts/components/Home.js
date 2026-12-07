import { store } from '../state/store.js';
import { escapeHtml } from '../utils/toast.js';

export function render(container) {
  const tours = store.getTours();
  const totalTours = tours.length;
  const totalFreeSeats = tours.reduce((sum, t) => sum + store.getFreeSeats(t.id), 0);
  const myBookingsCount = store.getBookingsWithTours().length;

  const upcomingTours = [...tours]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  container.innerHTML = `
    <div class="main__container">
      <div class="about">
        <section class="about__hero">
          <div class="section-header">
            <div>
              <h1 class="section-header__title">Welcome to Horizon Travel Bureau</h1>
              <p class="section-header__subtitle">
                Curated city walks, alpine escapes, gastronomic routes, and historical expeditions with certified local guides.
              </p>
            </div>
            <a href="#tours" class="btn btn--accent" data-page="tours" data-category="all">
              Browse All Excursions
            </a>
          </div>

          <p>
            Since 2018, Horizon Travel Bureau has been organizing small-group excursions and cultural events.
            Check live seat availability in real time, reserve your spot in seconds, and track your personal
            schedule right in your interactive calendar.
          </p>
        </section>

        <section class="about__stats" aria-label="Bureau statistics">
          <article class="about__stat">
            <p class="about__stat-value">${totalTours}</p>
            <p class="about__stat-label">Scheduled Excursions</p>
          </article>
          <article class="about__stat">
            <p class="about__stat-value">${totalFreeSeats}</p>
            <p class="about__stat-label">Free Seats Available Now</p>
          </article>
          <article class="about__stat">
            <p class="about__stat-value">${myBookingsCount}</p>
            <p class="about__stat-label">Your Registered Tours</p>
          </article>
          <article class="about__stat">
            <p class="about__stat-value">4.9 / 5</p>
            <p class="about__stat-label">Traveler Rating</p>
          </article>
        </section>

        <section aria-label="Upcoming excursions">
          <div class="section-header">
            <div>
              <h2 class="section-header__title">Upcoming Excursions</h2>
              <p class="section-header__subtitle">Next departures with real-time seat counters</p>
            </div>
            <a href="#calendar" class="btn btn--outline" data-page="calendar">Open My Calendar</a>
          </div>

          <div class="tours-grid">
            ${upcomingTours
              .map((tour) => {
                const freeSeats = store.getFreeSeats(tour.id);
                const seatClass =
                  freeSeats === 0
                    ? 'tour-card__seats--full'
                    : freeSeats <= 3
                      ? 'tour-card__seats--low'
                      : 'tour-card__seats--available';
                const seatText =
                  freeSeats === 0
                    ? `Sold out (${tour.totalSeats}/${tour.totalSeats})`
                    : `${freeSeats} free of ${tour.totalSeats} seats`;

                return `
                  <article class="tour-card">
                    <div class="tour-card__media">
                      <img
                        class="tour-card__img"
                        src="${escapeHtml(tour.image)}"
                        alt="${escapeHtml(tour.title)}"
                        loading="lazy"
                      >
                      <span class="tour-card__badge">${escapeHtml(tour.category)}</span>
                    </div>
                    <div class="tour-card__body">
                      <h3 class="tour-card__title">${escapeHtml(tour.title)}</h3>
                      <p class="tour-card__desc">${escapeHtml(tour.description)}</p>
                      <div class="tour-card__schedule">
                        <span>${escapeHtml(tour.date)}</span>
                        <span>&bull;</span>
                        <span>${escapeHtml(tour.time)}</span>
                        <span>&bull;</span>
                        <span>${escapeHtml(tour.duration)}</span>
                      </div>
                      <span class="tour-card__seats ${seatClass}">${seatText}</span>
                      <div class="tour-card__footer">
                        <span class="tour-card__price">$${tour.price}</span>
                        <a href="#tours" class="btn btn--primary" data-page="tours" data-category="${escapeHtml(tour.category)}">
                          Details &amp; Book
                        </a>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    </div>
  `;
}
