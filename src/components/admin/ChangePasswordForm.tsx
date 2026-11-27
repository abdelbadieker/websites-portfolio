"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction } from "@/lib/actions/admin/auth";
import type { ActionResult } from "@/lib/auth";
import { Alert, Field, Spinner, buttonClass, inputClass } from "./ui";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(changePasswordAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {state ? <Alert tone={state.ok ? "success" : "error"}>{state.ok ? state.message : state.error}</Alert> : null}
      <Field label="كلمة المرور الحالية" htmlFor="current" error={fe.current}>
        <input id="current" name="current" type="password" required autoComplete="current-password" dir="ltr" className={inputClass} aria-invalid={Boolean(fe.current)} />
      </Field>
      <Field label="كلمة المرور الجديدة" htmlFor="password" error={fe.password} hint="10 أحرف على الأقل.">
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className={inputClass} aria-invalid={Boolean(fe.password)} />
      </Field>
      <Field label="تأكيد كلمة المرور الجديدة" htmlFor="confirm" error={fe.confirm}>
        <input id="confirm" name="confirm" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className={inputClass} aria-invalid={Boolean(fe.confirm)} />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("dark")}>
        {pending ? <Spinner /> : null}
        {pending ? "جارٍ الحفظ…" : "تغيير كلمة المرور"}
      </button>
    </form>
  );
}
