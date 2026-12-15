import { describe, it, expect, afterEach, vi } from 'vitest';
import { validateTour, fetchTours } from '../src/scripts/api/toursApi.js';

const VALID_TOUR = {
  id: 1,
  title: 'Old Town Walking Tour',
  category: 'city',
  description: 'Historic walk',
  date: '2026-12-01',
  time: '10:00',
  duration: '3 hours',
  price: 25,
  totalSeats: 20,
  bookedSeats: 10,
  guide: 'Elena Petrova',
  image: './assets/images/tour-01.jpg',
};

describe('toursApi', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('validateTour validates required fields and types', () => {
    expect(validateTour(VALID_TOUR)).toBe(true);
    expect(validateTour(null)).toBeFalsy();
    expect(validateTour({ ...VALID_TOUR, id: undefined })).toBe(false);
    expect(validateTour({ ...VALID_TOUR, price: '25' })).toBe(false);
    expect(validateTour({ ...VALID_TOUR, totalSeats: null })).toBe(false);
  });

  it('fetchTours returns only valid tour entries from array response', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [VALID_TOUR, { id: 2, title: 'Broken' }],
    });

    const tours = await fetchTours('/mock/tours.json');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(tours).toHaveLength(1);
    expect(tours[0].title).toBe('Old Town Walking Tour');
  });

  it('fetchTours throws descriptive error on HTTP failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Server Error',
    });

    await expect(fetchTours()).rejects.toThrow('HTTP 500 Server Error');
  });

  it('fetchTours throws when API returns empty array or invalid dataset', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    await expect(fetchTours()).rejects.toThrow('empty or invalid dataset');

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ invalid: true }],
    });

    await expect(fetchTours()).rejects.toThrow('No valid tour records');
  });

  it('fetchTours throws timeout message on AbortError', async () => {
    const abortError = new Error('Aborted');
    abortError.name = 'AbortError';
    globalThis.fetch = vi.fn().mockRejectedValue(abortError);

    await expect(fetchTours()).rejects.toThrow('Request timed out');
  });
});
