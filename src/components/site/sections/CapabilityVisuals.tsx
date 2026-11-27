"use client";

// Illustrative UI sketches for the capabilities explorer. They are generic
// demonstrations (not client work): each block is tagged with a feature id
// and lights up when that feature is selected.
import { BarChart3, CalendarDays, Clock, Globe2, MapPin, Search, ShoppingBag, Star, Truck, Users } from "lucide-react";
import type { CapabilityGroupId } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "../icons";

function Spot({ id, active, className, children }: { id: string; active: string; className?: string; children: React.ReactNode }) {
  const on = id === active;
  return (
    <div
      data-feature={id}
      className={cn(
        "relative rounded-xl border bg-white transition-all duration-500 ease-out-expo",
        on ? "z-10 scale-[1.03] border-accent shadow-[0_18px_40px_-18px_var(--accent)] ring-4 ring-accent/15" : "border-line",
        className,
      )}
    >
      {children}
    </div>
  );
}

const Line = ({ w = "w-full", className }: { w?: string; className?: string }) => (
  <span className={cn("block h-2 rounded-full bg-paper-3", w, className)} />
);

function BusinessVisual({ a }: { a: string }) {
  return (
    <div className="grid grid-cols-6 gap-2.5">
      <Spot id="home-page" active={a} className="col-span-6 p-4">
        <div className="flex items-center justify-between">
          <span className="h-3 w-16 rounded-full bg-ink" />
          <span className="flex gap-1.5">
            <Line w="w-8" />
            <Line w="w-8" />
            <Line w="w-8" />
          </span>
        </div>
        <div className="mt-4 grid grid-cols-[1.3fr_1fr] gap-3">
          <div className="space-y-2">
            <Line w="w-11/12" className="h-3 bg-ink/80" />
            <Line w="w-8/12" className="h-3 bg-ink/80" />
            <Line w="w-10/12" />
            <span className="mt-2 inline-block h-6 w-20 rounded-full bg-accent" />
          </div>
          <div className="rounded-lg bg-paper-2" />
        </div>
      </Spot>
      <Spot id="services-page" active={a} className="col-span-3 space-y-2 p-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="size-5 rounded-md bg-paper-2" />
            <Line w="w-9/12" />
          </div>
        ))}
      </Spot>
      <Spot id="about-page" active={a} className="col-span-3 space-y-2 p-3">
        <Line w="w-5/12" className="bg-ink/70" />
        <Line />
        <Line w="w-10/12" />
        <Line w="w-7/12" />
      </Spot>
      <Spot id="testimonials" active={a} className="col-span-2 p-3">
        <div className="flex gap-0.5 text-accent">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} className="size-3 fill-current" />
          ))}
        </div>
        <Line className="mt-2" />
        <Line w="w-8/12" className="mt-1.5" />
      </Spot>
      <Spot id="faq" active={a} className="col-span-2 space-y-1.5 p-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center justify-between rounded-md bg-paper-2 px-2 py-1.5">
            <Line w="w-8/12" className="bg-paper-3" />
            <span className="text-[10px] text-muted">+</span>
          </div>
        ))}
      </Spot>
      <Spot id="google-maps" active={a} className="col-span-2 grid place-items-center overflow-hidden bg-[repeating-linear-gradient(45deg,var(--paper-2)_0_8px,white_8px_16px)] p-3">
        <MapPin className="size-7 fill-accent text-accent" />
      </Spot>
      <Spot id="contact-forms" active={a} className="col-span-4 space-y-2 p-3">
        <div className="grid grid-cols-2 gap-2">
          <span className="h-6 rounded-md border border-line bg-paper" />
          <span className="h-6 rounded-md border border-line bg-paper" />
        </div>
        <span className="block h-10 rounded-md border border-line bg-paper" />
        <span className="block h-6 w-24 rounded-full bg-ink" />
      </Spot>
      <Spot id="whatsapp-contact" active={a} className="col-span-2 grid place-items-center p-3">
        <span className="grid size-12 place-items-center rounded-full bg-[#25D366] text-white">
          <WhatsAppIcon className="size-6" />
        </span>
      </Spot>
    </div>
  );
}

