// src/pages/MesaEntradaLanding.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  Home,
  Inbox,
  PackageCheck,
  ClipboardList,
  Info,
  Clock3,
  CheckCircle2,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import useSidebarCollapsed from "../../hooks/useSidebarCollapsed";

/* ------------ KPIs reactivos (escucha storage) ------------ */
const STORE = "mesa:items";

function useMesaKPIs() {
  const [rows, setRows] = useState([]);

  function read() {
    try {
      const raw = localStorage.getItem(STORE);
      const arr = raw ? JSON.parse(raw) : [];
      setRows(Array.isArray(arr) ? arr : []);
    } catch {
      setRows([]);
    }
  }

  useEffect(() => {
    read();
    const onStorage = (e) => {
      if (e.key === STORE) read();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return useMemo(() => {
    const total = rows.length;
    const listos = rows.filter(
      (r) => (r?.estado ?? "Recibido") === "Listo"
    ).length;
    const entregados = rows.filter((r) => r?.estado === "Entregado").length;
    const abiertos = Math.max(0, total - entregados);
    return { total, listos, entregados, abiertos };
  }, [rows]);
}

/* ------------ UI helpers ------------ */
function Badge({ children }) {
  return (
    <span
      className="inline-flex min-w-9 items-center justify-center rounded-full border
                 border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary
                 tabular-nums"
    >
      {children}
    </span>
  );
}

function Tile({ to, icon: Icon, title, subtitle, badges = [] }) {
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.01 }}
      whileTap={{ scale: 0.995 }}
      transition={{ type: "spring", stiffness: 280, damping: 18 }}
    >
      <Link
        to={to}
        className="card group flex flex-col items-center justify-center px-7 py-8 text-center
                   bg-white/95 border border-slate-200 rounded-3xl
                   ring-0 hover:ring-1 hover:ring-primary/25 focus:outline-none focus:ring-2 focus:ring-primary/40
                   hover:shadow-md transition-shadow"
        aria-label={title}
      >
        <div
          className="grid h-24 w-24 place-items-center rounded-2xl border border-slate-200
                     bg-slate-50 group-hover:border-primary/40 transition-colors"
        >
          <Icon className="h-12 w-12 text-primary" strokeWidth={2.2} />
        </div>
        <div className="mt-3 text-lg font-semibold text-primary">{title}</div>
        {subtitle && (
          <div className="mt-0.5 text-sm text-slate-600">{subtitle}</div>
        )}
        {badges.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {badges.map((b, i) => (
              <Badge key={i}>{b}</Badge>
            ))}
          </div>
        )}
      </Link>
    </motion.div>
  );
}

