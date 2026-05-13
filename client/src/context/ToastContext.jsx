import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext();

export const useToast = () => {
  return useContext(ToastContext);
};

let toastIdCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = ++toastIdCounter;
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-remove after 3500ms
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}

      {/* Toast Container — fixed top-right */}
      <div className="fixed top-20 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 bg-auction-card px-5 py-4 shadow-[0_10px_40px_rgba(0,0,0,0.5)] min-w-[300px] max-w-[400px] border-l-2 toast-enter
              ${toast.type === 'success' ? 'border-auction-gold' : ''}
              ${toast.type === 'error' ? 'border-auction-red' : ''}
              ${toast.type === 'info' ? 'border-auction-blue' : ''}
            `}
          >
            {/* Icon */}
            <span className="text-sm mt-0.5 flex-shrink-0">
              {toast.type === 'success' && <span className="text-auction-gold">✓</span>}
              {toast.type === 'error' && <span className="text-auction-red">✕</span>}
              {toast.type === 'info' && <span className="text-auction-blue">ℹ</span>}
            </span>

            <p className="text-[13px] font-mono text-auction-text leading-relaxed flex-1">
              {toast.message}
            </p>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-auction-muted hover:text-auction-text text-sm transition-colors flex-shrink-0 ml-2"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastContext;
