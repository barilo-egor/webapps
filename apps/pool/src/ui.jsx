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

export function FormModal({ title, onClose, onSubmit, busy, submitText, submitDisabled, danger, children }) {
  const close = () => {
    if (!busy) onClose();
  };

  return (
    <div className="overlay" onClick={close}>
      <form
        className="modal"
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy && !submitDisabled) onSubmit();
        }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={close} disabled={busy} aria-label="Закрыть">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={close} disabled={busy}>
            Отмена
          </button>
          <button
            type="submit"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            disabled={busy || submitDisabled}
          >
            {busy && <i className="fa-solid fa-spinner fa-spin" />}
            {submitText}
          </button>
        </div>
      </form>
    </div>
  );
}

export function Loading() {
  return (
    <div className="state-box">
      <i className="fa-solid fa-spinner fa-spin" />
      <span>Загрузка…</span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner">
      <span>{message}</span>
      <button type="button" className="btn" onClick={onRetry}>
        Повторить
      </button>
    </div>
  );
}
