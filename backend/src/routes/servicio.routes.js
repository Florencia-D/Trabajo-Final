import { Router } from "express";
import {
  listarOrdenes,
  obtenerOrdenPorId,
  crearOrden,
  actualizarOrden,
  cambiarEstado,
  listarComentarios,
  agregarComentario,
  enviarComprobanteEmail,   // 👈 NUEVO
} from "../controllers/servicio.controller.js";

const router = Router();

// Órdenes
router.get("/ordenes", listarOrdenes);
router.get("/ordenes/:id", obtenerOrdenPorId);
router.post("/ordenes", crearOrden);
router.put("/ordenes/:id", actualizarOrden);
router.patch("/ordenes/:id/estado", cambiarEstado);

// Comentarios / historial
router.get("/ordenes/:id/comentarios", listarComentarios);
router.post("/ordenes/:id/comentarios", agregarComentario);

// Enviar comprobante por email (para el botón del último ingreso)
router.post("/ordenes/:id/enviar-email", enviarComprobanteEmail);

export default router;
