"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function GlobalBackButton() {
  const router = useRouter();
  const pathname = usePathname();

  // The main dashboard overview already has this small arrow in its breadcrumb.
  // Show the same compact arrow on every other page, including Activity.
  if (pathname === "/" || pathname === "/dashboard") return null;

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      title="Go back"
      className="fixed left-3 top-[76px] z-[100] flex h-7 w-7 items-center justify-center rounded-md border border-transparent bg-transparent text-gray-500 transition hover:border-black/10 hover:bg-black/5 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 md:left-[258px] md:top-[18px] dark:text-gray-300 dark:hover:border-white/15 dark:hover:bg-white/5 dark:hover:text-white"
    >
      <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
