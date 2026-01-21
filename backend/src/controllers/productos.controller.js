// src/controllers/productos.controller.js
import { prisma } from "../config/prisma.js";

// GET /api/productos
export const obtenerProductos = async (req, res) => {
  try {
    const productos = await prisma.productos.findMany({
      where: { Estado: true },
      orderBy: { id_producto: "asc" },
    });

    res.json(productos);
  } catch (error) {
    console.error("Error al obtener productos:", error);
    res.status(500).json({ message: "Error al obtener productos" });
  }
};

// GET /api/productos/:id
export const obtenerProductoPorId = async (req, res) => {
  const { id } = req.params;

  try {
    const producto = await prisma.productos.findUnique({
      where: { id_producto: Number(id) },
    });

    if (!producto || !producto.Estado) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    res.json(producto);
  } catch (error) {
    console.error("Error al obtener producto:", error);
    res.status(500).json({ message: "Error al obtener producto" });
  }
};

// POST /api/productos
export const crearProducto = async (req, res) => {
  try {
    const {
      Nombre_producto,
      Descripcion,
      Marca,
      Modelo,
      Imagen,
      N_serie,
      Precio,
      id_categoria,
      id_stock,
    } = req.body;

    if (!Nombre_producto || !Precio) {
      return res
        .status(400)
        .json({ message: "Nombre_producto y Precio son obligatorios" });
    }

    const nuevo = await prisma.productos.create({
      data: {
        Nombre_producto,
        Descripcion: Descripcion || null,
        Marca: Marca || null,
        Modelo: Modelo || null,
        Imagen: Imagen || null,
        N_serie: N_serie || null,
        Precio: Number(Precio),
        Estado: true,
        id_categoria: id_categoria ? Number(id_categoria) : null,
        id_stock: id_stock ? Number(id_stock) : null,
      },
    });

    res.status(201).json(nuevo);
  } catch (error) {
    console.error("Error al crear producto:", error);
    res.status(500).json({ message: "Error al crear producto" });
  }
};

// PUT /api/productos/:id
export const actualizarProducto = async (req, res) => {
  const { id } = req.params;
  const {
    Nombre_producto,
    Descripcion,
    Marca,
    Modelo,
    Imagen,
    N_serie,
    Estado,
    Precio,
    id_categoria,
    id_stock,
  } = req.body;

  try {
    const existe = await prisma.productos.findUnique({
      where: { id_producto: Number(id) },
    });

    if (!existe) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    const actualizado = await prisma.productos.update({
      where: { id_producto: Number(id) },
      data: {
        Nombre_producto:
          Nombre_producto !== undefined
            ? Nombre_producto
            : existe.Nombre_producto,
        Descripcion:
          Descripcion !== undefined ? Descripcion : existe.Descripcion,
        Marca: Marca !== undefined ? Marca : existe.Marca,
        Modelo: Modelo !== undefined ? Modelo : existe.Modelo,
        Imagen: Imagen !== undefined ? Imagen : existe.Imagen,
        N_serie: N_serie !== undefined ? N_serie : existe.N_serie,
        Estado: Estado !== undefined ? Estado : existe.Estado,
        Precio: Precio !== undefined ? Number(Precio) : existe.Precio,
        id_categoria:
          id_categoria !== undefined
            ? id_categoria
              ? Number(id_categoria)
              : null
            : existe.id_categoria,
        id_stock:
          id_stock !== undefined ? (id_stock ? Number(id_stock) : null) : existe.id_stock,
      },
    });

    res.json(actualizado);
  } catch (error) {
    console.error("Error al actualizar producto:", error);
    res.status(500).json({ message: "Error al actualizar producto" });
  }
};

// DELETE lógico /api/productos/:id
export const borrarProducto = async (req, res) => {
  const { id } = req.params;

  try {
    const existe = await prisma.productos.findUnique({
      where: { id_producto: Number(id) },
    });

    if (!existe) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }

    await prisma.productos.update({
      where: { id_producto: Number(id) },
      data: { Estado: false },
    });

    res.json({ message: "Producto desactivado correctamente" });
  } catch (error) {
    console.error("Error al borrar producto:", error);
    res.status(500).json({ message: "Error al borrar producto" });
  }
};
