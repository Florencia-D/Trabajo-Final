// src/components/HeaderGlass.jsx
import React from "react";
import {
  Search,
  ArrowRight,
  ChevronLeft,
} from "lucide-react";

/**
 * HeaderGlass
 * - Encabezado “glassmorphism” translúcido, sticky y con blur.
 * - Acepta buscador y botón de acción.
 *
 * Props:
 *  - title?: string
 *  - subtitle?: string
 *  - searchValue?: string
 *  - onSearchChange?: (v: string) => void
 *  - onQuickAction?: () => void         // botón derecho (ej: Nuevo ingreso)
 *  - quickActionText?: string           // texto del botón
 *  - onToggleSidebar?: () => void       // botón para contraer/expandir menú lateral
 *  - rightSlot?: ReactNode              // contenido adicional a la derecha (opcional)
 *  - className?: string                 // clases extra
 */
export default function HeaderGlass({
  title = "Gestión",
  subtitle = "Messina · Interno",
  searchValue = "",
  onSearchChange,
  onQuickAction,
  quickActionText = "Nuevo ingreso",
  onToggleSidebar,
  rightSlot,
  className = "",
}) {
  return (
    <header
      className={[
        "sticky top-0 z-40",
        "mx-auto w-[min(1200px,95vw)]",
        // Glass card
        "mt-3 rounded-3xl border",
        "bg-white/10 border-white/20",
        "shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)]",
        "backdrop-blur-xl supports-[backdrop-filter]:backdrop-saturate-150",
        "px-4 sm:px-6 py-3 sm:py-4",
        className,
      ].join(" ")}
      aria-label="Encabezado principal"
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Botón colapsar sidebar */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden sm:inline-grid place-items-center h-10 w-10 rounded-2xl
                     border border-white/20 bg-white/10 hover:bg-white/15
                     transition"
          title="Contraer/expandir menú"
        >
          <ChevronLeft className="h-5 w-5 text-white/90" />
        </button>

        {/* Marca */}
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-10 w-10 rounded-2xl"
            style={{
              background:
                "linear-gradient(135deg, #DF5438 0%, #005598 100%)",
            }}
            aria-hidden
          />
          <div className="leading-tight">
            <h1 className="text-lg sm:text-xl font-bold text-white/95">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-white/70">{subtitle}</p>
          </div>
        </div>

        {/* Buscador */}
        <div className="ml-auto flex-1 max-w-[420px] hidden md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
            <input
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              type="search"
              placeholder="Buscar módulo, cliente o equipo…"
              className="w-full rounded-2xl border border-white/20 bg-white/10 pl-10 pr-3 py-2
                         text-sm text-white placeholder:text-white/70
                         focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>
        </div>

        {/* Slot derecho opcional */}
        {rightSlot ? (
          <div className="hidden sm:block">{rightSlot}</div>
        ) : null}

        {/* Acción rápida */}
        <button
          type="button"
          onClick={onQuickAction}
          className="ml-2 inline-flex items-center gap-2 rounded-2xl border border-white/20
                     bg-white/10 px-3 sm:px-4 py-2 text-sm text-white
                     hover:bg-white/15 transition"
        >
          {quickActionText}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Línea inferior sutil */}
      <div className="mt-3 h-px w-full bg-white/10" />
      {/* Buscador en móvil */}
      <div className="md:hidden mt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/70" />
          <input
            value={searchValue}
            onChange={(e) => onSearchChange?.(e.target.value)}
            type="search"
            placeholder="Buscar…"
            className="w-full rounded-2xl border border-white/20 bg-white/10 pl-10 pr-3 py-2
                       text-sm text-white placeholder:text-white/70
                       focus:outline-none focus:ring-2 focus:ring-white/30"
          />
        </div>
      </div>
    </header>
  );
}
