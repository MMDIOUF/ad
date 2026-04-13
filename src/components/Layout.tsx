import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AppSidebarNew } from "@/components/AppSidebarNew";
import { Header } from "@/components/Header";
import { InstitutionalRibbon } from "@/components/institutional";

function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Fermer la sidebar à chaque changement de route (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Fermer la sidebar avec Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-[hsl(158_12%_97%)]">
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:ring-2 focus:ring-ring"
      >
        Aller au contenu principal
      </a>
      {/* Overlay mobile — clique pour fermer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Navigation principale"
        className={`
          fixed inset-y-0 left-0 z-50 w-64 flex-shrink-0
          transform transition-transform duration-300 ease-in-out
          md:relative md:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <AppSidebarNew onCloseMobile={() => setSidebarOpen(false)} />
      </aside>

      {/* Zone principale */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <InstitutionalRibbon />
        <Header onMenuClick={() => setSidebarOpen((prev) => !prev)} />
        <main
          id="contenu-principal"
          tabIndex={-1}
          className="flex-1 overflow-y-auto overflow-x-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <div className="p-4 md:p-6 xl:p-8 max-w-screen-2xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default Layout;
export { Layout };