function EcommerceVisual({ a }: { a: string }) {
  return (
    <div className="grid grid-cols-6 gap-2.5">
      <Spot id="product-catalogue" active={a} className="col-span-4 p-3">
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-1.5">
              <span className={cn("block aspect-square rounded-lg", i % 2 ? "bg-paper-3" : "bg-paper-2")} />
              <Line w="w-10/12" />
              <Line w="w-5/12" className="bg-ink/60" />
            </div>
          ))}
        </div>
      </Spot>
      <div className="col-span-2 grid gap-2.5">
        <Spot id="shopping-cart" active={a} className="flex items-center justify-between p-3">
          <ShoppingBag className="size-5" />
          <span className="grid size-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-ink ltr">3</span>
        </Spot>
        <Spot id="product-pages" active={a} className="space-y-1.5 p-3">
          <span className="block aspect-[4/3] rounded-lg bg-paper-2" />
          <Line w="w-9/12" className="bg-ink/70" />
          <div className="flex gap-1">
            {["S", "M", "L"].map((s) => (
              <span key={s} className="grid size-5 place-items-center rounded border border-line text-[9px] ltr">
                {s}
              </span>
            ))}
          </div>
        </Spot>
      </div>
      <Spot id="checkout" active={a} className="col-span-3 space-y-2 p-3">
        <Line w="w-6/12" className="bg-ink/70" />
        <span className="block h-6 rounded-md border border-line bg-paper" />
        <span className="block h-6 rounded-md border border-line bg-paper" />
        <span className="block h-7 rounded-full bg-ink" />
      </Spot>
      <Spot id="cash-on-delivery" active={a} className="col-span-3 flex flex-col justify-center gap-2 p-3">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Truck className="size-4 text-accent" /> الدفع عند الاستلام
        </div>
        <Line w="w-10/12" />
        <Line w="w-7/12" />
      </Spot>
      <Spot id="order-management" active={a} className="col-span-3 space-y-1.5 p-3">
        {["bg-accent", "bg-[#28c840]", "bg-[#febc2e]"].map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className={cn("size-2 rounded-full", c)} />
            <Line w="w-8/12" />
          </div>
        ))}
      </Spot>
      <Spot id="inventory-management" active={a} className="col-span-3 flex items-end gap-1.5 p-3">
        {[60, 35, 80, 20, 55].map((h, i) => (
          <span key={i} className={cn("flex-1 rounded-t", h < 30 ? "bg-accent" : "bg-paper-3")} style={{ height: `${h * 0.6}px` }} />
        ))}
      </Spot>
    </div>
  );
}

function RestaurantVisual({ a }: { a: string }) {
  return (
    <div className="grid grid-cols-6 gap-2.5">
      <Spot id="digital-menu" active={a} className="col-span-4 row-span-2 space-y-3 p-4">
        <Line w="w-4/12" className="h-3 bg-ink/80" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="size-10 shrink-0 rounded-lg bg-paper-2" />
            <div className="flex-1 space-y-1.5">
              <Line w="w-7/12" className="bg-ink/60" />
              <Line w="w-10/12" />
            </div>
            <span className="h-2 w-8 rounded-full bg-accent/60" />
          </div>
        ))}
      </Spot>
      <Spot id="online-ordering" active={a} className="col-span-2 flex flex-col justify-between gap-3 p-3">
        <ShoppingBag className="size-5" />
        <span className="block h-7 rounded-full bg-accent" />
      </Spot>
      <Spot id="table-reservations" active={a} className="col-span-2 p-3">
        <CalendarDays className="size-4" />
        <div className="mt-2 grid grid-cols-3 gap-1">
          {["19:00", "20:00", "21:00"].map((t, i) => (
            <span key={t} className={cn("rounded px-1 py-0.5 text-center text-[9px] ltr", i === 1 ? "bg-ink text-paper" : "bg-paper-2")}>
              {t}
            </span>
          ))}
        </div>
      </Spot>
      <Spot id="delivery-info" active={a} className="col-span-3 flex items-center gap-3 p-3">
        <Truck className="size-5 text-accent" />
        <div className="flex-1 space-y-1.5">
          <Line w="w-8/12" />
          <Line w="w-5/12" />
        </div>
      </Spot>
      <Spot id="location-hours" active={a} className="col-span-3 flex items-center gap-3 p-3">
        <Clock className="size-5" />
        <div className="flex-1 space-y-1.5">
          <Line w="w-9/12" />
          <Line w="w-6/12" />
        </div>
        <MapPin className="size-4 text-accent" />
      </Spot>
    </div>
  );
}

