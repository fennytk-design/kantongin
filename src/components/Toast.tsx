import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Beri = (pesan: string) => void;
const Ctx = createContext<Beri>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [pesan, setPesan] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const beri = useCallback<Beri>((p) => {
    setPesan(p);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPesan(null), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Ctx.Provider value={beri}>
      {children}
      <div className="toast-wadah" aria-live="polite">
        {pesan && <div className="toast">{pesan}</div>}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
