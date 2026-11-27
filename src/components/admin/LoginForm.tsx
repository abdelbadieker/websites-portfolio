"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { loginAction, type LoginState } from "@/lib/actions/admin/auth";
import { Alert, Field, Spinner, buttonClass, inputClass } from "./ui";

export function LoginForm({ next, notice }: { next: string; notice: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error ? (
        <Alert tone="error">{state.error}</Alert>
      ) : notice ? (
        <Alert tone="info">{notice}</Alert>
      ) : null}
      <Field label="البريد الإلكتروني" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          inputMode="email"
          dir="ltr"
          defaultValue={state.email ?? ""}
          className={`${inputClass} text-left`}
          placeholder="name@example.com"
        />
      </Field>
      <Field label="كلمة المرور" htmlFor="password">
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            dir="ltr"
            className={`${inputClass} pe-10 text-left`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 end-0 grid w-10 place-items-center text-muted hover:text-ink"
            aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("dark", "md", "w-full")}>
        {pending ? <Spinner /> : <LogIn className="size-4" aria-hidden />}
        {pending ? "جارٍ التحقق…" : "تسجيل الدخول"}
      </button>
    </form>
  );
}
