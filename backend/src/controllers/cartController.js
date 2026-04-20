// import db from "../db.js"; // tu conexión a MySQL


// // Agregar producto al carrito
// export const addToCart = async (req, res) => {
//   const userId = req.user.id;
//   const { id_producto, cantidad, precio_unitario } = req.body;

//   try {
//     // Buscar carrito activo
//     let [carrito] = await db.query(
//       `SELECT * FROM Carritos WHERE id_usuario = ? AND Estado='activo'`,
//       [userId]
//     );

//     if (!carrito.length) {
//       const result = await db.query(
//         `INSERT INTO Carritos (id_usuario) VALUES (?)`,
//         [userId]
//       );
//       carrito = [{ id_carrito: result[0].insertId }];
//     }

//     // Verificar si el producto ya está en el carrito
//     const [detalleExistente] = await db.query(
//       `SELECT * FROM Detalles_carritos WHERE id_carrito = ? AND id_producto = ?`,
//       [carrito[0].id_carrito, id_producto]
//     );

//     if (detalleExistente.length) {
//       await db.query(
//         `UPDATE Detalles_carritos SET Cantidad = Cantidad + ? WHERE id_detallecarrito = ?`,
//         [cantidad, detalleExistente[0].id_detallecarrito]
//       );
//     } else {
//       await db.query(
//         `INSERT INTO Detalles_carritos (Cantidad, Precio_unitario, id_carrito, id_producto)
//          VALUES (?, ?, ?, ?)`,
//         [cantidad, precio_unitario, carrito[0].id_carrito, id_producto]
//       );
//     }

//     res.json({ message: "Producto agregado al carrito" });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Error al agregar al carrito" });
//   }
// };

// // Actualizar cantidad
// export const updateCartItem = async (req, res) => {
//   const { id_detallecarrito, cantidad } = req.body;
//   try {
//     await db.query(
//       `UPDATE Detalles_carritos SET Cantidad = ? WHERE id_detallecarrito = ?`,
//       [cantidad, id_detallecarrito]
//     );
//     res.json({ message: "Cantidad actualizada" });
//   } catch (error) {
//     res.status(500).json({ message: "Error al actualizar" });
//   }
// };

// // Eliminar item
// export const removeCartItem = async (req, res) => {
//   const { id_detallecarrito } = req.params;
//   try {
//     await db.query(`DELETE FROM Detalles_carritos WHERE id_detallecarrito = ?`, [id_detallecarrito]);
//     res.json({ message: "Producto eliminado" });
//   } catch (error) {
//     res.status(500).json({ message: "Error al eliminar item" });
//   }
// };

// // Vaciar carrito
// export const clearCart = async (req, res) => {
//   const userId = req.user.id;
//   try {
//     const [carrito] = await db.query(
//       `SELECT * FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'`,
//       [userId]
//     );
//     if (carrito.length) {
//       await db.query(`DELETE FROM Detalles_carritos WHERE id_carrito = ?`, [carrito[0].id_carrito]);
//     }
//     res.json({ message: "Carrito vaciado" });
//   } catch (error) {
//     res.status(500).json({ message: "Error al vaciar carrito" });
//   }
// };


// controllers/carritoController.js

import db from "../config/db.js";

