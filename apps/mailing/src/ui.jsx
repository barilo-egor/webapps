import { useCallback, useRef, useState } from 'react';

export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const show = useCallback((message, type = 'info') => {
    window.clearTimeout(timer.current);
    setToast({ message, type, key: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const node = toast ? (
    <div key={toast.key} className={`toast ${toast.type}`} role="status">
      {toast.message}
    </div>
  ) : null;

  return { show, node };
}

export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-foot">{footer}</div>
      </div>
    </div>
  );
}

export function Section({ icon, title, hint, action, children }) {
  return (
    <section className="section">
      <div className="section-head">
        <div>
          <h2>
            <i className={`fa-solid ${icon}`} />
            {title}
          </h2>
          {hint && <div className="hint">{hint}</div>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
