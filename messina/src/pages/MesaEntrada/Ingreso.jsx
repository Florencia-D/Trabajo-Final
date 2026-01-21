// src/pages/mesa-entrada/Ingreso.jsx 
import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  Inbox,
  Save,
  CheckCircle2,
  Copy,
  Phone,
  UserRound,
  MapPin,
  Hash,
  Mail,            // 👈 NUEVO
} from "lucide-react";
import { motion } from "framer-motion";
import Sidebar from "../../components/Sidebar";
import {
  SIDEBAR_WIDTH,
  STORAGE_KEYS,
  EMPRESA_NOMBRE,
} from "../../constants/ui";
import Field from "../../components/Field";

// === BACKEND API ===
const API_BASE = "http://localhost:4000/api/servicio";

// === Constantes UI ===
const SUCURSALES = ["Sucursal Tucuman", "Sucursal Termas"];
const TIPOS_EQUIPO = [
  "registradora fiscal",
  "impresora fiscal",
  "comandera",
  "contadora de billetes",
  "balanza",
  "calculadora",
  "PC",
  "otro",
];
const ESTADOS = ["Recibido", "En diagnóstico", "Listo", "Entregado"];

// === Helpers ===
const nowIso = () => {
  const d = new Date(),
    p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
};

const escapeHTML = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const normalizePhoneForWa = (raw) => {
  if (!raw) return null;
  let d = String(raw).replace(/[^0-9]/g, "");
  if (d.startsWith("549")) return d;
  if (d.startsWith("54")) return d.replace(/^54/, "549");
  if (d.startsWith("0")) d = d.slice(1);
  return `549${d}`;
};

const buildWaLink = (item) => {
  const lines = [
    `Hola ${item.cliente}, te escribimos de ${EMPRESA_NOMBRE}.`,
    `Registramos tu ingreso ${item.id}.`,
    `Fecha: ${item.fecha} — Sucursal: ${item.sucursal}`,
    `Equipo: ${item.tipoEquipo} ${item.marca || ""} ${
      item.modelo || ""
    }`.trim(),
    `N° de serie: ${item.numeroSerie || "—"}`,
    `Motivo: ${item.motivo || "—"}`,
    item.observaciones ? `Observaciones: ${item.observaciones}` : null,
    "",
    `Estado inicial: ${item.estado}`,
    "Gracias por tu confianza.",
  ].filter(Boolean);
  const txt = encodeURIComponent(lines.join("\n"));
  const phone = normalizePhoneForWa(item.tel);
  return phone
    ? `https://wa.me/${phone}?text=${txt}`
    : `https://wa.me/?text=${txt}`;
};

