import db from "../db.js"; // tu conexión a MySQL

// Obtener carrito del usuario
// export const getCart = async (req, res) => {
//   const userId = req.user.id;
//   try {
//     const [carrito] = await db.query(
//       `SELECT * FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'`,
//       [userId]
//     );

//     if (!carrito.length) return res.json({ carrito: [] });

//     const [items] = await db.query(
//       `SELECT dc.id_detallecarrito, dc.Cantidad, dc.Precio_unitario, p.Nombre, p.Descripcion
//        FROM Detalles_carritos dc
//        JOIN Productos p ON p.id_producto = dc.id_producto
//        WHERE dc.id_carrito = ?`,
//       [carrito[0].id_carrito]
//     );

//     res.json({ carrito: items });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Error al obtener el carrito" });
//   }
// };


// Agregar producto al carrito
export const addToCart = async (req, res) => {
  const userId = req.user.id;
  const { id_producto, cantidad, precio_unitario } = req.body;

  try {
    // Buscar carrito activo
    let [carrito] = await db.query(
      `SELECT * FROM Carritos WHERE id_usuario = ? AND Estado='activo'`,
      [userId]
    );

    if (!carrito.length) {
      const result = await db.query(
        `INSERT INTO Carritos (id_usuario) VALUES (?)`,
        [userId]
      );
      carrito = [{ id_carrito: result[0].insertId }];
    }

    // Verificar si el producto ya está en el carrito
    const [detalleExistente] = await db.query(
      `SELECT * FROM Detalles_carritos WHERE id_carrito = ? AND id_producto = ?`,
      [carrito[0].id_carrito, id_producto]
    );

    if (detalleExistente.length) {
      await db.query(
        `UPDATE Detalles_carritos SET Cantidad = Cantidad + ? WHERE id_detallecarrito = ?`,
        [cantidad, detalleExistente[0].id_detallecarrito]
      );
    } else {
      await db.query(
        `INSERT INTO Detalles_carritos (Cantidad, Precio_unitario, id_carrito, id_producto)
         VALUES (?, ?, ?, ?)`,
        [cantidad, precio_unitario, carrito[0].id_carrito, id_producto]
      );
    }

    res.json({ message: "Producto agregado al carrito" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al agregar al carrito" });
  }
};

// Actualizar cantidad
export const updateCartItem = async (req, res) => {
  const { id_detallecarrito, cantidad } = req.body;
  try {
    await db.query(
      `UPDATE Detalles_carritos SET Cantidad = ? WHERE id_detallecarrito = ?`,
      [cantidad, id_detallecarrito]
    );
    res.json({ message: "Cantidad actualizada" });
  } catch (error) {
    res.status(500).json({ message: "Error al actualizar" });
  }
};

// Eliminar item
export const removeCartItem = async (req, res) => {
  const { id_detallecarrito } = req.params;
  try {
    await db.query(`DELETE FROM Detalles_carritos WHERE id_detallecarrito = ?`, [id_detallecarrito]);
    res.json({ message: "Producto eliminado" });
  } catch (error) {
    res.status(500).json({ message: "Error al eliminar item" });
  }
};

// Vaciar carrito
export const clearCart = async (req, res) => {
  const userId = req.user.id;
  try {
    const [carrito] = await db.query(
      `SELECT * FROM Carritos WHERE id_usuario = ? AND Estado = 'activo'`,
      [userId]
    );
    if (carrito.length) {
      await db.query(`DELETE FROM Detalles_carritos WHERE id_carrito = ?`, [carrito[0].id_carrito]);
    }
    res.json({ message: "Carrito vaciado" });
  } catch (error) {
    res.status(500).json({ message: "Error al vaciar carrito" });
  }
};
