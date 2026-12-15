/**
 * Centralized application state (Store) with localStorage persistence
 * and Observer subscriptions.
 */

const STORAGE_KEY = 'horizon_travel_bookings_v1';

export class Store {
  constructor() {
    this.tours = [];
    this.bookings = this.loadBookings();
    this.listeners = new Set();
    this.filters = {
      search: '',
      category: 'all',
      onlyAvailable: false,
      sortBy: 'date-asc',
      page: 1,
      pageSize: 10,
    };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach((listener) => {
      try {
        listener(this);
      } catch (err) {
        console.error('Store listener error:', err);
      }
    });
  }

  loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('Could not read bookings from localStorage:', err);
      return [];
    }
  }

  saveBookings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bookings));
    } catch (err) {
      console.warn('Could not save bookings to localStorage:', err);
    }
  }

  setTours(tours) {
    this.tours = Array.isArray(tours) ? tours : [];
    this.notify();
  }

  getTours() {
    return this.tours;
  }

  getTourById(tourId) {
    return this.tours.find((t) => Number(t.id) === Number(tourId)) || null;
  }

  getUserBookedSeatsForTour(tourId) {
    return this.bookings
      .filter((b) => Number(b.tourId) === Number(tourId))
      .reduce((sum, b) => sum + Number(b.seats || 0), 0);
  }

  getTotalBookedSeats(tourId) {
    const tour = this.getTourById(tourId);
    if (!tour) return 0;
    return Math.min(tour.totalSeats, tour.bookedSeats + this.getUserBookedSeatsForTour(tourId));
  }

  getFreeSeats(tourId) {
    const tour = this.getTourById(tourId);
    if (!tour) return 0;
    return Math.max(0, tour.totalSeats - this.getTotalBookedSeats(tourId));
  }

  bookTour({ tourId, userName, email, phone, seats }) {
    const tour = this.getTourById(tourId);
    if (!tour) {
      throw new Error('Selected tour was not found.');
    }

    const seatsCount = Number(seats);
    const freeSeats = this.getFreeSeats(tourId);

    if (!Number.isInteger(seatsCount) || seatsCount < 1) {
      throw new Error('Please choose at least 1 seat.');
    }

    if (seatsCount > freeSeats) {
      throw new Error(`Only ${freeSeats} seat(s) left for "${tour.title}".`);
    }

    const booking = {
      id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      tourId: tour.id,
      userName: String(userName || '').trim(),
      email: String(email || '').trim(),
      phone: String(phone || '').trim(),
      seats: seatsCount,
      createdAt: new Date().toISOString(),
    };

    this.bookings.push(booking);
    this.saveBookings();
    this.notify();
    return booking;
  }

  cancelBooking(bookingId) {
    const index = this.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      throw new Error('Booking not found.');
    }

    const [removed] = this.bookings.splice(index, 1);
    this.saveBookings();
    this.notify();
    return removed;
  }

  getBookingsWithTours() {
    return this.bookings
      .map((booking) => ({
        ...booking,
        tour: this.getTourById(booking.tourId),
      }))
      .filter((entry) => entry.tour !== null);
  }

  getBookingsByDate(dateStr) {
    return this.getBookingsWithTours().filter((entry) => entry.tour.date === dateStr);
  }

  setFilter(patch) {
    const shouldResetPage = !('page' in patch);
    this.filters = {
      ...this.filters,
      ...patch,
      page: shouldResetPage ? 1 : Number(patch.page) || 1,
    };
    this.notify();
  }

  getPaginatedTours() {
    const { search, category, onlyAvailable, sortBy, page, pageSize } = this.filters;
    const query = search.trim().toLowerCase();

    let result = this.tours.filter((tour) => {
      if (category !== 'all' && tour.category !== category) {
        return false;
      }
      if (onlyAvailable && this.getFreeSeats(tour.id) <= 0) {
        return false;
      }
      if (query) {
        const haystack = `${tour.title} ${tour.description} ${tour.category} ${tour.guide || ''}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return b.date.localeCompare(a.date);
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'seats-desc':
          return this.getFreeSeats(b.id) - this.getFreeSeats(a.id);
        case 'date-asc':
        default:
          return a.date.localeCompare(b.date);
      }
    });

    const totalItems = result.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (currentPage - 1) * pageSize;
    const items = result.slice(startIdx, startIdx + pageSize);

    return {
      items,
      totalItems,
      totalPages,
      currentPage,
      pageSize,
    };
  }
}

export const store = new Store();
