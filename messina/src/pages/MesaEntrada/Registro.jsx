// src/pages/mesa-entrada/Registro.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  Search,
  FileDown,
  ClipboardCheck,
  Filter,
  RotateCcw,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import { SIDEBAR_WIDTH } from "../../constants/ui";
import useSidebarCollapsed from "../../hooks/useSidebarCollapsed";

const API_BASE = "http://localhost:3000/api/servicio";
const SUCURSALES = ["Sucursal Tucuman", "Sucursal Termas"];
const ESTADOS = [
  "Recibido",
  "En diagnóstico",
  "En reparación",
  "Listo",
  "Entregado",
];

function exportCSV(rows, filename = "mesa-registro.csv") {
  const headers = [
    "id",
    "fecha",
    "sucursal",
    "cliente",
    "tipoEquipo",
    "marca",
    "modelo",
    "numeroSerie",
    "estado",
  ];
  const body = rows.map((r) =>
    headers.map((h) => String(r[h] ?? "").replaceAll(";", ",")).join(";")
  );
  const csv = [headers.join(";"), ...body].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseDate(s) {
  if (!s) return null;
  const t = s.includes(" ") ? s.replace(" ", "T") : s;
  const d = new Date(t);
  return Number.isNaN(+d) ? null : d;
}

function formatFromDate(date) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(+d)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Adaptar respuesta del backend al formato usado en la UI */
function adaptOrden(o) {
  return {
    dbId: o.id_orden,
    id: o.codigo || `ORD-${o.id_orden}`,
    fecha: formatFromDate(o.fechaIngreso),
    sucursal: o.sucursal?.Nombre || "—",
    cliente: o.clienteNombre || "",
    tipoEquipo: o.equipoTipo || "",
    marca: o.marca || "",
    modelo: o.modelo || "",
    numeroSerie: o.n_serie || "",
    estado: o.estado || "Recibido",
  };
}

export default function MesaEntradaRegistro() {
  // Sidebar global (mismo hook que Home / Ingreso / Landing)
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const toggleCollapsed = useCallback(
    () => setCollapsed((v) => !v),
    [setCollapsed]
  );

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState("");
  const [suc, setSuc] = useState("Todas");
  const [estado, setEstado] = useState("Todos");
  const [soloAbiertos, setSoloAbiertos] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("fecha_desc"); // fecha_desc | fecha_asc | cliente | estado

  // paginación
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // cargar desde backend
  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/ordenes`);
        const data = await res.json();
        if (!ignore) {
          setItems(Array.isArray(data) ? data.map(adaptOrden) : []);
        }
      } catch (err) {
        console.error("Error cargando registro de órdenes:", err);
        if (!ignore) setItems([]);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  // Filtros + orden
  const rowsAll = useMemo(() => {
    const s = q.trim().toLowerCase();
    const dFrom = from ? new Date(from) : null; // YYYY-MM-DD
    const dTo = to ? new Date(to) : null;
    return (items || [])
      .filter((r) =>
        !s
          ? true
          : [r.id, r.cliente, r.tipoEquipo, r.marca, r.modelo, r.numeroSerie]
              .join(" ")
              .toLowerCase()
              .includes(s)
      )
      .filter((r) => (suc === "Todas" ? true : r.sucursal === suc))
      .filter((r) =>
        estado === "Todos" ? true : (r.estado ?? "Recibido") === estado
      )
      .filter((r) =>
        !soloAbiertos ? true : (r.estado ?? "Recibido") !== "Entregado"
      )
      .filter((r) => {
        const d = parseDate(r.fecha);
        if (dFrom && (!d || d < dFrom)) return false;
        if (dTo) {
          // incluir todo el día "to"
          const end = new Date(
            dTo.getFullYear(),
            dTo.getMonth(),
            dTo.getDate(),
            23,
            59,
            59,
            999
          );
          if (!d || d > end) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "fecha_asc")
          return (a.fecha || "").localeCompare(b.fecha || "");
        if (sort === "cliente")
          return (a.cliente || "").localeCompare(b.cliente || "");
        if (sort === "estado")
          return (
            ESTADOS.indexOf(a.estado ?? "Recibido") -
              ESTADOS.indexOf(b.estado ?? "Recibido") ||
            (b.fecha || "").localeCompare(a.fecha || "")
          );
        // default: fecha_desc
        return (b.fecha || "").localeCompare(a.fecha || "");
      });
  }, [items, q, suc, estado, soloAbiertos, from, to, sort]);

  const total = rowsAll.length;
  const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return rowsAll.slice(start, start + PAGE_SIZE);
  }, [rowsAll, page]);

  // KPIs
  const kpis = useMemo(() => {
    const abiertos = items.filter(
      (i) => (i.estado ?? "Recibido") !== "Entregado"
    ).length;
    const listos = items.filter((i) => i.estado === "Listo").length;
    const entregados = items.filter((i) => i.estado === "Entregado").length;
    return [
      { label: "Ingresos", value: items.length },
      { label: "Abiertos", value: abiertos },
      { label: "Listos", value: listos },
      { label: "Entregados", value: entregados },
    ];
  }, [items]);

  // reset filtros
  function resetFilters() {
    setQ("");
    setSuc("Todas");
    setEstado("Todos");
    setSoloAbiertos(false);
    setFrom("");
    setTo("");
    setSort("fecha_desc");
    setPage(1);
  }

  // mover de página cuando cambian filtros
  useEffect(
    () => setPage(1),
    [q, suc, estado, soloAbiertos, from, to, sort]
  );

  return (
    <div className="min-h-dvh bg-linear-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430]">
      <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} />

      <main
        className="transition-[margin] duration-300 pt-24 pb-6"
        style={{
          marginLeft: collapsed
            ? SIDEBAR_WIDTH.COLLAPSED
            : SIDEBAR_WIDTH.EXPANDED,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Header */}
          <div className="card px-5 py-4 flex items-center justify-between bg-white/95 border border-slate-200 rounded-3xl shadow-sm">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-slate-50">
                <ClipboardCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-primary">
                  Registro de ingresos y entregas
                </h1>
                <p className="text-xs text-slate-500">
                  Buscá, filtrá y exportá todos los movimientos de mesa de
                  entrada.
                </p>
              </div>
            </div>
            <a
              href="#/mesa-entrada"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm text-slate-700 hover:bg-neutral-50"
            >
              <ChevronLeft className="h-4 w-4" /> Volver
            </a>
          </div>

          {/* KPIs */}
          <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map(({ label, value }) => (
              <motion.div
                key={label}
                whileHover={{ y: -3 }}
                className="card p-4 flex items-center gap-3 bg-white/95 border border-slate-200"
              >
                <div className="p-3 rounded-2xl bg-primary/10">
                  <ClipboardCheck className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-primary/80">
                    {label}
                  </p>
                  <p className="text-xl font-semibold text-[#201E1E]">
                    {value}
                  </p>
                </div>
              </motion.div>
            ))}
          </section>

          {/* Filtros */}
          <section className="card mt-6 p-4 flex flex-wrap items-center gap-3 bg-white/95 border border-slate-200 rounded-3xl">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-70" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por cliente, equipo o serie…"
                className="input pl-10 w-72"
              />
            </div>

            <select
              value={suc}
              onChange={(e) => setSuc(e.target.value)}
              className="input h-10 w-56"
            >
              <option value="Todas">Todas las sucursales</option>
              {SUCURSALES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="input h-10 w-56"
            >
              <option value="Todos">Todos los estados</option>
              {ESTADOS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={soloAbiertos}
                onChange={(e) => setSoloAbiertos(e.target.checked)}
              />
              <span>Solo abiertos</span>
            </label>

            <div className="flex items-center gap-2 text-sm">
              <Filter className="h-4 w-4 opacity-70" />
              <span className="opacity-70">Desde</span>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="input h-10 w-40"
              />
              <span className="opacity-70">Hasta</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="input h-10 w-40"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input h-10 w-56"
            >
              <option value="fecha_desc">Orden: Fecha ↓</option>
              <option value="fecha_asc">Orden: Fecha ↑</option>
              <option value="cliente">Orden: Cliente A→Z</option>
              <option value="estado">Orden: Estado</option>
            </select>

            <button
              onClick={() => exportCSV(rows)}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50"
              title="Exporta lo visible (con filtros)"
            >
              <FileDown className="h-4 w-4" /> Exportar visibles
            </button>
            <button
              onClick={() => exportCSV(rowsAll, "mesa-registro-todos.csv")}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50"
              title="Exporta todos (ignora filtros)"
            >
              <FileDown className="h-4 w-4" /> Exportar todos
            </button>

            <button
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50"
              title="Restablecer filtros"
            >
              <RotateCcw className="h-4 w-4" /> Limpiar
            </button>

            {loading && (
              <p className="text-xs text-slate-500 ml-2">
                Cargando registros...
              </p>
            )}
          </section>

          {/* Lista */}
          <section className="mt-6 grid grid-cols-1 gap-3">
            {rows.length === 0 ? (
              <div className="card border-dashed p-10 text-center opacity-80 bg-white/90">
                {loading
                  ? "Cargando datos..."
                  : [
                      "No hay ingresos con los filtros actuales. Cargá desde ",
                      <a
                        key="link"
                        href="/mesa-entrada/ingreso"
                        className="text-primary underline"
                      >
                        Ingreso
                      </a>,
                      ".",
                    ]}
              </div>
            ) : (
              rows.map((r) => (
                <motion.div
                  key={r.dbId}
                  whileHover={{ y: -2 }}
                  className="card p-4 bg-white/95 border border-slate-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-primary">
                        {r.cliente}{" "}
                        <span className="opacity-70">· {r.id}</span>
                      </p>
                      <p className="text-sm opacity-80">
                        {r.tipoEquipo} · {r.marca} {r.modelo} · Serie:{" "}
                        {r.numeroSerie || "—"}
                      </p>
                      <p className="text-xs opacity-70">
                        {r.sucursal} · {r.fecha}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full border px-3 py-1 text-xs ${
                          r.estado === "Entregado"
                            ? "border-slate-300 text-slate-600"
                            : r.estado === "Listo"
                            ? "border-primary/40 text-primary"
                            : r.estado === "En reparación"
                            ? "border-primary/50 text-primary"
                            : "border-slate-300 text-slate-600"
                        }`}
                      >
                        {r.estado ?? "Recibido"}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </section>

          {/* Paginación */}
          <section className="mt-5 flex items-center justify-between text-sm opacity-80 text-slate-100">
            <div>
              Mostrando{" "}
              <strong className="text-white">
                {total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, total)}
              </strong>{" "}
              de{" "}
              <strong className="text-white">
                {total}
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border px-3 py-1 disabled:opacity-50 bg-white/10 text-slate-50 hover:bg-white/20"
              >
                Anterior
              </button>
              <span>
                Página{" "}
                <strong className="text-white">{page}</strong> / {maxPage}
              </span>
              <button
                disabled={page >= maxPage}
                onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
                className="rounded-xl border px-3 py-1 disabled:opacity-50 bg-white/10 text-slate-50 hover:bg-white/20"
              >
                Siguiente
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
