import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useServer } from '../../context/ServerContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useServer();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((toast) => {
        const styles = {
          success: {
            border: 'border-[#4B6B43]',
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
            tag: 'CONFIRMADO',
          },
          info: {
            border: 'border-[#06B6D4]',
            icon: <Info className="w-5 h-5 text-[#06B6D4] shrink-0" />,
            tag: 'TELEMETRIA',
          },
          warning: {
            border: 'border-[#F59E0B]',
            icon: <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0" />,
            tag: 'CONDECORAÇÃO',
          },
          danger: {
            border: 'border-[#EF4444]',
            icon: <ShieldAlert className="w-5 h-5 text-[#EF4444] shrink-0" />,
            tag: 'MODERAÇÃO',
          },
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto bg-[#141920]/95 backdrop-blur-md border-l-4 ${styles.border} border-y border-r border-y-[#232B35] border-r-[#232B35] rounded shadow-2xl p-3.5 flex items-start gap-3`}
          >
            {styles.icon}
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] tracking-widest text-slate-400 uppercase">
                HUD // {styles.tag}
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">{toast.title}</div>
              <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-500 hover:text-slate-200 p-0.5"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