const printComprobante = (item) => {
  const html = `<!doctype html><html><head><meta charset="utf-8" />
  <title>Comprobante ${escapeHTML(item.id)}</title>
  <style>
    body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Ubuntu,Cantarell,Noto Sans; padding:24px; background:#fff}
    .wrap{max-width:720px;margin:auto;border:1px solid #ddd;padding:24px;border-radius:16px}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px}
    .field{border:1px solid #eee;padding:10px;border-radius:10px}
    .label{font-size:11px;color:#666}
    .value{font-size:14px}
    .footer{margin-top:16px;display:flex;justify-content:space-between;color:#555}
    @media print{body{padding:0}.wrap{border:none}}
  </style></head><body>
  <div class="wrap">
    <h1>${escapeHTML(EMPRESA_NOMBRE)}</h1>
    <p>Comprobante de ingreso</p>
    <p><strong>ID:</strong> ${escapeHTML(item.id)}<br/>
    <strong>Fecha:</strong> ${escapeHTML(item.fecha)}<br/>
    <strong>Sucursal:</strong> ${escapeHTML(item.sucursal)}</p>
    <div class="grid">
      <div class="field"><div class="label">Cliente</div><div class="value">${escapeHTML(
        item.cliente
      )}</div></div>
      <div class="field"><div class="label">Teléfono</div><div class="value">${escapeHTML(
        item.tel || "—"
      )}</div></div>
      <div class="field"><div class="label">Email</div><div class="value">${escapeHTML(
        item.email || "—"
      )}</div></div>
      <div class="field"><div class="label">Domicilio</div><div class="value">${escapeHTML(
        item.domicilio || "—"
      )}</div></div>
      <div class="field"><div class="label">Estado</div><div class="value">${escapeHTML(
        item.estado
      )}</div></div>
      <div class="field"><div class="label">Tipo</div><div class="value">${escapeHTML(
        item.tipoEquipo
      )}</div></div>
      <div class="field"><div class="label">Marca</div><div class="value">${escapeHTML(
        item.marca || "—"
      )}</div></div>
      <div class="field"><div class="label">Modelo</div><div class="value">${escapeHTML(
        item.modelo || "—"
      )}</div></div>
      <div class="field"><div class="label">N° de serie</div><div class="value">${escapeHTML(
        item.numeroSerie || "—"
      )}</div></div>
    </div>
    <p><strong>Motivo:</strong><br/>${escapeHTML(item.motivo || "—").replace(
      /\n/g,
      "<br>"
    )}</p>
    <p><strong>Observaciones:</strong><br/>${escapeHTML(
      item.observaciones || "—"
    ).replace(/\n/g, "<br>")}</p>
    <div class="footer"><span>Este comprobante no es válido como factura.</span><span>QR/Sticker</span></div>
  </div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`.trim();

  const w = window.open("", "_blank", "noopener,noreferrer");
  if (!w)
    return alert(
      "Bloqueado por el navegador. Permití ventanas emergentes para imprimir."
    );
  w.document.open();
  w.document.write(html);
  w.document.close();
};

