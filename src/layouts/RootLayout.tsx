import { Outlet } from "react-router";
import { IS_DEMO } from "@/lib/api";
import { Header } from "../components/Header";

export function RootLayout() {
  return (
    <div className="min-h-svh bg-foreground">
      <Header />
      {IS_DEMO && (
        <p className="bg-[var(--color-wfc-amber-bg)] text-foreground text-sm text-center px-4 py-2">
          Demo: the cafes and reviews are fictional, the scoring is real.
        </p>
      )}
      <Outlet />
      <footer className="border-t border-background/10 py-4 text-center text-sm text-background/60">
        Curated<span className="text-[var(--color-wfc-amber)]">.</span> · Jakarta &amp; Yogyakarta · Built with ☕️
      </footer>
    </div>
  );
}
