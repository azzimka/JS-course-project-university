import { showToast } from '../utils/toast.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Renders the Contacts page with bureau details, contact form, and embedded OpenStreetMap.
 * @param {HTMLElement} container
 */
export function render(container) {
  container.innerHTML = `
    <div class="main__container">
      <div class="section-header">
        <div>
          <h1 class="section-header__title">Contact Horizon Travel Bureau</h1>
          <p class="section-header__subtitle">
            Visit our downtown office, call our coordinators, or send us an inquiry online.
          </p>
        </div>
      </div>

      <div class="contacts">
        <section class="contacts__info" aria-label="Bureau contact information and message form">
          <h2 style="font-size: 1.125rem;">Bureau Office</h2>
          <ul class="contacts__list">
            <li><strong>Address:</strong> 15 Amir Temur Avenue, Tashkent 100000</li>
            <li><strong>Phone:</strong> <a href="tel:+998712004590">+998 (71) 200-45-90</a></li>
            <li><strong>Email:</strong> <a href="mailto:hello@horizontravel.uz">hello@horizontravel.uz</a></li>
            <li><strong>Working Hours:</strong> Mon&ndash;Sat: 09:00 &ndash; 19:00, Sun: 10:00 &ndash; 16:00</li>
          </ul>

          <h2 style="font-size: 1.125rem; margin-top: 1.5rem; margin-bottom: 0.75rem;">Send Us a Message</h2>
          <form class="modal__form" id="contact-form" novalidate>
            <div class="modal__field">
              <label for="contact-name">Your Name</label>
              <input
                id="contact-name"
                name="name"
                type="text"
                class="modal__input"
                placeholder="Your full name"
                required
              />
              <span class="modal__error" data-contact-error="name" aria-live="polite"></span>
            </div>

            <div class="modal__field">
              <label for="contact-email">Email</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                class="modal__input"
                placeholder="you@example.com"
                required
              />
              <span class="modal__error" data-contact-error="email" aria-live="polite"></span>
            </div>

            <div class="modal__field">
              <label for="contact-message">Message</label>
              <textarea
                id="contact-message"
                name="message"
                rows="3"
                class="modal__input"
                placeholder="Ask about private group tours, accessibility, or custom schedules..."
                required
              ></textarea>
              <span class="modal__error" data-contact-error="message" aria-live="polite"></span>
            </div>

            <button type="submit" class="btn btn--primary">Send Inquiry</button>
          </form>
        </section>

        <section class="contacts__map-wrap" aria-label="Office location map">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
            <h2 style="font-size: 1.125rem;">Find Us on the Map</h2>
            <a
              href="https://www.openstreetmap.org/?mlat=41.3111&mlon=69.2797#map=16/41.3111/69.2797"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--secondary"
            >
              Open Larger Map
            </a>
          </div>
          <iframe
            class="contacts__map"
            title="Horizon Travel Bureau Office Location Map"
            loading="lazy"
            src="https://www.openstreetmap.org/export/embed.html?bbox=69.2720%2C41.3050%2C69.2880%2C41.3180&layer=mapnik&marker=41.3111%2C69.2797"
          ></iframe>
        </section>
      </div>
    </div>
  `;

  const form = container.querySelector('#contact-form');
  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = form.querySelector('[name="name"]').value.trim();
    const email = form.querySelector('[name="email"]').value.trim();
    const message = form.querySelector('[name="message"]').value.trim();

    const errors = {
      name: name.length < 2 ? 'Please enter your name (at least 2 characters).' : '',
      email: !EMAIL_PATTERN.test(email) ? 'Please enter a valid email address.' : '',
      message: message.length < 10 ? 'Please write a message (at least 10 characters).' : '',
    };

    let hasErrors = false;
    Object.entries(errors).forEach(([field, errText]) => {
      const el = form.querySelector(`[data-contact-error="${field}"]`);
      if (el) el.textContent = errText;
      if (errText) hasErrors = true;
    });

    if (hasErrors) return;

    form.reset();
    showToast('Thank you! Your inquiry has been sent to our team.', 'success');
  });
}
