// src/controllers/servicio.controller.js
import { PrismaClient } from "@prisma/client";
import { enviarEmailIngreso } from "../services/email.service.js";

const prisma = new PrismaClient();

// =================== LISTAR ORDENES ===================
export const listarOrdenes = async (req, res) => {
  try {
    const ordenes = await prisma.ordenServicio.findMany({
      orderBy: { fechaIngreso: "desc" },
      include: { sucursal: true },
    });
    res.json(ordenes);
  } catch (error) {
    console.error("Error al listar órdenes:", error);
    res.status(500).json({ message: "Error al listar órdenes" });
  }
};

// =================== OBTENER POR ID ===================
export const obtenerOrdenPorId = async (req, res) => {
  const id = Number(req.params.id) || 0;
  try {
    const orden = await prisma.ordenServicio.findUnique({
      where: { id_orden: id },
      include: { sucursal: true, comentarios: true },
    });
    if (!orden) {
      return res.status(404).json({ message: "Orden no encontrada" });
    }
    res.json(orden);
  } catch (error) {
    console.error("Error al obtener orden:", error);
    res.status(500).json({ message: "Error al obtener orden" });
  }
};

// ================ CREAR ORDEN (MESA ENTRADA) =================
export const crearOrden = async (req, res) => {
  try {
    const {
      clienteNombre,
      clienteTelefono,
      clienteEmail,
      equipoTipo,
      marca,
      modelo,
      n_serie,
      fallaReportada,
      prioridad,
      sucursalId,
    } = req.body;

    // Generar código ST-0001, ST-0002, etc.
    const ultimo = await prisma.ordenServicio.findFirst({
      orderBy: { id_orden: "desc" },
    });
    const siguienteNumero = (ultimo?.id_orden || 0) + 1;
    const codigo = `ST-${String(siguienteNumero).padStart(4, "0")}`;

    const orden = await prisma.ordenServicio.create({
      data: {
        codigo,
        clienteNombre,
        clienteTelefono,
        clienteEmail,
        equipoTipo,
        marca,
        modelo,
        n_serie,
        fallaReportada,
        prioridad,
        sucursalId,
        // fechaIngreso, estado y demás se setean con defaults
      },
      include: { sucursal: true },
    });

    // Intentar mandar email (si tiene email)
    try {
      await enviarEmailIngreso(orden);
    } catch (err) {
      console.error("Error al enviar email de ingreso:", err);
      // NO rompo la respuesta, solo lo registro
    }

    return res.status(201).json(orden);
  } catch (error) {
    console.error("Error al crear orden:", error);
    return res.status(500).json({ message: "Error al crear orden" });
  }
};

// =================== ACTUALIZAR ORDEN ===================
export const actualizarOrden = async (req, res) => {
  const id = Number(req.params.id) || 0;
  try {
    const orden = await prisma.ordenServicio.update({
      where: { id_orden: id },
      data: req.body,
    });
    res.json(orden);
  } catch (error) {
    console.error("Error al actualizar orden:", error);
    res.status(500).json({ message: "Error al actualizar orden" });
  }
};

// =================== CAMBIAR ESTADO =====================
export const cambiarEstado = async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { estado } = req.body;
  try {
    const orden = await prisma.ordenServicio.update({
      where: { id_orden: id },
      data: { estado },
    });
    res.json(orden);
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    res.status(500).json({ message: "Error al cambiar estado" });
  }
};

// =================== COMENTARIOS ========================
export const listarComentarios = async (req, res) => {
  const id = Number(req.params.id) || 0;
  try {
    const comentarios = await prisma.ordenComentario.findMany({
      where: { id_orden: id },
      orderBy: { creadoEn: "asc" },
    });
    res.json(comentarios);
  } catch (error) {
    console.error("Error al listar comentarios:", error);
    res.status(500).json({ message: "Error al listar comentarios" });
  }
};

export const agregarComentario = async (req, res) => {
  const id = Number(req.params.id) || 0;
  const { texto, creadoPor } = req.body;
  try {
    const comentario = await prisma.ordenComentario.create({
      data: {
        id_orden: id,
        texto,
        creadoPor: creadoPor || "Sistema",
      },
    });
    res.status(201).json(comentario);
  } catch (error) {
    console.error("Error al agregar comentario:", error);
    res.status(500).json({ message: "Error al agregar comentario" });
  }
};

// ============ ENVIAR COMPROBANTE POR EMAIL (BOTÓN) ==========
export const enviarComprobanteEmail = async (req, res) => {
  const id = Number(req.params.id) || 0;
  try {
    const orden = await prisma.ordenServicio.findUnique({
      where: { id_orden: id },
      include: { sucursal: true },
    });

    if (!orden) {
      return res.status(404).json({ message: "Orden no encontrada" });
    }
    if (!orden.clienteEmail) {
      return res.status(400).json({ message: "La orden no tiene email" });
    }

    await enviarEmailIngreso(orden);

    res.json({ message: "Email enviado correctamente" });
  } catch (error) {
    console.error("Error al enviar comprobante por email:", error);
    res.status(500).json({ message: "Error al enviar email" });
  }
};
