

// src/middleware/authMiddleware.js
import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  // Obtenemos el token del header Authorization
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Acceso denegado. Token no proporcionado." });
  }

  try {
    // Verificamos el token
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Guardamos la info útil del usuario en req.user
    req.user = {
      id: payload.id_usuario,   // ID del usuario para carrito y otras operaciones
      nombre: payload.Nombre,
      email: payload.Email,
      role: payload.rol,
    };

    next(); // Pasamos al siguiente middleware o controlador
  } catch (error) {
    res.status(400).json({ message: "Token inválido." });
  }
};
