import { createContext, useState, useEffect } from "react";

export const CarritoContext = createContext();

export const CarritoProvider = ({ children }) => {
  const [carrito, setCarrito] = useState([]);
  const token = localStorage.getItem("token");

  const obtenerCarrito = async () => {
    if (!token) return;

    const response = await fetch("http://localhost:8000/api/carrito", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    setCarrito(data.items || []);
  };

  const agregarAlCarrito = async (id_producto, cantidad = 1) => {
    await fetch("http://localhost:8000/api/carrito/agregar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id_producto, cantidad }),
    });

    obtenerCarrito(); // refrescar carrito
  };

  useEffect(() => {
    obtenerCarrito();
  }, []);

  return (
    <CarritoContext.Provider value={{ carrito, agregarAlCarrito }}>
      {children}
    </CarritoContext.Provider>
  );
};
