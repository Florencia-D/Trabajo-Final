// src/pages/mesa-entrada/Entrega.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  PackageCheck,
  Search,
  Calendar,
  MessageSquare,
  CheckCircle2,
  X,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import HeaderGlass from "../../components/HeaderGlass";
import { SIDEBAR_WIDTH } from "../../constants/ui";
import useSidebarCollapsed from "../../hooks/useSidebarCollapsed";

const API_BASE = "http://localhost:4000/api/servicio";
const SUCURSALES = ["Sucursal Tucuman", "Sucursal Termas"];

/* Helpers fecha */
function nowIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(
    d.getDate()
  )} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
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

/* WhatsApp helpers */
function normalizePhoneForWa(raw) {
  if (!raw) return null;
  let d = String(raw).replace(/[^0-9]/g, "");
  if (d.startsWith("549")) return d;
  if (d.startsWith("54")) return d.replace(/^54/, "549");
  if (d.startsWith("0")) d = d.slice(1);
  return `549${d}`;
}

function buildWaEntregaLink(item) {
  const phone = normalizePhoneForWa(item.tel ?? item.telefono);
  const partes = [
    `Hola ${item.cliente || ""}, te escribimos de Servicio Técnico.`,
    `Tu equipo está *LISTO PARA RETIRAR* en Messina.`,
    `ID: ${item.id} · Fecha de ingreso: ${item.fecha || "—"}`,
    `Sucursal: ${item.sucursal || "—"}`,
    `Equipo: ${item.tipoEquipo || "Equipo"} ${item.marca || ""} ${
      item.modelo || ""
    }`.trim(),
    item.numeroSerie ? `N° de serie: ${item.numeroSerie}` : null,
    item.motivo ? `Motivo: ${item.motivo}` : null,
    "",
    "Recordá traer DNI y este comprobante.",
  ].filter(Boolean);

  const txt = encodeURIComponent(partes.join("\n"));
  return phone
    ? `https://wa.me/${phone}?text=${txt}`
    : `https://wa.me/?text=${txt}`;
}

/** Adaptar respuesta del backend al formato que usa la UI */
function adaptOrden(o) {
  return {
    dbId: o.id_orden, // id real en BD
    id: o.codigo || `ORD-${o.id_orden}`, // visible al usuario
    fecha: formatFromDate(o.fechaIngreso),
    sucursal: o.sucursal?.Nombre || "—",
    cliente: o.clienteNombre || "",
    tel: o.clienteTelefono || null,
    telefono: o.clienteTelefono || null,
    tipoEquipo: o.equipoTipo || "",
    marca: o.marca || "",
    modelo: o.modelo || "",
    numeroSerie: o.n_serie || "",
    motivo: o.fallaReportada || "",
    observaciones: o.observaciones || "",
    estado: o.estado || "Recibido",
    presupuestoTotal:
      typeof o.presupuestoTotal === "number" ? o.presupuestoTotal : null,
  };
}