function ServicesVisual({ a }: { a: string }) {
  return (
    <div className="grid grid-cols-6 gap-2.5">
      <Spot id="service-pages" active={a} className="col-span-6 grid grid-cols-3 gap-2 p-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5 rounded-lg bg-paper-2 p-2.5">
            <span className="block size-5 rounded-md bg-white" />
            <Line w="w-9/12" className="bg-ink/50" />
            <Line w="w-11/12" className="bg-white" />
          </div>
        ))}
      </Spot>
      <Spot id="appointment-booking" active={a} className="col-span-4 p-3">
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className={cn("grid aspect-square place-items-center rounded text-[9px] ltr", i === 9 ? "bg-accent text-accent-ink" : "bg-paper-2")}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <div className="mt-2 flex gap-1">
          {["09:30", "11:00", "14:30"].map((t) => (
            <span key={t} className="rounded-full border border-line px-2 py-0.5 text-[9px] ltr">
              {t}
            </span>
          ))}
        </div>
      </Spot>
      <Spot id="pricing" active={a} className="col-span-2 space-y-2 p-3">
        <Line w="w-6/12" className="bg-ink/70" />
        <span className="block h-4 w-10/12 rounded bg-accent-soft" />
        <Line />
        <Line w="w-8/12" />
      </Spot>
      <Spot id="inquiry-forms" active={a} className="col-span-3 space-y-2 p-3">
        <span className="block h-6 rounded-md border border-line bg-paper" />
        <span className="block h-9 rounded-md border border-line bg-paper" />
        <span className="block h-6 w-20 rounded-full bg-ink" />
      </Spot>
      <Spot id="customer-reviews" active={a} className="col-span-3 space-y-2 p-3">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="size-6 shrink-0 rounded-full bg-paper-3" />
            <div className="flex-1 space-y-1">
              <div className="flex gap-0.5 text-accent">
                {[0, 1, 2, 3, 4].map((s) => (
                  <Star key={s} className="size-2.5 fill-current" />
                ))}
              </div>
              <Line w="w-10/12" />
            </div>
          </div>
        ))}
      </Spot>
    </div>
  );
}

function AdvancedVisual({ a }: { a: string }) {
  return (
    <div className="grid grid-cols-6 gap-2.5">
      <Spot id="admin-dashboard" active={a} className="col-span-6 grid grid-cols-[3.5rem_1fr] gap-3 p-3">
        <div className="space-y-2 rounded-lg bg-ink p-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("block h-2 rounded-full", i === 0 ? "bg-accent" : "bg-white/20")} />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1.5 rounded-lg bg-paper-2 p-2">
              <Line w="w-6/12" className="bg-white" />
              <span className="block h-3 w-8/12 rounded bg-ink/70" />
            </div>
          ))}
        </div>
      </Spot>
      <Spot id="analytics" active={a} className="col-span-3 p-3">
        <BarChart3 className="size-4 text-muted" />
        <div className="mt-2 flex h-14 items-end gap-1">
          {[30, 45, 38, 60, 52, 75, 68].map((h, i) => (
            <span key={i} className={cn("flex-1 rounded-t", i === 5 ? "bg-accent" : "bg-paper-3")} style={{ height: `${h}%` }} />
          ))}
        </div>
      </Spot>
      <Spot id="customer-management" active={a} className="col-span-3 space-y-2 p-3">
        <Users className="size-4 text-muted" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="size-4 rounded-full bg-paper-3" />
            <Line w="w-7/12" />
            <span className="ms-auto h-2 w-6 rounded-full bg-accent/40" />
          </div>
        ))}
      </Spot>
      <Spot id="search-filtering" active={a} className="col-span-2 space-y-2 p-3">
        <div className="flex items-center gap-1.5 rounded-md border border-line bg-paper px-2 py-1">
          <Search className="size-3 text-muted" />
          <Line w="w-8/12" />
        </div>
        <div className="flex flex-wrap gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn("h-3.5 w-9 rounded-full", i === 0 ? "bg-ink" : "bg-paper-2")} />
          ))}
        </div>
      </Spot>
      <Spot id="multilingual" active={a} className="col-span-2 flex flex-col items-center justify-center gap-1.5 p-3">
        <Globe2 className="size-5" />
        <div className="flex gap-1 text-[10px]">
          <span className="rounded bg-ink px-1.5 text-paper">ع</span>
          <span className="rounded bg-paper-2 px-1.5 ltr">FR</span>
          <span className="rounded bg-paper-2 px-1.5 ltr">EN</span>
        </div>
      </Spot>
      <Spot id="custom-integrations" active={a} className="col-span-2 grid place-items-center p-3">
        <div className="flex items-center gap-1">
          <span className="size-5 rounded-md bg-ink" />
          <span className="h-px w-4 border-t border-dashed border-ink" />
          <span className="size-5 rounded-full bg-accent" />
          <span className="h-px w-4 border-t border-dashed border-ink" />
          <span className="size-5 rounded-md bg-paper-3" />
        </div>
      </Spot>
    </div>
  );
}

export function CapabilityVisual({ group, active }: { group: CapabilityGroupId; active: string }) {
  switch (group) {
    case "business":
      return <BusinessVisual a={active} />;
    case "ecommerce":
      return <EcommerceVisual a={active} />;
    case "restaurant":
      return <RestaurantVisual a={active} />;
    case "services":
      return <ServicesVisual a={active} />;
    default:
      return <AdvancedVisual a={active} />;
  }
}
