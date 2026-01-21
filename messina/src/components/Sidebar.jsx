// src/components/Sidebar.jsx
import React, { useEffect } from "react";
import {
  LayoutGrid, Inbox, Wrench, Boxes, LineChart, Receipt, ShieldCheck,
  ChevronLeft, ChevronRight, Settings, LogOut
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";



//[-------------AGREGADO----------------]
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useContext } from "react";

//-------------------------------


import { UI_KEYS } from "../constants/ui";


export default function Sidebar({ collapsed, onToggle, counters = {} }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

const { logout } = useContext(AuthContext);

  //--------------------AGREGADO FLOR
    const handleLogout = () => {
    logout();       // limpia sesión
    navigate("/");  // redirige a Home
  };
  //---------------------------------


  // Acceso rápido: Ctrl+B para mostrar/ocultar (solo UI)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        onToggle?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggle]);

  const items = [
    { key: "home", label: "Inicio", icon: LayoutGrid, to: "/home-dashboard" },
    { key: "mesa", label: "Mesa de Entrada", icon: Inbox, to: "/home-dashboard/mesa-entrada" },
    { key: "st", label: "Servicio Tecnico", icon: Wrench, to: "/home-dashboard/servicio-tecnico" },
    { key: "stock", label: "Stock", icon: Boxes, to: "/home-dashboard/stock" },
    { key: "seg", label: "Seguimiento", icon: LineChart, to: "/home-dashboard/seguimiento" },
    { key: "fac", label: "Facturación", icon: Receipt, to: "/home-dashboard/facturacion" },
    { key: "aud", label: "Auditoría", icon: ShieldCheck, to: "/home-dashboard/auditoria" },
  ];

  return (
    <aside
      className={[
        "fixed left-0 top-0 z-40 h-dvh",
        collapsed ? "w-[92px]" : "w-64",
        "transition-[width] duration-300",
        "bg-[#0A1220]/75 backdrop-blur-xl border-r border-white/10",
        "shadow-[inset_-1px_0_0_0_rgba(255,255,255,0.08)]",
        "select-none"
      ].join(" ")}
      aria-label="Navegación principal"
    >
      {/* Brand + Toggle */}
      <div className="flex items-center gap-3 px-3 pt-4">
        <div
          className={[
            "h-10 w-10 rounded-2xl shrink-0",
            "bg-[conic-gradient(at_30%_30%,#FF6A3A_0deg,#FF6A3A_130deg,#4F9DFB_180deg,#4F9DFB_360deg)]",
            "ring-1 ring-white/20"
          ].join(" ")}
          aria-hidden
        />
        {!collapsed && (
          <div className="truncate">
            <p className="text-white/95 font-semibold leading-5">Gestión</p>
            <p className="text-xs text-white/60">Messina · Interno</p>
          </div>
        )}
        <button
          onClick={onToggle}
          className="ml-auto grid h-10 w-10 place-items-center rounded-2xl
                     bg-white/85 text-[#0A7CCE] ring-1 ring-black/5
                     hover:bg-white transition"
          title={collapsed ? "Expandir (Ctrl+B)" : "Contraer (Ctrl+B)"}
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </button>
      </div>

      {/* Línea decorativa */}
      <div className="mx-3 mt-4 h-px bg-gradient-to-r from-white/10 via-white/20 to-white/10" />

      {/* Navegación */}
      <nav className="mt-4 px-2 space-y-2">
        {items.map(({ key, label, icon: Icon, to }) => {
          const active = pathname === to || (to !== "/" && pathname.startsWith(to));
          const count = counters[key];

          return (
            <Link
              key={key}
              to={to}
              className={[
                "group relative flex items-center gap-4 rounded-2xl px-3 py-2 focus:outline-none",
                active
                  ? "bg-white/15 ring-1 ring-white/20"
                  : "hover:bg-white/10",
                "transition"
              ].join(" ")}
              title={collapsed ? label : undefined}
              aria-current={active ? "page" : undefined}
            >
              {/* Indicador activo a la izquierda */}
              <span
                className={[
                  "absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 rounded-r",
                  active ? "bg-[#4F9DFB]" : "bg-transparent",
                ].join(" ")}
                aria-hidden
              />
              {/* Icono */}
              <div
                className={[
                  "grid h-12 w-12 shrink-0 place-items-center rounded-xl",
                  "bg-white/90 text-[#0A7CCE] ring-1 ring-black/5",
                  "group-hover:scale-[1.03] transition"
                ].join(" ")}
              >
                <Icon className="h-7 w-7" strokeWidth={2.2} />
              </div>

              {/* Etiqueta + badge */}
              {!collapsed && (
                <div className="flex-1 min-w-0 flex items-center">
                  <span className="truncate text-white/90 font-medium">{label}</span>
                  {Number.isFinite(count) && count > 0 && (
                    <span className="ml-auto inline-flex items-center justify-center
                                      rounded-full bg-[#4F9DFB]/20 text-[#BFD9FF]
                                      border border-[#4F9DFB]/30 text-xs px-2 py-0.5">
                      {count}
                    </span>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer acciones rápidas */}
      <div className="absolute bottom-4 left-0 right-0 px-2">
        {!collapsed && (
          <div className="px-3 pb-2 text-xs text-white/50">Preferencias</div>
        )}
        <div className="flex flex-col gap-2 px-2">
          <button
            className="group flex items-center gap-4 rounded-2xl px-3 py-2 hover:bg-white/10 transition"
            title={collapsed ? "Ajustes" : undefined}
          >
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/90 text-[#0A7CCE] ring-1 ring-black/5">
              <Settings className="h-7 w-7" />
            </div>
            {!collapsed && <span className="text-white/90 font-medium">Ajustes</span>}
          </button>
          <button  onClick={handleLogout}
            className="group flex items-center gap-4 rounded-2xl px-3 py-2 hover:bg-white/10 transition"
            title={collapsed ? "Salir" : undefined}
          >
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/90 text-[#0A7CCE] ring-1 ring-black/5">
              <LogOut className="h-7 w-7" />
            </div>
            {!collapsed && <span className="text-white/90 font-medium">Cerrar sesión</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
