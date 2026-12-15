import { store } from '../state/store.js';
import { escapeHtml } from '../utils/toast.js';

function openLightbox(tour) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const previouslyFocused = document.activeElement;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="lightbox-backdrop" role="presentation">
      <div
        class="modal"
        style="max-width: 720px;"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
      >
        <div class="modal__header">
          <h2 id="lightbox-title">${escapeHtml(tour.title)}</h2>
          <button
            type="button"
            class="modal__close"
            id="lightbox-close-btn"
            aria-label="Close image preview"
          >
            &times;
          </button>
        </div>

        <figure style="margin: 0;">
          <img
            src="${escapeHtml(tour.image)}"
            alt="${escapeHtml(tour.title)}"
            style="width: 100%; max-height: 65vh; object-fit: contain; border-radius: 6px; background: #102a43;"
          />
          <figcaption style="margin-top: 0.75rem; font-size: 0.9rem; color: #627d98;">
            <strong style="color: #102a43; text-transform: capitalize;">${escapeHtml(tour.category)}</strong>
            &bull; ${escapeHtml(tour.date)} &bull; ${escapeHtml(tour.description)}
          </figcaption>
        </figure>
      </div>
    </div>
  `;

  const backdrop = document.getElementById('lightbox-backdrop');
  const closeBtn = document.getElementById('lightbox-close-btn');

  const closeLightbox = () => {
    document.removeEventListener('keydown', handleKeyDown);
    modalRoot.innerHTML = '';
    if (previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      closeLightbox();
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  closeBtn.addEventListener('click', closeLightbox);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closeLightbox();
    }
  });

  closeBtn.focus();
}

/**
 * Renders the 300x300 px adaptive photo gallery from API tour data.
 * @param {HTMLElement} container
 */
export function render(container) {
  const tours = store.getTours();
  let fitMode = 'cover';

  container.innerHTML = `
    <div class="main__container">
      <section class="gallery" aria-label="Excursion photo gallery">
        <div class="gallery__toolbar">
          <div>
            <h1 class="section-header__title">Travel Gallery</h1>
            <p class="section-header__subtitle">
              Highlights from our city walks, mountain expeditions, and cultural routes. Click any photo to view full size.
            </p>
          </div>
          <div class="gallery__modes" role="group" aria-label="Image fit mode">
            <button type="button" class="btn btn--primary" data-fit="cover">Cover (Crop)</button>
            <button type="button" class="btn btn--secondary" data-fit="contain">Contain (Full Frame)</button>
          </div>
        </div>

        <div class="gallery__grid" id="gallery-grid">
          ${tours
            .map(
              (tour) => `
              <figure
                class="gallery__card"
                data-lightbox-id="${tour.id}"
                tabindex="0"
                role="button"
                aria-label="Open full preview of ${escapeHtml(tour.title)}"
              >
                <div class="gallery__frame">
                  <img
                    src="${escapeHtml(tour.image)}"
                    alt="${escapeHtml(tour.title)}"
                    class="gallery__img"
                    loading="lazy"
                  />
                </div>
                <figcaption class="gallery__caption">${escapeHtml(tour.title)}</figcaption>
              </figure>
            `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;

  const modeButtons = container.querySelectorAll('[data-fit]');
  const images = container.querySelectorAll('.gallery__img');
  const gridEl = container.querySelector('#gallery-grid');

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      fitMode = btn.dataset.fit;
      modeButtons.forEach((b) => {
        const isActive = b.dataset.fit === fitMode;
        b.classList.toggle('btn--primary', isActive);
        b.classList.toggle('btn--secondary', !isActive);
      });
      images.forEach((img) => {
        img.classList.toggle('gallery__img--contain', fitMode === 'contain');
      });
    });
  });

  const handleOpenCard = (card) => {
    const tourId = Number(card.dataset.lightboxId);
    const tour = store.getTourById(tourId);
    if (tour) openLightbox(tour);
  };

  gridEl.addEventListener('click', (event) => {
    const card = event.target.closest('[data-lightbox-id]');
    if (card) handleOpenCard(card);
  });

  gridEl.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('[data-lightbox-id]');
    if (card) {
      event.preventDefault();
      handleOpenCard(card);
    }
  });
}