export const obtenerCarrito = async (req, res) => {
  const id_usuario = req.user.id_usuario; // viene del token jwt

  try {
    // 1) Buscar carrito activo
    const [carrito] = await db.query(
      "SELECT * FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'",
      [id_usuario]
    );

    // Si no existe → crearlo
    if (carrito.length === 0) {
      const [nuevo] = await db.query(
        "INSERT INTO Carritos (id_usuario) VALUES (?)",
        [id_usuario]
      );

      return res.json({
        id_carrito: nuevo.insertId,
        Total: 0,
        Estado: "activo",
        items: [],
      });
    }

    const id_carrito = carrito[0].id_carrito;

    // 2) Obtener items del carrito
    const [items] = await db.query(
      `SELECT d.id_producto, d.Cantidad, d.Precio_unitario, p.Nombre, p.Imagen 
       FROM Detalles_carritos d
       JOIN Productos p ON d.id_producto = p.id_producto
       WHERE d.id_carrito = ?`,
      [id_carrito]
    );

    res.json({
      ...carrito[0],
      items,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Error al obtener el carrito" });
  }
};
export const agregarAlCarrito = async (req, res) => {
  const id_usuario = req.user.id_usuario;
  const { id_producto, cantidad } = req.body;

  try {
    // 1) Buscar carrito activo
    const [carrito] = await db.query(
      "SELECT id_carrito FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'",
      [id_usuario]
    );

    let id_carrito;

    // Si no existe, se crea
    if (carrito.length === 0) {
      const [nuevo] = await db.query(
        "INSERT INTO Carritos (id_usuario) VALUES (?)",
        [id_usuario]
      );

      id_carrito = nuevo.insertId;
    } else {
      id_carrito = carrito[0].id_carrito;
    }

    // 2) Buscar si ya existe este producto en el carrito
    const [existe] = await db.query(
      "SELECT Cantidad FROM Detalles_carritos WHERE id_carrito = ? AND id_producto = ?",
      [id_carrito, id_producto]
    );

    if (existe.length > 0) {
      // Ya existe → actualizar cantidad
      await db.query(
        `UPDATE Detalles_carritos 
         SET Cantidad = Cantidad + ? 
         WHERE id_carrito = ? AND id_producto = ?`,
        [cantidad, id_carrito, id_producto]
      );
    } else {
      // No existe → agregar
      const [precio] = await db.query(
        "SELECT Precio FROM Productos WHERE id_producto = ?",
        [id_producto]
      );

      await db.query(
        `INSERT INTO Detalles_carritos 
         (Cantidad, Precio_unitario, id_carrito, id_producto)
         VALUES (?, ?, ?, ?)`,
        [cantidad, precio[0].Precio, id_carrito, id_producto]
      );
    }

    // 3) Actualizar total
    await db.query(
      `UPDATE Carritos c
       JOIN (
          SELECT SUM(Cantidad * Precio_unitario) AS total
          FROM Detalles_carritos
          WHERE id_carrito = ?
       ) d
       SET c.Total = d.total
       WHERE c.id_carrito = ?`,
      [id_carrito, id_carrito]
    );

    res.json({ msg: "Producto agregado al carrito" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Error al agregar producto" });
  }
};
export const eliminarProducto = async (req, res) => {
  const id_usuario = req.user.id_usuario;
  const id_producto = req.params.id_producto;

  try {
    const [carrito] = await db.query(
      "SELECT id_carrito FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'",
      [id_usuario]
    );

    if (carrito.length === 0)
      return res.status(400).json({ msg: "No hay carrito activo" });

    const id_carrito = carrito[0].id_carrito;

    await db.query(
      "DELETE FROM Detalles_carritos WHERE id_carrito = ? AND id_producto = ?",
      [id_carrito, id_producto]
    );

    // recalcular total
    await db.query(
      `UPDATE Carritos c
       JOIN (
          SELECT COALESCE(SUM(Cantidad * Precio_unitario), 0) AS total
          FROM Detalles_carritos
          WHERE id_carrito = ?
       ) d
       SET c.Total = d.total
       WHERE c.id_carrito = ?`,
      [id_carrito, id_carrito]
    );

    res.json({ msg: "Producto eliminado" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ msg: "Error al eliminar producto" });
  }
};
// routes/carritoRoutes.js

import express from "express";
import { agregarAlCarrito, obtenerCarrito, eliminarProducto } from "../controllers/carritoController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, obtenerCarrito);
router.post("/agregar", authMiddleware, agregarAlCarrito);
router.delete("/eliminar/:id_producto", authMiddleware, eliminarProducto);

export default router;