/* ---------- Página principal ---------- */
export default function Mesa_de_entrada_Entrega() {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const toggleCollapsed = () => setCollapsed((v) => !v);

  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [suc, setSuc] = useState("Todas");
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);

  // cargar datos desde backend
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
        console.error("Error cargando órdenes para entrega:", err);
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

  // filas visibles: solo equipos LISTOS y NO entregados
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || [])
      .filter((r) => (r.estado ?? "Recibido") === "Listo") // solo Listo
      .filter((r) => r.estado !== "Entregado") // por si acaso
      .filter((r) =>
        !s
          ? true
          : [r.id, r.cliente, r.tipoEquipo, r.marca, r.modelo, r.numeroSerie]
              .join(" ")
              .toLowerCase()
              .includes(s)
      )
      .filter((r) => (suc === "Todas" ? true : r.sucursal === suc))
      .sort((a, b) => ((a.fecha || "") < (b.fecha || "") ? 1 : -1));
  }, [items, q, suc]);

  // KPIs simples
  const kpis = useMemo(() => {
    const listos = items.filter((e) => (e.estado ?? "Recibido") === "Listo")
      .length;
    const entregados = items.filter((e) => e.estado === "Entregado").length;
    return { listos, entregados };
  }, [items]);

  const sidebarCounters = useMemo(
    () => ({
      mesa: 0,
      st: 0,
      stock: 0,
      seg: kpis.listos,
      fac: 0,
      aud: 0,
    }),
    [kpis.listos]
  );

  function abrirModal(item) {
    setSelected(item);
    setModalOpen(true);
  }

  function cerrarModal() {
    setModalOpen(false);
    setSelected(null);
  }

  async function confirmarEntrega(item, datosEntrega) {
    try {
      setSavingId(item.dbId);
      // 1) actualizar en backend
      await fetch(`${API_BASE}/ordenes/${item.dbId}/estado`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado: "Entregado",
          receptorEntrega: datosEntrega.receptor,
          dniEntrega: datosEntrega.dni,
          obsEntrega: datosEntrega.obs,
        }),
      });

      // 2) reflejar en estado local
      const actualizados = items.map((it) =>
        it.dbId === item.dbId
          ? {
              ...it,
              estado: "Entregado",
              entrega: {
                ...datosEntrega,
                fecha: nowIso(),
              },
            }
          : it
      );
      setItems(actualizados);
      cerrarModal();
    } catch (err) {
      console.error("Error confirmando entrega:", err);
      alert("No se pudo registrar la entrega en el sistema.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="min-h-dvh bg-gradient-to-br from-[#0b1b2b] via-[#0e2a42] to-[#1b2430] text-white">
      <HeaderGlass
        title="Entrega de equipos"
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
        className="pt-24 pb-6 transition-[margin] duration-300"
        style={{
          marginLeft: collapsed
            ? SIDEBAR_WIDTH.COLLAPSED
            : SIDEBAR_WIDTH.EXPANDED,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Header interno */}
          <div className="card px-4 py-4 flex items-center justify-between bg-white/95">
            <h1 className="text-xl md:text-2xl font-bold text-[#201E1E]">
              Entrega de equipos
            </h1>
            <Link
              to="/mesa-entrada"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm text-[#201E1E] hover:bg-neutral-50"
            >
              <ChevronLeft className="h-4 w-4" /> Volver a Mesa de entrada
            </Link>
          </div>

          {/* KPIs */}
          <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card p-4 flex items-center gap-3 bg-white/95">
              <div className="p-3 rounded-2xl bg-primary/10">
                <PackageCheck className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-primary">
                  Listos para entrega
                </p>
                <p className="text-xl font-semibold text-[#201E1E]">
                  {kpis.listos}
                </p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3 bg-white/95">
              <div className="p-3 rounded-2xl bg-primary/10">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-primary">
                  Entregados
                </p>
                <p className="text-xl font-semibold text-[#201E1E]">
                  {kpis.entregados}
                </p>
              </div>
            </div>
          </section>

          {/* Filtros */}
          <section className="card mt-6 p-4 flex flex-wrap items-center gap-3 bg-white/95">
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

            {loading && (
              <p className="text-xs text-[#4E5A62] ml-auto">
                Cargando órdenes...
              </p>
            )}
          </section>

          {/* Lista de equipos listos */}
          <section className="mt-6 grid grid-cols-1 gap-4">
            {rows.length === 0 ? (
              <div className="card border-dashed p-10 text-center opacity-80 bg-white/95 text-[#4E5A62]">
                {loading
                  ? "Cargando datos..."
                  : "No hay equipos listos para entrega."}
              </div>
            ) : (
              rows.map((r) => (
                <button
                  key={r.dbId}
                  onClick={() => abrirModal(r)}
                  className="text-left"
                >
                  <div className="card p-4 bg-white/95 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="grid h-12 w-12 place-items-center rounded-2xl border text-primary bg-slate-50">
                          <PackageCheck className="h-6 w-6" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base font-semibold text-[#201E1E]">
                            {r.cliente}{" "}
                            <span className="font-normal text-xs text-primary">
                              · {r.id}
                            </span>
                          </p>
                          <p className="text-sm text-[#4E5A62]">
                            {r.tipoEquipo} · {r.marca} {r.modelo} · Serie:{" "}
                            {r.numeroSerie || "—"}
                          </p>
                          <p className="text-xs text-[#4E5A62]">
                            {r.sucursal} ·{" "}
                            <Calendar className="inline h-3.5 w-3.5" />{" "}
                            {r.fecha}
                          </p>
                          {typeof r.presupuestoTotal === "number" && (
                            <p className="text-xs text-[#4E5A62] mt-1">
                              Presupuesto:{" "}
                              <span className="font-semibold">
                                $
                                {r.presupuestoTotal.toLocaleString("es-AR", {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs border-emerald-300 text-emerald-700 bg-emerald-50">
                          ● Listo
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </section>
        </div>
      </main>

      {modalOpen && selected && (
        <EntregaModal
          item={selected}
          onClose={cerrarModal}
          onConfirm={confirmarEntrega}
          savingId={savingId}
        />
      )}
    </div>
  );
}

/* ---------- Ventana flotante de entrega ---------- */
function EntregaModal({ item, onClose, onConfirm, savingId }) {
  const [receptor, setReceptor] = useState("");
  const [dni, setDni] = useState("");
  const [obs, setObs] = useState("");
  const [error, setError] = useState("");

  const puedeWhatsApp = !!normalizePhoneForWa(item.tel ?? item.telefono);

  function handleWhatsApp() {
    const url = buildWaEntregaLink(item);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleConfirmar() {
    if (!receptor.trim() || !dni.trim()) {
      setError("Completá receptor y DNI para registrar la entrega.");
      return;
    }
    setError("");
    onConfirm(item, { receptor, dni, obs });
  }

  const isSaving = savingId === item.dbId;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50">
      <div className="card max-w-3xl w-[90vw] bg-white text-[#201E1E] shadow-xl relative">
        {/* header */}
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#4E5A62]">
              DETALLE DE ENTREGA
            </p>
            <p className="text-lg font-bold">
              {item.cliente}{" "}
              <span className="font-normal text-sm text-[#4E5A62]">
                · {item.id}
              </span>
            </p>
            <p className="text-xs text-[#4E5A62]">
              {item.sucursal} · Ingreso: {item.fecha}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border p-1.5 hover:bg-neutral-100"
            disabled={isSaving}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-5 py-4">
          {/* Detalle equipo */}
          <div className="rounded-2xl border bg-slate-50 px-4 py-3 text-sm">
            <p className="font-semibold mb-1">Equipo</p>
            <p className="text-[#4E5A62]">
              {item.tipoEquipo} · {item.marca} {item.modelo}
            </p>
            <p className="text-[#4E5A62]">
              <span className="font-semibold">Serie:</span>{" "}
              {item.numeroSerie || "—"}
            </p>
            <p className="mt-2 text-xs text-[#4E5A62]">
              <span className="font-semibold">Motivo:</span>{" "}
              {item.motivo || "—"}
            </p>
            <p className="mt-1 text-xs text-[#4E5A62]">
              <span className="font-semibold">Obs. recepción:</span>{" "}
              {item.observaciones || "—"}
            </p>

            {typeof item.presupuestoTotal === "number" && (
              <p className="mt-3 text-sm">
                <span className="font-semibold">Presupuesto aprobado:</span>{" "}
                $
                {item.presupuestoTotal.toLocaleString("es-AR", {
                  minimumFractionDigits: 2,
                })}
              </p>
            )}
          </div>

          {/* Form entrega */}
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Receptor
              </label>
              <input
                value={receptor}
                onChange={(e) => setReceptor(e.target.value)}
                className="input h-9 w-full"
                placeholder="Nombre y apellido"
                disabled={isSaving}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">DNI</label>
              <input
                value={dni}
                onChange={(e) => setDni(e.target.value)}
                className="input h-9 w-full"
                placeholder="Documento del receptor"
                disabled={isSaving}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Observaciones
              </label>
              <textarea
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                rows={3}
                className="input w-full"
                placeholder="Aclaraciones, accesorios retirados, etc."
                disabled={isSaving}
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                {error}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmar}
                className="inline-flex items-center gap-2 rounded-xl bg-[#005598] px-4 py-2 text-sm font-medium text-white hover:bg-[#00457a] disabled:opacity-50"
                disabled={isSaving}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isSaving ? "Guardando..." : "Confirmar entrega"}
              </button>
              <button
                type="button"
                onClick={handleWhatsApp}
                disabled={!puedeWhatsApp || isSaving}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium text-[#201E1E] hover:bg-neutral-100 disabled:opacity-50"
                title={
                  puedeWhatsApp
                    ? "Enviar aviso por WhatsApp"
                    : "Cargá un teléfono válido en el ingreso"
                }
              >
                <MessageSquare className="h-4 w-4" />
                Avisar por WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* footer chiquito */}
        <div className="border-t px-5 py-2 text-[11px] text-[#4E5A62] flex justify-between">
          <span>Este registro no reemplaza la factura.</span>
          <span>Messina · Gestión Interna</span>
        </div>
      </div>
    </div>
  );
}
