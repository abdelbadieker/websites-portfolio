import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div>
        <p className="font-display text-7xl text-accent ltr">404</p>
        <h1 className="mt-4 font-display text-3xl">الصفحة غير موجودة</h1>
        <p className="mt-3 text-muted">ربما تم نقل الصفحة أو أن الرابط غير صحيح.</p>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 text-paper">العودة إلى الرئيسية</Link>
      </div>
    </main>
  );
}
