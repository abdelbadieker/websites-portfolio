"use client";

// Toasts + confirm dialogs for the admin dashboard.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { buttonClass } from "./ui";
import { cn } from "./lib/format";

type ToastTone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
}

interface AdminUi {
  toast: (message: string, tone?: ToastTone) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const Ctx = createContext<AdminUi | null>(null);

export function useAdminUi(): AdminUi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdminUi must be used inside <AdminProviders>");
  return ctx;
}

export const useToast = () => useAdminUi().toast;
export const useConfirm = () => useAdminUi().confirm;

const toastIcons = { success: CircleCheck, error: CircleAlert, info: Info } as const;

export function AdminProviders({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), tone === "error" ? 7000 : 4000);
    },
    [dismiss],
  );

  const confirm = useCallback(
    (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setDialog({ ...opts, resolve });
      }),
    [],
  );

  const close = (value: boolean) => {
    dialog?.resolve(value);
    setDialog(null);
  };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[200] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const Icon = toastIcons[t.tone];
          return (
            <div
              key={t.id}
              role={t.tone === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg",
                t.tone === "success" && "border-emerald-200 bg-white text-ink",
                t.tone === "error" && "border-red-200 bg-white text-red-800",
                t.tone === "info" && "border-line bg-white text-ink",
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 size-[18px] shrink-0",
                  t.tone === "success" && "text-emerald-600",
                  t.tone === "error" && "text-red-600",
                  t.tone === "info" && "text-sky-600",
                )}
                aria-hidden
              />
              <p className="min-w-0 flex-1 leading-6">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} className="text-muted hover:text-ink" aria-label="إغلاق">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
      {dialog ? <ConfirmDialog {...dialog} onClose={close} /> : null}
    </Ctx.Provider>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  tone = "danger",
  onClose,
}: ConfirmOptions & { onClose: (v: boolean) => void }) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[210] grid place-items-center bg-ink/40 p-4" onMouseDown={() => onClose(false)}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded-2xl border border-line bg-white p-5 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full",
              tone === "danger" ? "bg-red-50 text-red-600" : "bg-accent-soft text-ink",
            )}
          >
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="text-base font-semibold text-ink">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm leading-7 text-muted">{description}</p> : null}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className={buttonClass("secondary")} onClick={() => onClose(false)}>
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className={buttonClass(tone === "danger" ? "danger" : "primary")}
            onClick={() => onClose(true)}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
