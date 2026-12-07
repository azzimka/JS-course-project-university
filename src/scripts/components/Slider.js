import { escapeHtml } from '../utils/toast.js';

export class Slider {
  constructor(tours = [], options = {}) {
    this.trackEl = document.getElementById('slider-track');
    this.dotsEl = document.getElementById('slider-dots');
    this.prevBtn = document.getElementById('slider-prev');
    this.nextBtn = document.getElementById('slider-next');
    this.sliderEl = this.trackEl?.closest('.slider') || null;

    // Prefer landscape tours for the hero banner; fallback to first 5 tours
    const preferredIds = [1, 4, 6, 7, 12];
    const featured = tours.filter((t) => preferredIds.includes(Number(t.id)));
    this.slides = (featured.length > 0 ? featured : tours).slice(0, 5);

    this.currentIndex = 0;
    this.intervalMs = options.intervalMs || 4500;
    this.timerId = null;

    if (this.trackEl && this.slides.length > 0) {
      this.render();
      this.bindEvents();
      this.startAutoplay();
    }
  }

  render() {
    this.trackEl.innerHTML = this.slides
      .map(
        (tour) => `
          <div class="slider__slide">
            <img
              class="slider__img"
              src="${escapeHtml(tour.image)}"
              alt="${escapeHtml(tour.title)}"
              loading="eager"
            >
            <div class="slider__overlay">
              <h2 class="slider__title">${escapeHtml(tour.title)}</h2>
              <p class="slider__meta">
                ${escapeHtml(tour.date)} at ${escapeHtml(tour.time)} &bull; ${escapeHtml(tour.duration)} &bull; $${tour.price}
              </p>
            </div>
          </div>
        `
      )
      .join('');

    if (this.dotsEl) {
      this.dotsEl.innerHTML = this.slides
        .map(
          (tour, idx) => `
            <button
              type="button"
              class="slider__dot ${idx === 0 ? 'slider__dot--active' : ''}"
              data-slide-index="${idx}"
              role="tab"
              aria-selected="${idx === 0 ? 'true' : 'false'}"
              aria-label="Go to slide ${idx + 1}: ${escapeHtml(tour.title)}"
            ></button>
          `
        )
        .join('');
    }

    this.updateView();
  }

  bindEvents() {
    this.prevBtn?.addEventListener('click', () => {
      this.prev();
      this.restartAutoplay();
    });

    this.nextBtn?.addEventListener('click', () => {
      this.next();
      this.restartAutoplay();
    });

    this.dotsEl?.addEventListener('click', (event) => {
      const dot = event.target.closest('[data-slide-index]');
      if (!dot) return;
      this.goTo(Number(dot.dataset.slideIndex));
      this.restartAutoplay();
    });

    this.sliderEl?.addEventListener('mouseenter', () => this.stopAutoplay());
    this.sliderEl?.addEventListener('mouseleave', () => this.startAutoplay());
  }

  goTo(index) {
    const count = this.slides.length;
    if (count === 0) return;
    this.currentIndex = ((index % count) + count) % count;
    this.updateView();
  }

  next() {
    this.goTo(this.currentIndex + 1);
  }

  prev() {
    this.goTo(this.currentIndex - 1);
  }

  updateView() {
    if (this.trackEl) {
      this.trackEl.style.transform = `translateX(-${this.currentIndex * 100}%)`;
    }

    if (this.dotsEl) {
      const dots = this.dotsEl.querySelectorAll('.slider__dot');
      dots.forEach((dot, idx) => {
        const isActive = idx === this.currentIndex;
        dot.classList.toggle('slider__dot--active', isActive);
        dot.setAttribute('aria-selected', String(isActive));
      });
    }
  }

  startAutoplay() {
    this.stopAutoplay();
    if (this.slides.length <= 1) return;
    this.timerId = setInterval(() => this.next(), this.intervalMs);
  }

  stopAutoplay() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  restartAutoplay() {
    this.startAutoplay();
  }
}
