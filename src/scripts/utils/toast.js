/**
 * Reusable UI notification and error-state helpers.
 */

export function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.textContent = message;

  const remove = () => {
    toast.remove();
  };

  toast.addEventListener('click', remove);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(remove, duration);
  }
}

export function renderErrorState(container, message, onRetry) {
  if (!container) return;

  container.innerHTML = `
    <div class="main__container">
      <section class="error-state" role="alert">
        <h2>Something went wrong</h2>
        <p>${escapeHtml(message)}</p>
        ${onRetry ? '<button type="button" class="btn btn--primary" id="retry-action-btn">Try Again</button>' : ''}
      </section>
    </div>
  `;

  if (onRetry) {
    const retryBtn = container.querySelector('#retry-action-btn');
    retryBtn?.addEventListener('click', onRetry);
  }
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