/* ------------ Página ------------ */
export default function MesaEntradaLanding() {
  const k = useMesaKPIs();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const toggleCollapsed = useCallback(
    () => setCollapsed((v) => !v),
    [setCollapsed]
  );

  const sidebarCounters = useMemo(
    () => ({
      mesa: k.abiertos,
      st: 0,
      stock: 0,
      seg: k.listos,
      fac: 0,
      aud: 0,
    }),
    [k.abiertos, k.listos]
  );

  // Atajos 1-2-3
  useEffect(() => {
    const onKey = (e) => {
      if (document.visibilityState !== "visible") return;
      if (e.key === "1") navigate("/home-dashboard/mesa-entrada/ingreso");
      if (e.key === "2") navigate("/home-dashboard/mesa-entrada/entrega");
      if (e.key === "3") navigate("/home-dashboard/mesa-entrada/registro");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  const KPI_ITEMS = [
    { key: "ing", label: "Ingresos", value: k.total, icon: Inbox },
    { key: "abiertos", label: "Abiertos", value: k.abiertos, icon: Clock3 },
    { key: "listos", label: "Listos", value: k.listos, icon: CheckCircle2 },
    {
      key: "entregados",
      label: "Entregados",
      value: k.entregados,
      icon: PackageCheck,
    },
  ];

  return (
    <div className="min-h-dvh bg-linear-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430]">
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        counters={sidebarCounters}
      />

      <main
        className={`pt-24 pb-6 transition-[margin] ${
          collapsed ? "ml-[84px]" : "ml-64"
        }`}
        role="main"
      >
        <div className="mx-auto max-w-7xl px-4 space-y-6">
          {/* HEADER + KPIs en un bloque */}
          <section className="space-y-4">
            {/* Header módulo (oscuro / glass) */}
            <div
              className="flex flex-col gap-3 rounded-3xl border border-white/10
                         bg-slate-950/60 px-6 py-4 text-slate-50 shadow-lg shadow-black/30
                         backdrop-blur-xl md:flex-row md:items-center md:justify-between"
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl
                             bg-primary/20 text-primary"
                >
                  <Inbox className="h-5 w-5" />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl md:text-2xl font-semibold tracking-tight">
                      Mesa de entrada y salida
                    </h1>
                    <span
                      className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5
                                 text-[11px] font-semibold uppercase tracking-[0.14em]"
                    >
                      Módulo
                    </span>
                  </div>
                  <p
                    className="mt-1 flex items-center gap-1.5 text-xs text-slate-300"
                    aria-label="Ruta: Gestión · Messina Interno"
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span>Gestión</span>
                    <span aria-hidden>·</span>
                    <span>Messina Interno</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 md:gap-4">
                <span className="hidden sm:inline-flex items-center rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-medium text-slate-100">
                  Total: {k.total} ingresos · {k.abiertos} abiertos
                </span>

                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25
                             bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-50
                             hover:bg-white/10 hover:border-white/40
                             focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Volver
                </Link>
              </div>
            </div>

            {/* KPIs compactos */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {KPI_ITEMS.map(({ key, label, value, icon: Icon }) => (
                <div
                  key={key}
                  className="card flex items-center justify-between gap-3
                             bg-white/95 px-4 py-3 text-[#201E1E] border border-slate-200 rounded-3xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#4E5A62]">
                      {label}
                    </p>
                  </div>
                  <p className="tabular-nums text-2xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* SECCIÓN OPCIONES */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-slate-50">
                <h2 className="text-xl md:text-2xl font-semibold tracking-tight">
                  Seleccioná una opción
                </h2>
                <p className="mt-0.5 text-xs md:text-sm text-slate-300">
                  Ingresá nuevos equipos, gestioná entregas o consultá el
                  registro completo.
                </p>
              </div>

              {/* Atajos como pill compacto */}
              <div className="flex items-center gap-2 rounded-full bg-slate-950/50 px-3 py-1.5 text-[11px] text-slate-200 border border-white/10">
                <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.14em]">
                  <Info className="h-3.5 w-3.5" />
                  Atajos
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { key: "1", label: "Ingreso" },
                    { key: "2", label: "Entrega" },
                    { key: "3", label: "Registro" },
                  ].map((s) => (
                    <div
                      key={s.key}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5"
                    >
                      <kbd className="min-w-6 text-center rounded-md bg-white/80 px-1 py-[1px] text-[10px] text-slate-900">
                        {s.key}
                      </kbd>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <Tile
                to="/home-dashboard/mesa-entrada/ingreso"
                icon={Inbox}
                title="Ingreso de equipos"
                subtitle="Registrar ingreso y datos del cliente."
                badges={[
                  `${k.total} ingresos`,
                  `${k.abiertos} abiertos`,
                ]}
              />
              <Tile
                to="/home-dashboard/mesa-entrada/entrega"
                icon={PackageCheck}
                title="Entrega de equipos"
                subtitle="Listos para retiro y confirmación."
                badges={[
                  `${k.listos} listos`,
                  `${k.entregados} entregados`,
                ]}
              />
              <Tile
                to="/home-dashboard/mesa-entrada/registro"
                icon={ClipboardList}
                title="Registro completo"
                subtitle="Historial, filtros y exportación CSV."
                badges={["Búsqueda", "Exportar CSV"]}
              />
            </div>
          </section>

          {/* Ayuda / Atajos extra para mobile */}
          <section className="sm:hidden">
            <div className="card mt-2 flex flex-wrap items-center gap-3 px-4 py-3 text-sm text-primary bg-white/90 rounded-3xl border border-slate-200">
              <Info className="h-4 w-4" />
              <span className="opacity-80">Atajos:</span>
              <kbd className="rounded-md border bg-white/70 px-2 py-0.5 text-xs">
                1
              </kbd>
              <span className="opacity-80">Ingreso</span>
              <kbd className="rounded-md border bg-white/70 px-2 py-0.5 text-xs">
                2
              </kbd>
              <span className="opacity-80">Entrega</span>
              <kbd className="rounded-md border bg-white/70 px-2 py-0.5 text-xs">
                3
              </kbd>
              <span className="opacity-80">Registro</span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
