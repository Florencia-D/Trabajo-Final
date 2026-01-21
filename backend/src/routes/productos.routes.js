// src/routes/productos.routes.js
import { Router } from "express";
import {
  obtenerProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  borrarProducto,
} from "../controllers/productos.controller.js";

const router = Router();

// /api/productos
router.get("/", obtenerProductos);
router.get("/:id", obtenerProductoPorId);
router.post("/", crearProducto);
router.put("/:id", actualizarProducto);
router.delete("/:id", borrarProducto);

export default router;
