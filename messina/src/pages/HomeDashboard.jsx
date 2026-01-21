
import { Inbox, Wrench, Boxes, LineChart, Receipt, ShieldCheck } from "lucide-react";
import { useMemo, useCallback } from "react";
import { Outlet } from "react-router-dom"; // ✅ Importar Outlet
import HeaderGlass from "../components/HeaderGlass";
import Sidebar from "../components/Sidebar";
import ModuleTile from "../components/ModuleTile";
import FooterBar from "../components/FooterBar";
import useHomeKPIs from "../hooks/useHomeKPIs";
import useSidebarCollapsed from "../hooks/useSidebarCollapsed";

export default function HomeDashboard() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const toggleCollapsed = useCallback(() => setCollapsed((v) => !v), [setCollapsed]);

  const { mesa, st, stock, fac, aud, money } = useHomeKPIs();

  const modules = useMemo(() => [
    {
      key: "mesa",
      title: "Mesa de Entrada y Salida",
      icon: Inbox,
      to: "/home-dashboard/mesa-entrada",
      kpis: [
        { label: "Hoy", value: mesa.hoy },
        { label: "Pendientes", value: mesa.pendientes },
      ],
    },
    {
      key: "st",
      title: "Servicio Técnico",
      icon: Wrench,
      to: "/home-dashboard/servicio-tecnico",
      kpis: [
        { label: "Diagnóstico", value: st.diag },
        { label: "Reparación", value: st.reparacion },
      ],
    },
    {
      key: "stock",
      title: "Stock",
      icon: Boxes,
      to: "/home-dashboard/stock",
      kpis: [
        { label: "SKU", value: stock.sku },
        { label: "Alertas", value: stock.alertas },
      ],
    },
    {
      key: "seg",
      title: "Seguimiento",
      icon: LineChart,
      to: "/home-dashboard/seguimiento",
      kpis: [
        { label: "Listos", value: st.listos },
        { label: "Pendientes", value: mesa.pendientes },
      ],
    },
    {
      key: "fac",
      title: "Facturación",
      icon: Receipt,
      to: "/home-dashboard/facturacion",
      kpis: [
        { label: "Hoy", value: money(fac.hoyTotal) },
        { label: "Comp.", value: fac.cntHoy },
      ],
    },
    {
      key: "aud",
      title: "Auditoría",
      icon: ShieldCheck,
      to: "/home-dashboard/auditoria",
      kpis: [
        { label: "Hoy", value: aud.hoy },
        { label: "Deneg.", value: aud.denegados },
      ],
    },
  ], [
    mesa.hoy, mesa.pendientes,
    st.diag, st.reparacion, st.listos,
    stock.sku, stock.alertas,
    fac.hoyTotal, fac.cntHoy,
    aud.hoy, aud.denegados,
    money,
  ]);

  const sidebarCounters = useMemo(() => ({
    mesa: mesa.pendientes,
    st: st.reparacion + st.diag,
    stock: stock.alertas,
    seg: st.listos,
    fac: fac.cntHoy,
    aud: aud.denegados,
  }), [
    mesa.pendientes, st.reparacion, st.diag,
    stock.alertas, st.listos, fac.cntHoy, aud.denegados,
  ]);

  return (
    <div className="min-h-dvh bg-linear-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430] text-white">
      <HeaderGlass
        title="Gestión"
        subtitle="Messina · Interno"
        collapsed={collapsed}
        onToggle={toggleCollapsed}
      />

      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        counters={sidebarCounters}
      />

      <main
        className={`pt-24 pb-6 transition-[margin] ${collapsed ? "ml-[84px]" : "ml-64"}`}
      >
        <div className="max-w-6xl mx-auto px-4 space-y-8">
          {/* Encabezado interno */}
          <section className="card bg-white/95 border border-slate-200 rounded-3xl px-5 py-4 text-[#201E1E]">
            <h1 className="text-xl md:text-2xl font-bold text-primary">
              Panel principal
            </h1>
            <p className="mt-1 text-sm text-[#4E5A62]">
              Accedé a los módulos internos de Messina: mesa de entrada, servicio técnico,
              stock, seguimiento, facturación y auditoría.
            </p>
          </section>

          {/* Módulos principales */}
          <section>
            <h2 className="mb-3 text-lg font-semibold text-white/80">
              Módulos principales
            </h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {modules.map((m) => (
                <ModuleTile
                  key={m.key}
                  title={m.title}
                  icon={m.icon}
                  to={m.to}
                  kpis={m.kpis}
                />
              ))}
            </div>
          </section>

          {/* ✅ Aquí se renderizan las páginas hijas */}
          {/* <Outlet /> */}
        </div>

        <FooterBar />
      </main>
    </div>
  );
}
