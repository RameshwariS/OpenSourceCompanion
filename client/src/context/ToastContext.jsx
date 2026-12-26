import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import RedPanda from '../components/RedPanda';

const ToastContext = createContext(null);

const TOAST_STYLE = {
  success: 'bg-primary text-on-primary',
  error: 'bg-danger text-on-danger',
  celebrate: 'border border-line bg-surface text-ink',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const show = useCallback((message, type, { celebrate = false } = {}) => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, message, type, celebrate }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const value = useMemo(
    () => ({ success: (m, options) => show(m, 'success', options), error: (m) => show(m, 'error') }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* aria-live so screen readers announce new toasts */}
      <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${TOAST_STYLE[t.celebrate ? 'celebrate' : t.type]}`}
          >
            {t.celebrate && <RedPanda flag className="h-14 w-14 shrink-0" />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}