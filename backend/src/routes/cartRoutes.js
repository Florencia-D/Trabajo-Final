import express from "express";
import { verifyToken } from "../middleware/auth.js";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
} from "../controllers/cartController.js";

const router = express.Router();

router.get("/", verifyToken, getCart); // Obtener carrito del usuario
router.post("/", verifyToken, addToCart); // Agregar producto
router.patch("/", verifyToken, updateCartItem); // Modificar cantidad
router.delete("/:id_detallecarrito", verifyToken, removeCartItem); // Eliminar item
router.delete("/", verifyToken, clearCart); // Vaciar carrito

export default router;
