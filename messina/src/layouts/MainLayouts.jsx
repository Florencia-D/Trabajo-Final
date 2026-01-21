// src/layouts/MainLayout.jsx
import Sidebar from "../components/Sidebar";
import HeaderGlass from "../components/HeaderGlass"; // si lo usás
import useSidebarPersistent from "../hooks/useSidebarPersistent";
import { SIDEBAR_WIDTH } from "../constants/ui";
import { Outlet } from "react-router-dom";

export default function MainLayout() {
  const { collapsed, toggle } = useSidebarPersistent(true); // ✅ arranca colapsada

  return (
    <div className="min-h-dvh bg-gradient-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430] text-white">
      {/* Header puede recibir collapsed si lo necesita */}
      <HeaderGlass collapsed={collapsed} onToggle={toggle} />
      <Sidebar collapsed={collapsed} onToggle={toggle} />

      <main
        className={`pt-24 pb-6 transition-[margin] ${
          collapsed ? "ml-[84px]" : "ml-64"
        }`}
        style={{ minHeight: "calc(100dvh - 96px)" }}
      >
        <div className="mx-auto max-w-[min(1280px,92vw)] px-4 sm:px-6 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
