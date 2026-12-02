import { useCallback, useRef, useState } from 'react';

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const show = useCallback((message, type = 'info') => {
    window.clearTimeout(timer.current);
    setToast({ message, type, key: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), type === 'error' ? 8000 : 4000);
  }, []);

  const node = toast ? (
    <div key={toast.key} className={`toast ${toast.type}`} role="status">
      {toast.message}
    </div>
  ) : null;

  return { show, node };
}
