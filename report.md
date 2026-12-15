# Horizon Travel Bureau — Final Project Report

**Author:** Azimbek Gulyamov  
**Topic:** Tourism Bureau Web Application  
**Repository:** https://autocode.git.epam.com/azimbek_gulyamov/final-project-js  
**Architecture:** Single Page Application (SPA) with Vanilla ES6+ Modules, Dynamic `import()`, and Modular SCSS (BEM)

---

## Project Stages Overview

### Stage 1: Project Setup
- Initialized the repository with connected remotes for **EPAM Autocode (`origin`)** and **GitHub (`github`)**.
- Configured `.gitignore` (`node_modules/`, macOS system files, local planning drafts).
- Installed `sass` (`--save-dev`) and configured `package.json` scripts (`compile`, `build:scss`, `watch:scss`) while preserving mandatory Autocode scripts (`postinstall`, `test`, `build`).
- Structured modular SCSS architecture (`_variables.scss`, `_mixins.scss`, `_placeholders.scss`, `_base.scss`, `_components.scss`, `mobile.scss`, `style.scss`) compiling to `src/dist/style.css` and `src/dist/style.min.css`.

### Stage 2: Web Application Development
- **Semantic HTML Shell (`src/index.html`):** `<header>` with sticky top navigation bar, burger menu, `Excursions` category submenu toggle, `<section class="slider">`, dynamic `<nav class="breadcrumbs">`, `<main id="app-content">`, `<footer>`, modal container (`#modal-root`), and toast container (`#toast-container`).
- **Data & State Layer:**
  - `src/data/tours.json`: 12 structured excursions across 5 categories (`city`, `nature`, `gastro`, `history`, `adventure`) with local image assets (`src/assets/images/tour-01.jpg`–`tour-12.jpg`, `logo.png`).
  - `src/scripts/api/toursApi.js`: asynchronous `fetch` API loading with validation and HTTP/timeout error handling.
  - `src/scripts/state/store.js`: centralized reactive `Store` with `localStorage` persistence for bookings, live free-seat calculation, filtering, sorting, and client-side pagination (max 10 items per page).
  - `src/scripts/utils/toast.js`: toast notifications, retryable error banner UI, and HTML escaping helper.
- **SPA Router & Dynamic Imports (`src/scripts/main.js`):** Hash-based navigation with dynamic `import()`, synchronized active nav states, category submenu toggling, and breadcrumbs.
- **UI Components (`src/scripts/components/`):**
  - `Slider.js`: auto-playing featured tours carousel with pause-on-hover, previous/next buttons, and pagination dots.
  - `Home.js`: bureau overview, live stats (scheduled tours, free seats, user bookings), and upcoming excursions preview.
  - `ToursList.js`: real-time search, category & availability filtering, multi-field sorting, seat status indicators (`Free`, `Almost full`, `Sold Out`), and client pagination.
  - `BookingModal.js`: interactive booking modal with form validation, dynamic total price calculation, Escape/backdrop close, and real-time seat updates.
  - `Calendar.js`: monthly calendar grid highlighting today and booked dates, date inspection panel, booking cancellation (returning seats to the catalog), and quick jump to registered tours.
  - `Gallery.js`: 300x300 px adaptive photo grid with `Cover (Crop)` / `Contain (Full Frame)` toggle and full-size lightbox modal.
  - `Contacts.js`: bureau contact information, validated inquiry form with toast feedback, and embedded interactive OpenStreetMap (`<iframe>`).

### Stage 3: Project Compilation & Quality Gates
- **Code Style (`lint`):** Configured **ESLint** (`eslint.config.mjs`) for all JavaScript modules and test files, and **Stylelint** (`.stylelintrc.json` extending `stylelint-config-standard-scss` with BEM class rules) for all SCSS files. Added `"lint"` (`npm run lint:js && npm run lint:scss`) to `package.json`; all lint checks pass with `0` errors and `0` warnings.
- **Unit Testing (`test`):** Configured **Vitest** (`vitest.config.mjs`) with `jsdom` and wired `test/package.json` so `npm test` runs the full suite (`test/toast.test.js`, `test/toursApi.test.js`, `test/store.test.js`, `test/components.test.js` — 4 test suites, 22 unit tests passing, covering API, Store, utilities, routing, and all UI components).

### Stage 4 & Stage 5: Validation & Submission
- Verified `npm run compile`, `npm run lint`, `npm test`, and `npm run build` all pass with exit code `0`.
- Validated `src/index.html` with the W3C Markup Validator (`0` errors, `0` warnings).
- Executed end-to-end browser verification across all pages (`Home`, `Excursions`, `My Calendar`, `Gallery`, `Contacts`) with `0` console errors and `0` horizontal overflow across `1440px`, `768px`, `375px`, and `320px`.
- Committed and pushed all verified source, compiled assets, configs, tests, and this report to `origin` (EPAM Autocode) and `github`.
