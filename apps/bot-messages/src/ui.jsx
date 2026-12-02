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

export function ConfirmModal({ title, text, confirmText, busy, onCancel, onConfirm }) {
  return (
    <div className="overlay" onClick={() => !busy && onCancel()}>
      <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
        </div>
        <div className="modal-body">{text}</div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>
            Отмена
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
            {busy && <i className="fa-solid fa-spinner fa-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
