/**
 * API service for loading tours data asynchronously with timeout & validation.
 */

const TOURS_ENDPOINT = './data/tours.json';
const REQUEST_TIMEOUT_MS = 8000;

function validateTour(item) {
  return (
    item &&
    typeof item.id !== 'undefined' &&
    typeof item.title === 'string' &&
    typeof item.date === 'string' &&
    typeof item.price === 'number' &&
    typeof item.totalSeats === 'number' &&
    typeof item.bookedSeats === 'number'
  );
}

export async function fetchTours(endpoint = TOURS_ENDPOINT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Failed to load tours (HTTP ${response.status} ${response.statusText})`);
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Tours API returned an empty or invalid dataset.');
    }

    const validTours = data.filter(validateTour);
    if (validTours.length === 0) {
      throw new Error('No valid tour records found in API response.');
    }

    return validTours;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timed out while loading excursions. Please try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
