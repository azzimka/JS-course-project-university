import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Store } from '../src/scripts/state/store.js';

function makeTours(count = 12) {
  const categories = ['city', 'nature', 'gastro', 'history', 'adventure'];
  return Array.from({ length: count }, (_, idx) => {
    const id = idx + 1;
    return {
      id,
      title: `Tour ${String(id).padStart(2, '0')}`,
      category: categories[idx % categories.length],
      description: `Description for tour ${id}`,
      date: `2026-12-${String((idx % 28) + 1).padStart(2, '0')}`,
      time: '10:00',
      duration: '3 hours',
      price: 20 + idx * 10,
      totalSeats: 15,
      bookedSeats: id === 3 ? 15 : 5,
      guide: `Guide ${id}`,
      image: `./assets/images/tour-${String(id).padStart(2, '0')}.jpg`,
    };
  });
}

describe('Store', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('handles tours, subscriptions, unsubscriptions, and listener errors safely', () => {
    const store = new Store();
    const listener = vi.fn();
    const brokenListener = vi.fn(() => {
      throw new Error('Listener failure');
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const unsub1 = store.subscribe(listener);
    store.subscribe(brokenListener);

    const sample = makeTours(3);
    store.setTours(sample);

    expect(store.getTours()).toHaveLength(3);
    expect(store.getTourById(2)?.title).toBe('Tour 02');
    expect(store.getTourById(999)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(consoleSpy).toHaveBeenCalledTimes(1);

    unsub1();
    store.setTours(sample);
    expect(listener).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });

  it('recovers cleanly from corrupt localStorage JSON', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('horizon_travel_bookings_v1', '{not-valid-json');

    const store = new Store();
    expect(store.loadBookings()).toEqual([]);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('books seats, calculates free/total seats, persists to localStorage, and cancels bookings', () => {
    const store = new Store();
    store.setTours(makeTours(4));

    expect(store.getFreeSeats(1)).toBe(10);
    expect(store.getTotalBookedSeats(1)).toBe(5);
    expect(store.getFreeSeats(999)).toBe(0);
    expect(store.getTotalBookedSeats(999)).toBe(0);

    const booking = store.bookTour({
      tourId: 1,
      userName: ' Azim ',
      email: ' azim@example.com ',
      phone: ' +998901234567 ',
      seats: 3,
    });

    expect(booking.userName).toBe('Azim');
    expect(store.getUserBookedSeatsForTour(1)).toBe(3);
    expect(store.getTotalBookedSeats(1)).toBe(8);
    expect(store.getFreeSeats(1)).toBe(7);
    expect(store.getBookingsWithTours()).toHaveLength(1);
    expect(store.getBookingsByDate('2026-12-01')).toHaveLength(1);

    const saved = JSON.parse(localStorage.getItem('horizon_travel_bookings_v1'));
    expect(saved).toHaveLength(1);

    expect(() =>
      store.bookTour({ tourId: 999, userName: 'A', email: 'a@b.c', phone: '1234567', seats: 1 })
    ).toThrow('not found');

    expect(() =>
      store.bookTour({ tourId: 1, userName: 'A', email: 'a@b.c', phone: '1234567', seats: 0 })
    ).toThrow('at least 1 seat');

    expect(() =>
      store.bookTour({ tourId: 1, userName: 'A', email: 'a@b.c', phone: '1234567', seats: 99 })
    ).toThrow('Only 7 seat(s) left');

    const removed = store.cancelBooking(booking.id);
    expect(removed.id).toBe(booking.id);
    expect(store.getFreeSeats(1)).toBe(10);
    expect(() => store.cancelBooking('missing_id')).toThrow('Booking not found');
  });

  it('filters, searches, sorts (all 5 modes), and paginates max 10 per page', () => {
    const store = new Store();
    store.setTours(makeTours(12));

    const page1 = store.getPaginatedTours();
    expect(page1.items).toHaveLength(10);
    expect(page1.totalItems).toBe(12);
    expect(page1.totalPages).toBe(2);
    expect(page1.currentPage).toBe(1);

    store.setFilter({ page: 2 });
    const page2 = store.getPaginatedTours();
    expect(page2.items).toHaveLength(2);
    expect(page2.currentPage).toBe(2);

    // Non-page filter patch resets page back to 1
    store.setFilter({ search: 'Tour 04' });
    const searched = store.getPaginatedTours();
    expect(searched.currentPage).toBe(1);
    expect(searched.totalItems).toBe(1);

    store.setFilter({ search: '', category: 'city' });
    expect(store.getPaginatedTours().items.every((t) => t.category === 'city')).toBe(true);

    store.setFilter({ category: 'all', onlyAvailable: true });
    expect(store.getPaginatedTours().totalItems).toBe(11);

    store.setFilter({ onlyAvailable: false, sortBy: 'price-desc' });
    const priceDesc = store.getPaginatedTours().items;
    expect(priceDesc[0].price).toBeGreaterThanOrEqual(priceDesc[1].price);

    store.setFilter({ sortBy: 'price-asc' });
    const priceAsc = store.getPaginatedTours().items;
    expect(priceAsc[0].price).toBeLessThanOrEqual(priceAsc[1].price);

    store.setFilter({ sortBy: 'date-desc' });
    const dateDesc = store.getPaginatedTours().items;
    expect(dateDesc[0].date >= dateDesc[1].date).toBe(true);

    store.setFilter({ sortBy: 'seats-desc' });
    const seatsDesc = store.getPaginatedTours().items;
    expect(store.getFreeSeats(seatsDesc[0].id)).toBeGreaterThanOrEqual(
      store.getFreeSeats(seatsDesc[1].id)
    );
  });
});
