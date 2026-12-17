import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, HelpCircle } from 'lucide-react';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const close = useCallback((result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
  }, []);

  const confirm = useCallback((nextOptions: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setOptions(nextOptions);
    });
  }, []);

  useEffect(() => {
    if (!options) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(false);
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [options, close]);

  const value = useMemo(() => ({ confirm }), [confirm]);
  const tone = options?.tone ?? 'danger';
  const Icon = tone === 'danger' ? AlertTriangle : HelpCircle;

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {options
        ? createPortal(
            <div className="modal-layer no-print">
              <div className="modal-backdrop-custom" onClick={() => close(false)} aria-hidden="true" />
              <div
                className="confirm-card"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
                aria-describedby="confirm-dialog-message"
              >
                <div className={`confirm-card__icon confirm-card__icon--${tone}`}>
                  <Icon size={24} aria-hidden="true" />
                </div>
                <h2 id="confirm-dialog-title">{options.title}</h2>
                <p id="confirm-dialog-message">{options.message}</p>
                <div className="confirm-card__actions">
                  <button type="button" className="btn btn-ghost" onClick={() => close(false)}>
                    {options.cancelLabel ?? 'Keep it'}
                  </button>
                  <button
                    type="button"
                    className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-brand'}`}
                    onClick={() => close(true)}
                    autoFocus
                  >
                    {options.confirmLabel ?? 'Confirm'}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used inside ConfirmProvider');
  return context;
}
