// src/Seguimiento.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ClipboardCheck,
  Search,
  Calendar,
  AlertTriangle,
  Clock,
  FileDown,
  ChevronRight,
  ChevronLeft as ChevLeft,
} from "lucide-react";
import Sidebar from "../components/Sidebar";

const STORE_MESA = "mesa:items"; // Fuente: Mesa de entrada / Servicio técnico
const ESTADOS = ["Recibido", "En diagnóstico", "En reparación", "Listo", "Entregado"];
const SUCURSALES = ["Sucursal Tucuman", "Sucursal Termas"];
const UI_KEY = "ui:sidebar-collapsed";

function parseDate(s) {
  if (!s) return null;
  const t = s.includes(" ") ? s.replace(" ", "T") : s;
  const d = new Date(t);
  return isNaN(d) ? null : d;
}
function today0() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function yyyymmdd(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function pctFromEstado(estado) {
  const i = Math.max(0, ESTADOS.indexOf(estado ?? "Recibido"));
  return Math.round((i / (ESTADOS.length - 1)) * 100);
}
function exportCSV(rows, filename = "seguimiento.csv") {
  const headers = [
    "id","fecha","sucursal","cliente","tipoEquipo","marca","modelo","numeroSerie","estado","compromiso","intervenciones"
  ];
  const body = rows.map(r =>
    [
      r.id,
      r.fecha || "",
      r.sucursal || "",
      r.cliente || "",
      r.tipoEquipo || "",
      r.marca || "",
      r.modelo || "",
      r.numeroSerie || "",
      r.estado || "Recibido",
      r.compromiso || "",
      (r.intervenciones?.length ?? 0),
    ]
      .map(v => String(v ?? "").replaceAll(";", ","))
      .join(";")
  );
  const csv = [headers.join(";"), ...body].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function Seguimiento() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(UI_KEY) === "1");
  useEffect(() => { try { localStorage.setItem(UI_KEY, collapsed ? "1" : "0"); } catch { /* empty */ } }, [collapsed]);
  const leftPad = collapsed ? 84 : 256;

  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("Todos");
  const [suc, setSuc] = useState("Todas");
  const [soloAbiertos, setSoloAbiertos] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("prioridad"); // prioridad | compromiso | fecha

  // Carga inicial desde localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_MESA);
      const arr = raw ? JSON.parse(raw) : [];
      setItems(
        (arr || []).map((x) => ({
          estado: "Recibido",
          intervenciones: [],
          ...x,
        }))
      );
    } catch {
      setItems([]);
    }
  }, []);

  // Persistencia (cuando editemos compromiso/estado)
  const saveItems = (next) => {
    setItems(next);
    try { localStorage.setItem(STORE_MESA, JSON.stringify(next)); } catch { /* empty */ }
  };

  // Derivados
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const dFrom = from ? new Date(from) : null;
    const dTo = to ? new Date(to) : null;
    const base = items
      .filter(r => !s ? true :
        [r.id, r.cliente, r.tipoEquipo, r.marca, r.modelo, r.numeroSerie]
          .join(" ")
          .toLowerCase()
          .includes(s)
      )
      .filter(r => estado === "Todos" || (r.estado ?? "Recibido") === estado)
      .filter(r => suc === "Todas" || (r.sucursal ?? "") === suc)
      .filter(r => !soloAbiertos || (r.estado ?? "Recibido") !== "Entregado")
      .filter(r => {
        const fd = parseDate(r.fecha);
        if (dFrom && (!fd || fd < dFrom)) return false;
        if (dTo && (!fd || fd > dTo)) return false;
        return true;
      });

    // Orden
    if (sort === "compromiso") {
      return base.sort((a, b) => (a.compromiso || "9999-12-31") < (b.compromiso || "9999-12-31") ? -1 : 1);
    }
    if (sort === "fecha") {
      return base.sort((a, b) => (a.fecha || "") < (b.fecha || "") ? 1 : -1);
    }
    // prioridad: abiertos primero, luego compromiso más cercano, luego fecha desc
    return base.sort((a, b) => {
      const ai = ESTADOS.indexOf(a.estado ?? "Recibido");
      const bi = ESTADOS.indexOf(b.estado ?? "Recibido");
      if ((ai === ESTADOS.length - 1) !== (bi === ESTADOS.length - 1)) {
        return ai === ESTADOS.length - 1 ? 1 : -1;
      }
      const ac = a.compromiso || "9999-12-31";
      const bc = b.compromiso || "9999-12-31";
      if (ac !== bc) return ac < bc ? -1 : 1;
      return (a.fecha || "") < (b.fecha || "") ? 1 : -1;
    });
  }, [items, q, estado, suc, soloAbiertos, from, to, sort]);

  const kpi = useMemo(() => {
    const abiertos = items.filter(x => (x.estado ?? "Recibido") !== "Entregado").length;
    const paraRetirar = items.filter(x => (x.estado ?? "Recibido") === "Listo").length;
    const entregados7 = items.filter(x => {
      const f = x.entrega?.fecha ? parseDate(x.entrega.fecha) : null;
      const d = new Date();
      const w = new Date(d.getFullYear(), d.getMonth(), d.getDate()-7);
      return (x.estado === "Entregado") && f && f >= w;
    }).length;
    const enReparacion = items.filter(x => x.estado === "En reparación").length;

    // SLA
    const t0 = today0();
    const vencidos = items.filter(x => {
      const c = x.compromiso ? new Date(x.compromiso) : null;
      return c && c < t0 && (x.estado ?? "Recibido") !== "Entregado";
    }).length;
    const hoy = items.filter(x => {
      const c = x.compromiso ? new Date(x.compromiso) : null;
      return c && yyyymmdd(c) === yyyymmdd(t0) && (x.estado ?? "Recibido") !== "Entregado";
    }).length;

    return { abiertos, paraRetirar, entregados7, enReparacion, vencidos, hoy };
  }, [items]);

  // Mutadores simples
  function setCompromiso(id, value) {
    const next = items.map(it => it.id === id ? { ...it, compromiso: value || "" } : it);
    saveItems(next);
  }
  function avanzarEstado(id, dir = +1) {
    const next = items.map(it => {
      if (it.id !== id) return it;
      const idx = Math.max(0, ESTADOS.indexOf(it.estado ?? "Recibido"));
      let ni = idx + dir;
      if (ni < 0) ni = 0;
      if (ni > ESTADOS.length - 1) ni = ESTADOS.length - 1;
      return { ...it, estado: ESTADOS[ni] };
    });
    saveItems(next);
  }

  return (
    <div className="min-h-dvh w-full bg-surface">
      {/* Sidebar fijo */}
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />

      {/* Contenido */}
      <main className="transition-[padding] duration-300" style={{ paddingLeft: leftPad }}>
        <div className="mx-auto max-w-7xl px-4 py-6">
          {/* Header en card */}
          <div className="card px-4 py-4 flex items-center justify-between">
            <h1 className="text-xl md:text-2xl font-bold text-primary">Seguimiento</h1>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" /> Volver
            </Link>
          </div>

          {/* KPIs */}
          <section className="mt-6 grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              { label: "Abiertos", value: kpi.abiertos, Icon: ClipboardCheck },
              { label: "En reparación", value: kpi.enReparacion, Icon: Clock },
              { label: "Listo para retirar", value: kpi.paraRetirar, Icon: Calendar },
              { label: "Entregados (7d)", value: kpi.entregados7, Icon: Calendar },
              { label: "Vencidos", value: kpi.vencidos, Icon: AlertTriangle },
              { label: "Vence hoy", value: kpi.hoy, Icon: Calendar },
            ].map(({ label, value, Icon }) => (
              <motion.div key={label} whileHover={{ y: -3 }} className="card p-4 flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-primary/10">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-primary">{label}</p>
                  <p className="text-xl font-semibold">{value}</p>
                </div>
              </motion.div>
            ))}
          </section>

          {/* Filtros (sticky) */}
          <section className="card mt-6 p-4 flex flex-wrap items-center gap-3 sticky top-3 z-10">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-70" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por cliente, equipo, serie o ID…"
                className="input pl-10 w-72"
              />
            </div>

            <select value={estado} onChange={(e) => setEstado(e.target.value)} className="input h-10">
              <option value="Todos">Todos los estados</option>
              {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select value={suc} onChange={(e) => setSuc(e.target.value)} className="input h-10 w-56">
              <option value="Todas">Todas las sucursales</option>
              {SUCURSALES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <label className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={soloAbiertos}
                onChange={e => setSoloAbiertos(e.target.checked)}
              />
              <span>Solo abiertos</span>
            </label>

            <div className="flex items-center gap-2 text-sm">
              <span className="opacity-70">Desde</span>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="input h-10 w-40" />
              <span className="opacity-70">Hasta</span>
              <input type="date" value={to} onChange={e => setTo(e.target.value)} className="input h-10 w-40" />
            </div>

            <select value={sort} onChange={(e)=>setSort(e.target.value)} className="input h-10">
              <option value="prioridad">Orden: Prioridad</option>
              <option value="compromiso">Orden: Compromiso</option>
              <option value="fecha">Orden: Fecha ingreso</option>
            </select>

            <button
              onClick={() => exportCSV(rows)}
              className="ml-auto inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-slate-800"
            >
              <FileDown className="h-4 w-4" /> Exportar
            </button>
          </section>

          {/* Lista */}
          <section className="mt-6 grid grid-cols-1 gap-4">
            {rows.length === 0 ? (
              <div className="card border-dashed p-10 text-center opacity-80">
                No hay resultados con los filtros actuales.
              </div>
            ) : (
              rows.map(r => (
                <Row
                  key={r.id}
                  r={r}
                  onSetCompromiso={setCompromiso}
                  onAvanzar={avanzarEstado}
                />
              ))
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Row({ r, onSetCompromiso, onAvanzar }) {
  const [open, setOpen] = useState(false);
  const pct = pctFromEstado(r.estado);
  const hoy = today0();
  const comp = r.compromiso ? new Date(r.compromiso) : null;
  const vencida = comp && comp < hoy && (r.estado ?? "Recibido") !== "Entregado";
  const venceHoy = comp && yyyymmdd(comp) === yyyymmdd(hoy) && (r.estado ?? "Recibido") !== "Entregado";

  // Progreso coloreado
  const progClass =
    (r.estado === "Entregado") ? "bg-slate-400"
    : vencida ? "bg-red-500"
    : venceHoy ? "bg-amber-500"
    : "bg-primary";

  return (
    <motion.div whileHover={{ y: -2 }} className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border text-primary">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-base font-semibold text-primary">
                {r.cliente} <span className="font-normal opacity-70">· {r.id}</span>
              </p>
              <p className="text-sm opacity-80">
                {(r.tipoEquipo) || "Equipo"} · {r.marca || ""} {r.modelo || ""} · Serie: {r.numeroSerie || "—"}
              </p>
              <p className="text-xs opacity-70">{r.sucursal} · Ingreso: {r.fecha || "—"}</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right space-y-1">
          {/* Estado chip */}
          <div className="inline-flex items-center gap-2">
            <button
              onClick={() => onAvanzar(r.id, -1)}
              className="rounded-lg border px-1.5 py-0.5 text-xs hover:bg-neutral-50 dark:hover:bg-slate-800"
              title="Estado anterior"
            >
              <ChevLeft className="h-3.5 w-3.5" />
            </button>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${
                r.estado === "Listo"
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : r.estado === "En reparación"
                  ? "border-primary/40 text-primary"
                  : r.estado === "Entregado"
                  ? "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              {r.estado ?? "Recibido"}
            </span>
            <button
              onClick={() => onAvanzar(r.id, +1)}
              className="rounded-lg border px-1.5 py-0.5 text-xs hover:bg-neutral-50 dark:hover:bg-slate-800"
              title="Siguiente estado"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* SLA badges */}
          {vencida && (
            <div className="text-[11px] text-red-600 inline-flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" /> Vencida
            </div>
          )}
          {venceHoy && !vencida && (
            <div className="text-[11px] inline-flex items-center gap-1 text-amber-600">
              <Calendar className="h-3.5 w-3.5" /> Vence hoy
            </div>
          )}

          {/* Compromiso editable */}
          <div className="text-[11px] inline-flex items-center gap-1 opacity-80">
            <Calendar className="h-3.5 w-3.5" /> Compromiso:
          </div>
          <input
            type="date"
            value={r.compromiso || ""}
            onChange={(e) => onSetCompromiso(r.id, e.target.value)}
            className="input h-8 w-36 text-sm"
          />
        </div>
      </div>

      {/* Chips por estado */}
      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
        {ESTADOS.map(s => (
          <span
            key={s}
            className={`rounded-full border px-3 py-1 ${
              (r.estado ?? "Recibido") === s
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            }`}
          >
            {s}
          </span>
        ))}
      </div>

      {/* Mini barra de progreso con señalización SLA */}
      <div className="mt-2">
        <div className="h-2 w-full rounded-full bg-white dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700/60 overflow-hidden">
          <div className={`h-full ${progClass}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 text-[11px] opacity-80">
          Progreso: <span className="font-medium">{pct}%</span>
        </div>
      </div>

      {/* Intervenciones */}
      <div className="mt-3 flex items-center justify-between">
        <button
          onClick={() => setOpen(v => !v)}
          className="inline-flex items-center gap-2 rounded-xl border px-3 py-1 text-xs hover:bg-neutral-50 dark:hover:bg-slate-800"
        >
          Ver {open ? "menos" : "intervenciones"}
        </button>
        {r.intervenciones?.length > 0 && (
          <div className="text-[11px] opacity-80">{r.intervenciones.length} intervención(es)</div>
        )}
      </div>

      {open && (
        <div className="mt-3 rounded-2xl border bg-white dark:bg-slate-900 p-3">
          {(!r.intervenciones || r.intervenciones.length === 0) ? (
            <p className="text-sm opacity-80">Sin intervenciones registradas aún.</p>
          ) : (
            <ul className="space-y-2">
              {r.intervenciones.map(iv => (
                <li key={iv.id} className="rounded-xl border p-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-primary">{iv.tipo}</div>
                    <div className="text-[11px] opacity-80">{iv.fecha}</div>
                  </div>
                  <div className="text-[12px] opacity-80">
                    Técnico: <span className="text-black dark:text-white">{iv.tecnico}</span> · Horas: {iv.horas}
                  </div>
                  {iv.notas && <p className="mt-1">{iv.notas}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </motion.div>
  );
}