export default function Mesa_de_entrada_Ingreso() {
  // sidebar
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === "1"
  );
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.SIDEBAR_COLLAPSED,
        collapsed ? "1" : "0"
      );
    } catch {
      /* empty */
    }
  }, [collapsed]);

  // store mesa (local)
  const [items, setItems] = useState([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MESA_ITEMS);
      setItems(raw ? JSON.parse(raw) : []);
    } catch {
      setItems([]);
    }
  }, []);

  // form
  const initial = {
    sucursal: SUCURSALES[0],
    cliente: "",
    tel: "",
    email: "",          // 👈 NUEVO CAMPO
    domicilio: "",
    tipoEquipo: TIPOS_EQUIPO[0],
    marca: "",
    modelo: "",
    numeroSerie: "",
    motivo: "",
    observaciones: "",
    estado: ESTADOS[0],
    fecha: nowIso(),
  };

  const [form, setForm] = useState(() => {
    try {
      return {
        ...initial,
        ...(JSON.parse(localStorage.getItem(STORAGE_KEYS.MESA_DRAFT)) || {}),
      };
    } catch {
      return initial;
    }
  });

  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [savingBackend, setSavingBackend] = useState(false);

  // ID último real generado por la DB
  const [currId, setCurrId] = useState("—");

  useEffect(() => {
    if (items[0]?.id) {
      setCurrId(items[0].id);
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MESA_DRAFT, JSON.stringify(form));
    } catch {
      /* empty */
    }
  }, [form]);

  const setVal = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));
  const updateField = (key) => (e) => setVal(key, e.target.value);

  const serieExiste = useMemo(() => {
    const s = (form.numeroSerie || "").trim();
    if (!s) return false;
    return items.some(
      (it) => (it.numeroSerie || "").trim().toLowerCase() === s.toLowerCase()
    );
  }, [items, form.numeroSerie]);

  const validate = () => {
    const e = {};
    if (!form.sucursal) e.sucursal = "Seleccioná una sucursal";
    if (!form.cliente.trim()) e.cliente = "Ingresá el nombre del cliente";
    if (!form.tipoEquipo) e.tipoEquipo = "Seleccioná el tipo de equipo";
    if (!form.motivo.trim()) e.motivo = "Ingresá el motivo de ingreso";

    if (
      form.tel &&
      !/^(\+?54)?\s*9?\s*\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}$/.test(
        form.tel.replace(/\./g, "")
      )
    ) {
      e.tel = "Formato de teléfono no válido (AR)";
    }

    if (
      form.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      e.email = "Email no válido";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Mapa sucursal -> id de BD (Prisma)
  const sucursalToId = (nombre) => {
    if (nombre === "Sucursal Tucuman") return 1;
    if (nombre === "Sucursal Termas") return 2;
    return null;
  };

  const onSubmit = async (ev) => {
    ev?.preventDefault?.();
    if (!validate()) return;

    setSavingBackend(true);

    let ordenCreada = null;

    try {
      const res = await fetch(`${API_BASE}/ordenes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clienteNombre: form.cliente,
          clienteTelefono: form.tel || null,
          clienteEmail: form.email || null,  // 👈 GUARDAMOS EMAIL
          equipoTipo: form.tipoEquipo || null,
          marca: form.marca || null,
          modelo: form.modelo || null,
          n_serie: form.numeroSerie || null,
          fallaReportada: form.motivo || null,
          prioridad: "Media",
          sucursalId: sucursalToId(form.sucursal),
        }),
      });

      if (!res.ok) {
        console.error("Error al crear orden:", await res.text());
        alert("No se pudo crear la orden en el servidor.");
        return;
      }

      ordenCreada = await res.json();
    } catch (err) {
      console.error("Error al enviar al backend:", err);
      alert("Ocurrió un error al conectar con el servidor.");
      return;
    } finally {
      setSavingBackend(false);
    }

    const codigoReal =
      ordenCreada.codigo ||
      `ST-${String(ordenCreada.id_orden || "").padStart(4, "0")}`;

    const ingreso = {
      ...form,
      id: codigoReal,
      dbId: ordenCreada.id_orden,
      estado: ESTADOS[0],
      fecha: nowIso(),
    };

    const nuevos = [ingreso, ...items];
    try {
      localStorage.setItem(STORAGE_KEYS.MESA_ITEMS, JSON.stringify(nuevos));
      localStorage.removeItem(STORAGE_KEYS.MESA_DRAFT);
      window.dispatchEvent(new Event("mesa:update"));
    } catch {
      /* empty */
    }

    setItems(nuevos);
    setSaved(true);
    setCurrId(codigoReal);
    setForm(initial);
    setTimeout(() => setSaved(false), 3000);
  };

  const last = items[0];

  // 👉 enviar email de ingreso (usa backend)
  const onEnviarEmail = async (item) => {
    if (!item.email) {
      alert("Este ingreso no tiene email cargado.");
      return;
    }
    if (!item.dbId) {
      alert("Esta orden no está vinculada con la base de datos.");
      return;
    }
    try {
      const res = await fetch(
        `${API_BASE}/ordenes/${item.dbId}/enviar-email`,
        { method: "POST" }
      );
      if (!res.ok) {
        console.error("Error al enviar email:", await res.text());
        alert("No se pudo enviar el correo.");
        return;
      }
      alert("Correo enviado correctamente.");
    } catch (err) {
      console.error("Error al enviar email:", err);
      alert("Ocurrió un error al intentar enviar el correo.");
    }
  };

  // atajos: Ctrl+Enter (guardar) / Alt+W (WA)
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        onSubmit({ preventDefault() {} });
      }
      if (e.altKey && (e.key === "w" || e.key === "W")) {
        if (last)
          window.open(buildWaLink(last), "_blank", "noopener,noreferrer");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-dvh body-dash text-textc">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <main
        className={`pt-24 pb-6 transition-[margin] ${
          collapsed
            ? `ml-[${SIDEBAR_WIDTH.COLLAPSED}px]`
            : `ml-[${SIDEBAR_WIDTH.EXPANDED}px]`
        }`}
      >
        <div className="mx-auto max-w-[min(1280px,92vw)] px-4 sm:px-6 py-6">
          {/* Encabezado interno */}
          <div className="card bg-surface border-borderc px-5 py-4 shadow-soft">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl border border-borderc bg-white/5 text-primary">
                  <Inbox className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-bold text-primary">
                    Ingreso de equipos
                  </h1>
                  <p className="text-xs text-mutedc">
                    ID último generado:{" "}
                    <span className="font-mono text-textc">{currId}</span>
                  </p>
                </div>
              </div>
              <a
                href="#/mesa-entrada"
                className="hidden sm:inline-flex items-center gap-2 rounded-xl border-2 border-borderc px-3 py-2 text-sm text-textc hover:bg-white/5"
              >
                <ChevronLeft className="h-4 w-4" /> Volver
              </a>
            </div>
          </div>

          {/* Formulario */}
          <form
            onSubmit={onSubmit}
            className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4"
            autoComplete="off"
          >
            <div className="card bg-surface border-borderc p-4 space-y-3">
              <Field label="Sucursal" error={errors.sucursal}>
                <select
                  value={form.sucursal}
                  onChange={updateField("sucursal")}
                  className="input h-10 bg-white/5 border-borderc text-textc"
                >
                  {SUCURSALES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Nombre cliente" error={errors.cliente}>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-mutedc" />
                  <input
                    value={form.cliente}
                    onChange={updateField("cliente")}
                    onBlur={validate}
                    className="input pl-8 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                    placeholder="Ej: Messina SRL"
                  />
                </div>
              </Field>

              <Field
                label="Teléfono"
                error={errors.tel}
                hint="Opcional · Ctrl+Enter para guardar"
              >
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-mutedc" />
                  <input
                    value={form.tel}
                    onChange={updateField("tel")}
                    onBlur={validate}
                    className="input pl-8 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                    placeholder="+54 9 ..."
                    inputMode="tel"
                  />
                </div>
              </Field>

              <Field label="Email" error={errors.email}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-mutedc" />
                  <input
                    value={form.email}
                    onChange={updateField("email")}
                    onBlur={validate}
                    className="input pl-8 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                    placeholder="cliente@ejemplo.com"
                    inputMode="email"
                  />
                </div>
              </Field>

              <Field label="Domicilio">
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-mutedc" />
                  <input
                    value={form.domicilio}
                    onChange={updateField("domicilio")}
                    className="input pl-8 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                    placeholder="Calle y número"
                  />
                </div>
              </Field>
            </div>

            <div className="card bg-surface border-borderc p-4 space-y-3">
              <Field label="Tipo de equipo" error={errors.tipoEquipo}>
                <select
                  value={form.tipoEquipo}
                  onChange={updateField("tipoEquipo")}
                  onBlur={validate}
                  className="input h-10 bg-white/5 border-borderc text-textc"
                >
                  {TIPOS_EQUIPO.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Marca">
                <input
                  value={form.marca}
                  onChange={updateField("marca")}
                  className="input bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                  placeholder="Ej: Hasar"
                />
              </Field>

              <Field label="Modelo">
                <input
                  value={form.modelo}
                  onChange={updateField("modelo")}
                  className="input bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                  placeholder="Ej: 715"
                />
              </Field>

              <Field
                label="Número de serie"
                hint={
                  serieExiste
                    ? "Ya existe un ingreso con ese N° de serie"
                    : undefined
                }
                error={serieExiste ? "Verificá duplicados" : undefined}
              >
                <div className="relative">
                  <Hash className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-mutedc" />
                  <input
                    value={form.numeroSerie}
                    onChange={updateField("numeroSerie")}
                    className="input pl-8 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                    placeholder="Ej: H715-AX92"
                  />
                </div>
              </Field>
            </div>

            <div className="card bg-surface border-borderc p-4 space-y-3 lg:col-span-2">
              <Field
                label="Motivo de ingreso"
                error={errors.motivo}
                hint={`${form.motivo.length}/500`}
              >
                <textarea
                  value={form.motivo}
                  onChange={(e) =>
                    setVal("motivo", e.target.value.slice(0, 500))
                  }
                  onBlur={validate}
                  className="input min-h-24 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                  placeholder="Describí el problema..."
                />
              </Field>

              <Field
                label="Observaciones"
                hint={`${form.observaciones.length}/500`}
              >
                <textarea
                  value={form.observaciones}
                  onChange={(e) =>
                    setVal("observaciones", e.target.value.slice(0, 500))
                  }
                  className="input min-h-24 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
                  placeholder="Cables, accesorios, estado, etc."
                />
              </Field>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="btn-primary"
                  aria-label="Guardar ingreso (Ctrl+Enter)"
                  disabled={savingBackend}
                >
                  <span className="inline-flex items-center gap-2">
                    <Save className="h-5 w-5" />{" "}
                    {savingBackend ? "Guardando..." : "Guardar ingreso"}
                  </span>
                </button>
                {saved && (
                  <span className="inline-flex items-center gap-2 text-primary">
                    <CheckCircle2 className="h-5 w-5" /> Ingreso registrado
                  </span>
                )}
              </div>
            </div>
          </form>

          {/* Último ingreso */}
          {last && (
            <motion.div
              whileHover={{ y: -2 }}
              className="mt-6 card bg-surface border-borderc p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-14 place-items-center rounded-2xl border border-borderc bg-white/5 text-primary">
                    <Inbox className="h-7 w-7" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-primary">
                      Último ingreso: {last.id} — {last.cliente}
                    </p>
                    <p className="text-sm text-mutedc">
                      {last.tipoEquipo} · {last.marca} {last.modelo} · Serie:{" "}
                      {last.numeroSerie || "—"}
                    </p>
                    <p className="text-xs text-mutedc">
                      {last.sucursal} · {last.fecha}
                    </p>
                    {last.email && (
                      <p className="text-xs text-mutedc">
                        Email: {last.email}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => printComprobante(last)}
                    className="input py-1 bg-white/5 border-borderc text-textc hover:bg-white/10"
                  >
                    Imprimir PDF
                  </button>
                  <button
                    onClick={() =>
                      window.open(
                        buildWaLink(last),
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                    className="input py-1 bg-white/5 border-borderc text-textc hover:bg-white/10 disabled:opacity-50"
                    disabled={!normalizePhoneForWa(last.tel)}
                    title={
                      normalizePhoneForWa(last.tel)
                        ? "Alt+W"
                        : "Cargá un teléfono para WhatsApp"
                    }
                  >
                    Enviar WhatsApp
                  </button>
                  <button
                    onClick={() => onEnviarEmail(last)}
                    className="input py-1 bg-white/5 border-borderc text-textc hover:bg-white/10 inline-flex items-center gap-2 disabled:opacity-50"
                    disabled={!last.email}
                    title={
                      last.email
                        ? "Enviar comprobante al email del cliente"
                        : "Cargá un email para esta orden"
                    }
                  >
                    <Mail className="h-4 w-4" /> Enviar email
                  </button>
                  <button
                    onClick={() => {
                      const text = [
                        `Ingreso ${last.id} (${last.fecha})`,
                        `Cliente: ${last.cliente}`,
                        `Sucursal: ${last.sucursal}`,
                        `Equipo: ${last.tipoEquipo} ${last.marca || ""} ${
                          last.modelo || ""
                        }`.trim(),
                        `Serie: ${last.numeroSerie || "—"}`,
                        `Motivo: ${last.motivo || "—"}`,
                        `Obs: ${last.observaciones || "—"}`,
                      ].join("\n");
                      navigator.clipboard?.writeText(text);
                    }}
                    className="input py-1 bg-white/5 border-borderc text-textc hover:bg-white/10 inline-flex items-center gap-2"
                  >
                    <Copy className="h-4 w-4" /> Copiar
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
