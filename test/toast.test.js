import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { escapeHtml, showToast, renderErrorState } from '../src/scripts/utils/toast.js';

describe('toast utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="toast-container"></div><div id="content"></div>';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('escapeHtml escapes HTML special characters and handles non-strings', () => {
    expect(escapeHtml('<script>"alert(\'&test\')"</script>')).toBe(
      '&lt;script&gt;&quot;alert(&#39;&amp;test&#39;)&quot;&lt;/script&gt;'
    );
    expect(escapeHtml(42)).toBe('42');
  });

  it('showToast appends toast with proper role and removes on click or timeout', () => {
    vi.useFakeTimers();

    showToast('Saved!', 'success', 2000);
    const container = document.getElementById('toast-container');
    expect(container.children.length).toBe(1);

    const toast = container.firstElementChild;
    expect(toast.className).toBe('toast toast--success');
    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.textContent).toBe('Saved!');

    vi.advanceTimersByTime(2000);
    expect(container.children.length).toBe(0);

    showToast('Failed!', 'error', 0);
    const errorToast = container.firstElementChild;
    expect(errorToast.getAttribute('role')).toBe('alert');
    errorToast.click();
    expect(container.children.length).toBe(0);
  });

  it('showToast safely exits if #toast-container is absent', () => {
    document.body.innerHTML = '';
    expect(() => showToast('Hello')).not.toThrow();
  });

  it('renderErrorState escapes message and triggers retry callback', () => {
    const content = document.getElementById('content');
    const onRetry = vi.fn();

    renderErrorState(content, 'Bad <tag> error', onRetry);
    expect(content.innerHTML).toContain('Bad &lt;tag&gt; error');

    const retryBtn = content.querySelector('#retry-action-btn');
    expect(retryBtn).not.toBeNull();
    retryBtn.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renderErrorState handles missing retry callback and null container safely', () => {
    expect(() => renderErrorState(null, 'Err')).not.toThrow();

    const content = document.getElementById('content');
    renderErrorState(content, 'Simple error');
    expect(content.querySelector('#retry-action-btn')).toBeNull();
  });
});
