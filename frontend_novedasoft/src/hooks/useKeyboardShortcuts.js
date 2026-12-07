import { useEffect } from 'react';

export function useKeyboardShortcuts({ onFocusSearch, onClose, enabled = true }) {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onFocusSearch?.();
      }
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onFocusSearch, onClose, enabled]);
}
