// src/pages/Servicio_tecnico.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  Wrench,
  Search,
  Calendar,
  Plus,
  CheckCircle2,
  ClipboardList,
  ClipboardCheck,
  AlertTriangle,
  X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import { SIDEBAR_WIDTH } from "../constants/ui";
import useSidebarCollapsed from "../hooks/useSidebarCollapsed";

// ================== CONFIG API ==================
const API_URL = "http://localhost:8000/api/servicio/ordenes";


// Estados flujo:
//  Recibido → En diagnóstico (opcional) → Presupuestado → En reparación → Listo → Entregado
const ESTADOS = [
  "Recibido",
  "En diagnóstico",
  "Presupuestado",
  "En reparación",
  "Listo",
  "Entregado",
];
const SUCURSALES = ["Sucursal Tucuman", "Sucursal Termas"];

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

function nowIsoLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
}

// Adaptar orden que viene de la API Prisma → objeto que usa el front
function adaptOrdenFromApi(o) {
  const fechaIngreso = o.fechaIngreso ? new Date(o.fechaIngreso) : null;
  const fechaStr = fechaIngreso
    ? fechaIngreso.toLocaleString("es-AR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "";

  let lineas = [];
  if (Array.isArray(o.presupuestoDetalle)) {
    lineas = o.presupuestoDetalle;
  }

  let presupuesto;
  if (o.presupuestoMonto != null) {
    const total = Number(o.presupuestoMonto);
    const subtotal = total / 1.21;
    const iva = total - subtotal;
    presupuesto = {
      lineas,
      subtotal,
      iva,
      total,
      fecha: nowIsoLocal(),
    };
  }

  return {
    dbId: o.id_orden,
    id: o.codigo,
    fecha: fechaStr,
    sucursal: o.sucursal?.Nombre ?? "—",
    cliente: o.clienteNombre,
    telefono: o.clienteTelefono ?? "",
    domicilio: "",
    tipoEquipo: o.equipoTipo ?? "",
    marca: o.marca ?? "",
    modelo: o.modelo ?? "",
    numeroSerie: o.n_serie ?? "",
    motivo: o.fallaReportada ?? "",
    observaciones: "",
    estado: o.estado ?? "Recibido",
    intervenciones: [],
    presupuesto,
  };
}

// Datos demo SOLO si la API falla (fallback)
const SEED = [
  {
    dbId: -1,
    id: "ME-SEED-001",
    fecha: nowIsoLocal(),
    sucursal: "Sucursal Tucuman",
    cliente: "Distribuidora Norte",
    telefono: "381-555-1000",
    domicilio: "Av. Siempre Viva 123",
    tipoEquipo: "impresora fiscal",
    marca: "Hasar",
    modelo: "715",
    numeroSerie: "H715-001",
    motivo: "No imprime tickets",
    observaciones: "Trae cable y fuente.",
    estado: "En diagnóstico",
    intervenciones: [],
  },
  {
    dbId: -2,
    id: "ME-SEED-002",
    fecha: nowIsoLocal(),
    sucursal: "Sucursal Termas",
    cliente: "Maxi Kiosco 9",
    telefono: "385-555-2299",
    domicilio: "Rivadavia 450",
    tipoEquipo: "balanza",
    marca: "Kretz",
    modelo: "Lexa 80mm",
    numeroSerie: "LX-80-443",
    motivo: "Marca peso erróneo",
    observaciones: "",
    estado: "En reparación",
    intervenciones: [],
  },
  {
    dbId: -3,
    id: "ME-SEED-003",
    fecha: nowIsoLocal(),
    sucursal: "Sucursal Tucuman",
    cliente: "Panadería San José",
    telefono: "381-555-8899",
    domicilio: "Belgrano 820",
    tipoEquipo: "registradora fiscal",
    marca: "Epson",
    modelo: "TF20",
    numeroSerie: "TF20-987",
    motivo: "No abre cajón",
    observaciones: "Sin accesorios.",
    estado: "Recibido",
    intervenciones: [],
  },
];

export default function ServicioTecnico() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const toggleCollapsed = () => setCollapsed((v) => !v);

  const [equipos, setEquipos] = useState([]);
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("Pendientes");
  const [suc, setSuc] = useState("Todas");
  const [detalleItem, setDetalleItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorLoad, setErrorLoad] = useState("");

  // ============ CARGA INICIAL DESDE BACKEND ============
  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);
      setErrorLoad("");
      try {
        const res = await fetch(`${API_BASE}/ordenes`);
        if (!res.ok) throw new Error("Error al cargar órdenes");
        const data = await res.json();

        if (!Array.isArray(data)) throw new Error("Respuesta inválida");

        const mapped = data.map(adaptOrdenFromApi);
        if (!ignore) setEquipos(mapped);
      } catch (err) {
        console.error(err);
        if (!ignore) {
          setErrorLoad(
            "No se pudo conectar con el servidor. Usando datos demo."
          );
          setEquipos(SEED);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, []);

  // Helper: actualizar lista en memoria
  function patchItem(id, patch) {
    setEquipos((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  }

  // ============ CAMBIO DE ESTADO (sync con API) ============
  async function cambiarEstado(id, nuevoEstado) {
    if (!ESTADOS.includes(nuevoEstado)) return;

    const item = equipos.find((e) => e.id === id);
    if (!item || !item.dbId || item.dbId < 0) {
      // Seed o sin backend: solo actualizamos front
      patchItem(id, { estado: nuevoEstado });
      return;
    }

    // Optimista: actualizo en UI primero
    patchItem(id, { estado: nuevoEstado });

    try {
      await fetch(`${API_BASE}/ordenes/${item.dbId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
    } catch (err) {
      console.error("Error al actualizar estado en backend:", err);
      // si querés, podrías revertir el estado si falla
    }
  }

  // ============ GUARDAR PRESUPUESTO (sync con API) ============
  async function guardarPresupuesto(id, lineas, resumen) {
    const item = equipos.find((e) => e.id === id);

    // Actualizo front
    patchItem(id, {
      estado: "Presupuestado",
      presupuesto: {
        lineas,
        subtotal: resumen.subtotal,
        iva: resumen.iva,
        total: resumen.total,
        fecha: nowIsoLocal(),
      },
    });

    if (!item || !item.dbId || item.dbId < 0) {
      return;
    }

    try {
      await fetch(`${API_BASE}/ordenes/${item.dbId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado: "Presupuestado",
          presupuestoMonto: resumen.total,
          presupuestoDetalle: lineas, // 👉 se guarda en JSON
        }),
      });
    } catch (err) {
      console.error("Error al guardar presupuesto en backend:", err);
    }
  }

  // ============ Filtro + orden ============
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (equipos || [])
      .filter((r) =>
        !s
          ? true
          : [r.id, r.cliente, r.tipoEquipo, r.marca, r.modelo, r.numeroSerie]
              .join(" ")
              .toLowerCase()
              .includes(s)
      )
      .filter((r) => (suc === "Todas" ? true : r.sucursal === suc))
      .filter((r) => {
        if (estado === "Todos") return true;

        if (estado === "Pendientes") {
          const st = r.estado ?? "Recibido";
          return st !== "Listo" && st !== "Entregado";
        }

        return (r.estado ?? "Recibido") === estado;
      })
      .sort((a, b) => ((a.fecha || "") < (b.fecha || "") ? 1 : -1));
  }, [equipos, q, estado, suc]);

  // ============ KPIs ============
  const kpis = useMemo(() => {
    const total = equipos.length;
    const pendientes = equipos.filter(
      (e) => (e.estado ?? "Recibido") !== "Entregado"
    ).length;
    const diag = equipos.filter((e) => e.estado === "En diagnóstico").length;
    const rep = equipos.filter((e) => e.estado === "En reparación").length;
    const listos = equipos.filter((e) => e.estado === "Listo").length;
    const entreg = equipos.filter((e) => e.estado === "Entregado").length;
    return { total, pendientes, diag, rep, listos, entreg };
  }, [equipos]);

  const sidebarCounters = useMemo(
    () => ({
      mesa: 0,
      st: kpis.pendientes,
      stock: 0,
      seg: kpis.listos,
      fac: 0,
      aud: 0,
    }),
    [kpis.pendientes, kpis.listos]
  );

  return (
    <div className="min-h-dvh bg-linear-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430] text-white">
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        counters={sidebarCounters}
      />

      <main
        className="pt-20 pb-8 transition-[margin] duration-300"
        style={{
          marginLeft: collapsed
            ? SIDEBAR_WIDTH.COLLAPSED
            : SIDEBAR_WIDTH.EXPANDED,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 space-y-6">
          {/* HEADER */}
          <section className="rounded-3xl bg-white/5 border border-white/15 backdrop-blur-md px-6 py-5 flex flex-wrap items-center justify-between gap-4 shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
            <div className="flex items-start gap-4">
              {/* Icono grande */}
              <div className="mt-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 border border-white/30">
                <Wrench className="h-6 w-6 text-slate-50" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl md:text-3xl font-semibold text-white">
                    Servicio técnico
                  </h1>
                  <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-100/80">
                    Módulo interno
                  </span>
                </div>

                <p className="mt-2 text-xs md:text-sm text-slate-200/85 max-w-xl">
                  Seguimiento centralizado de los equipos ingresados desde Mesa
                  de entrada: diagnóstico, presupuesto, reparación y estado
                  final.
                </p>

                {errorLoad && (
                  <p className="mt-2 text-[11px] text-amber-200 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {errorLoad}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/mesa-entrada/registro"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-xs md:text-sm text-slate-50 hover:bg-white/10"
              >
                <ClipboardCheck className="h-4 w-4" />
                Ver registro
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-xs md:text-sm text-slate-50 hover:bg-white/10"
              >
                <ChevronLeft className="h-4 w-4" />
                Volver al inicio
              </Link>
            </div>
          </section>

          {/* KPIs */}
          <section className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Ingresos", value: kpis.total, icon: ClipboardList },
              {
                label: "Pendientes",
                value: kpis.pendientes,
                icon: AlertTriangle,
              },
              { label: "En diagnóstico", value: kpis.diag, icon: Wrench },
              { label: "En reparación", value: kpis.rep, icon: Wrench },
              { label: "Listos", value: kpis.listos, icon: CheckCircle2 },
              { label: "Entregados", value: kpis.entreg, icon: ClipboardCheck },
            ].map(({ label, value, icon: Icon }) => (
              <motion.div
                key={label}
                whileHover={{ y: -3, scale: 1.01 }}
                className="rounded-[20px] bg-white/5 border border-white/15 px-4 py-3 flex items-center gap-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
              >
                <div className="p-3 rounded-2xl bg-white/10 text-slate-100">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-slate-200/85">
                    {label}
                  </p>
                  <p className="text-xl font-semibold text-white truncate">
                    {value}
                  </p>
                </div>
              </motion.div>
            ))}
          </section>

          {/* FILTROS */}
          <section className="card mt-2 p-4 lg:p-5 flex flex-wrap items-center gap-3 lg:gap-4 bg-white/95 border border-slate-200 shadow-md rounded-3xl">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-70" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por cliente, equipo o serie…"
                className="input pl-10 w-64 md:w-80"
              />
            </div>

            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="input h-10"
            >
              {["Pendientes", "Todos", ...ESTADOS].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={suc}
              onChange={(e) => setSuc(e.target.value)}
              className="input h-10 w-48 md:w-56"
            >
              <option value="Todas">Todas las sucursales</option>
              {SUCURSALES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <p className="ml-auto text-xs text-[#4E5A62] hidden md:block">
              {loading ? (
                "Cargando órdenes desde el servidor…"
              ) : errorLoad ? (
                errorLoad
              ) : (
                <>
                  Mostrando{" "}
                  <span className="font-semibold">{rows.length}</span> equipos
                  según filtros seleccionados.
                </>
              )}
            </p>
          </section>

          {/* LISTA */}
          <section className="mt-4 grid grid-cols-1 gap-4">
            {rows.length === 0 ? (
              <div className="card border-dashed border-2 p-10 text-center bg-white/95 text-[#201E1E] rounded-3xl">
                No hay equipos con los filtros actuales. Cargá ingresos en{" "}
                <Link
                  className="text-primary underline font-semibold"
                  to="/mesa-entrada/ingreso"
                >
                  Mesa de entrada → Ingreso
                </Link>
                .
              </div>
            ) : (
              rows.map((r) => (
                <EquipoCard
                  key={r.id}
                  r={r}
                  onEstado={cambiarEstado}
                  onOpenDetalle={() => setDetalleItem(r)}
                />
              ))
            )}
          </section>
        </div>
      </main>

      {/* MODAL DETALLE / PRESUPUESTO */}
      {detalleItem && (
        <DetalleModal
          item={detalleItem}
          onClose={() => setDetalleItem(null)}
          onGuardarPresupuesto={(lineas, resumen) => {
            guardarPresupuesto(detalleItem.id, lineas, resumen);
            setDetalleItem(null);
          }}
        />
      )}
    </div>
  );
}

/* ---------- Card de cada equipo ---------- */
function EquipoCard({ r, onEstado, onOpenDetalle }) {
  const estadoStyles = {
    Recibido: "border-sky-200 bg-sky-50 text-sky-700",
    "En diagnóstico": "border-amber-200 bg-amber-50 text-amber-700",
    Presupuestado: "border-violet-200 bg-violet-50 text-violet-700",
    "En reparación": "border-blue-200 bg-blue-50 text-blue-700",
    Listo: "border-emerald-300 bg-emerald-50 text-emerald-700",
    Entregado: "border-slate-200 bg-slate-50 text-slate-500",
  };

  const chipClass =
    estadoStyles[r.estado] || "border-slate-200 bg-slate-50 text-slate-600";

  const totalPresu = r.presupuesto?.total ?? r.presupuesto?.subtotal ?? null;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="card group relative overflow-hidden border border-slate-200/70 bg-white/95 p-4 shadow-sm transition-all rounded-3xl hover:border-primary/40 hover:bg-white hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex items-start gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-primary/20 bg-linear-to-br from-primary/10 via-white to-white text-primary shadow-sm group-hover:from-primary/20 group-hover:via-primary/5">
            <Wrench className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <p className="text-base font-semibold text-[#201E1E]">
              {r.cliente}{" "}
              <span className="font-normal text-xs text-primary">· {r.id}</span>
            </p>

            <p className="mt-0.5 text-sm text-[#4E5A62]">
              {r.tipoEquipo} · {r.marca} {r.modelo} · Serie:{" "}
              {r.numeroSerie || "—"}
            </p>
            <p className="text-xs text-[#4E5A62]/80">
              {r.sucursal} ·{" "}
              <Calendar className="inline h-3.5 w-3.5 align-text-bottom" />{" "}
              {r.fecha}
            </p>

            {totalPresu != null && (
              <p className="mt-1 text-xs text-[#4E5A62]">
                Presupuesto:{" "}
                <span className="font-semibold text-primary">
                  {currencyFormatter.format(totalPresu)}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium ${chipClass}`}
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-current/70" />
            {r.estado ?? "Recibido"}
          </span>

          {r.estado !== "Entregado" &&
            (r.estado === "Recibido" || r.estado === "En diagnóstico") && (
              <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-red-600">
                <AlertTriangle className="h-3.5 w-3.5" />
                Pendiente de reparación
              </div>
            )}
        </div>
      </div>

      <div className="mt-3 h-px w-full bg-linear-to-r from-transparent via-slate-200/70 to-transparent" />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenDetalle}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#201E1E] hover:border-primary/40 hover:bg-primary/5"
        >
          <ClipboardList className="h-4 w-4" /> Detalle / presupuesto
        </button>

        {r.estado === "Presupuestado" && (
          <button
            type="button"
            onClick={() => onEstado(r.id, "En reparación")}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:border-blue-300 hover:bg-blue-100"
          >
            <ClipboardCheck className="h-4 w-4" /> Pasar a “En reparación”
          </button>
        )}

        {r.estado === "En reparación" && (
          <button
            type="button"
            onClick={() => onEstado(r.id, "Listo")}
            className="btn-primary inline-flex items-center gap-2 px-3 py-1.5 text-xs"
          >
            <CheckCircle2 className="h-4 w-4" /> Marcar “Listo”
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ---------- Modal de detalle + presupuesto ---------- */
function DetalleModal({ item, onClose, onGuardarPresupuesto }) {
  const [rows, setRows] = useState(() => {
    const base =
      Array.isArray(item.presupuesto?.lineas) && item.presupuesto.lineas.length
        ? item.presupuesto.lineas
        : [];
    if (base.length > 0) {
      return base.map((l) => ({
        concepto: l.concepto ?? "",
        costo: l.costo != null ? String(l.costo) : "",
      }));
    }
    return Array.from({ length: 5 }, () => ({ concepto: "", costo: "" }));
  });

  const visibleRows = useMemo(() => {
    if (rows.length >= 5) return rows;
    return [
      ...rows,
      ...Array.from({ length: 5 - rows.length }, () => ({
        concepto: "",
        costo: "",
      })),
    ];
  }, [rows]);

  const handleChangeRow = (index, field, value) => {
    setRows((prev) => {
      const next = [...prev];
      if (!next[index]) next[index] = { concepto: "", costo: "" };
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddRow = () => {
    setRows((prev) => [...prev, { concepto: "", costo: "" }]);
  };

  const filledRows = useMemo(
    () =>
      rows.filter(
        (r) =>
          (r.concepto && r.concepto.trim() !== "") ||
          (!!r.costo && !Number.isNaN(parseFloat(r.costo)))
      ),
    [rows]
  );

  const subtotal = filledRows.reduce(
    (acc, r) => acc + (parseFloat(r.costo) || 0),
    0
  );
  const iva = subtotal * 0.21;
  const total = subtotal + iva;

  const handleGuardar = () => {
    if (filledRows.length === 0) {
      alert("Cargá al menos una línea de presupuesto.");
      return;
    }
    onGuardarPresupuesto(
      filledRows.map((r) => ({
        concepto: r.concepto.trim(),
        costo: parseFloat(r.costo) || 0,
      })),
      { subtotal, iva, total }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="max-w-5xl w-full rounded-3xl bg-white shadow-2xl text-[#201E1E] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-neutral-50/80">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4E5A62]">
              Detalle de servicio
            </p>
            <p className="text-lg font-bold">
              {item.cliente}{" "}
              <span className="font-normal text-sm text-[#4E5A62]">
                · {item.id} · {item.sucursal}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border px-2 py-1 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-6 py-4 max-h-[70vh] overflow-y-auto">
          {/* Info equipo */}
          <section className="space-y-3">
            <div className="rounded-2xl border bg-neutral-50 px-4 py-3 text-sm">
              <p>
                <span className="font-semibold">Equipo:</span> {item.tipoEquipo}{" "}
                · {item.marca} {item.modelo}
              </p>
              <p>
                <span className="font-semibold">Serie:</span>{" "}
                {item.numeroSerie || "—"}
              </p>
              <p>
                <span className="font-semibold">Ingreso:</span> {item.fecha}
              </p>
              <p className="mt-2">
                <span className="font-semibold">Motivo:</span>{" "}
                {item.motivo || "—"}
              </p>
              <p>
                <span className="font-semibold">Obs. recepción:</span>{" "}
                {item.observaciones || "—"}
              </p>
              {item.presupuesto && (
                <p className="mt-2 text-sm">
                  <span className="font-semibold">
                    Último presupuesto guardado:
                  </span>{" "}
                  {currencyFormatter.format(item.presupuesto.total || 0)} (
                  {item.presupuesto.fecha || "—"})
                </p>
              )}
            </div>
          </section>

          {/* Presupuesto */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-primary">
                Presupuesto / trabajos
              </h2>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs hover:bg-neutral-50"
              >
                <Plus className="h-3.5 w-3.5" /> Agregar fila
              </button>
            </div>

            <div className="rounded-2xl border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-neutral-50">
                  <tr className="border-b">
                    <th className="px-3 py-2 text-left">
                      Repuesto / intervención
                    </th>
                    <th className="px-3 py-2 text-right w-32">
                      Costo (sin IVA)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row, idx) => (
                    <tr key={idx} className="border-b last:border-b-0">
                      <td className="px-3 py-1.5">
                        <input
                          value={row.concepto || ""}
                          onChange={(e) =>
                            handleChangeRow(idx, "concepto", e.target.value)
                          }
                          className="w-full border rounded-lg px-2 py-1 text-sm"
                          placeholder="Descripción del trabajo / repuesto"
                        />
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={row.costo || ""}
                          onChange={(e) =>
                            handleChangeRow(idx, "costo", e.target.value)
                          }
                          className="w-full border rounded-lg px-2 py-1 text-sm text-right"
                          placeholder="0.00"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-2xl border bg-neutral-50 px-4 py-3 text-sm space-y-1">
              <p className="flex justify-between">
                <span>Subtotal (sin IVA)</span>
                <span>{currencyFormatter.format(subtotal)}</span>
              </p>
              <p className="flex justify-between text-[#4E5A62]">
                <span>IVA (21%)</span>
                <span>{currencyFormatter.format(iva)}</span>
              </p>
              <p className="flex justify-between font-semibold mt-1 border-t pt-2">
                <span>Total con IVA</span>
                <span>{currencyFormatter.format(total)}</span>
              </p>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between px-6 py-3 border-t bg-neutral-50">
          <span className="text-xs text-[#4E5A62]">
            Estado actual: <strong>{item.estado ?? "Recibido"}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleGuardar}
              className="btn-primary text-xs inline-flex items-center gap-2 px-4 py-1.5"
            >
              <ClipboardCheck className="h-4 w-4" /> Guardar presupuesto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
