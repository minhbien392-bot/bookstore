import { useEffect, useRef } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useToastStore } from '../stores/useToastStore';

const STYLE_MAP = {
  success: 'bg-[#ECFDF5] text-[#14532D] border-[#86EFAC]',
  error: 'bg-[#FEF2F2] text-[#7F1D1D] border-[#FCA5A5]',
  warning: 'bg-[#FFFBEB] text-[#78350F] border-[#FCD34D]',
  info: 'bg-[#FFFEFA] text-[#1C1917] border-[#DFD5C4]',
};

const ICON_COLOR = {
  success: 'text-[#15803D]',
  error: 'text-[#B91C1C]',
  warning: 'text-[#D97706]',
  info: 'text-[#1B4D3E]',
};

const ICON_MAP = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();
  const popoverRef = useRef(null);
  const toastSignature = toasts.map((t) => t.id).join(',');

  useEffect(() => {
    const el = popoverRef.current;
    if (!el || typeof el.showPopover !== 'function') return;

    try {
      if (toasts.length > 0) {
        // Đưa vùng toast lên Top Layer sau mỗi thay đổi để luôn nổi trên native <dialog>
        if (el.matches(':popover-open')) {
          el.hidePopover();
        }
        el.showPopover();
      } else if (el.matches(':popover-open')) {
        el.hidePopover();
      }
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ Popover API
    }
  }, [toasts.length, toastSignature]);

  if (toasts.length === 0) {
    return (
      <div
        ref={popoverRef}
        popover="manual"
        aria-live="polite"
        className="fixed top-[calc(var(--hh-header-height)+0.75rem)] right-4 left-auto bottom-auto inset-auto m-0 p-0 border-0 bg-transparent overflow-visible w-[calc(100vw-2rem)] max-w-sm pointer-events-none z-50"
      />
    );
  }

  return (
    <div
      ref={popoverRef}
      popover="manual"
      className="fixed top-[calc(var(--hh-header-height)+0.75rem)] right-4 left-auto bottom-auto inset-auto m-0 p-0 border-0 bg-transparent overflow-visible w-[calc(100vw-2rem)] max-w-sm pointer-events-none z-50"
      aria-live="polite"
    >
      <div className="flex flex-col gap-2">
        {toasts.map((toast) => {
          const Icon = ICON_MAP[toast.type] || Info;
          return (
            <div
              key={toast.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-lg ${
                STYLE_MAP[toast.type] || STYLE_MAP.info
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 mt-1 ${ICON_COLOR[toast.type] || ICON_COLOR.info}`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium flex-1 leading-snug pt-0.5">{toast.message}</span>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="min-w-8 min-h-8 -mr-1.5 -my-0.5 inline-flex items-center justify-center rounded-lg opacity-75 hover:opacity-100 hover:bg-black/5 transition-colors cursor-pointer shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
