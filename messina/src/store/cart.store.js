// import { create } from "zustand";

// export const useCart = create((set) => ({
//   items: [],

//   // Agregar productos (suma cantidades si ya existe)
//   add: (product) =>
//     set((state) => {
//       const qty = product.quantity || 1;
//       const existing = state.items.find((item) => item.id === product.id);

//       if (existing) {
//         return {
//           items: state.items.map((item) =>
//             item.id === product.id
//               ? { ...item, quantity: (item.quantity || 1) + qty }
//               : item
//           ),
//         };
//       }

//       return {
//         items: [...state.items, { ...product, quantity: qty }],
//       };
//     }),

//   // Aumentar cantidad desde el carrito
//   increment: (id) =>
//     set((state) => ({
//       items: state.items.map((item) =>
//         item.id === id
//           ? { ...item, quantity: (item.quantity || 1) + 1 }
//           : item
//       ),
//     })),

//   // Disminuir cantidad (si llega a 0, se elimina)
//   decrement: (id) =>
//     set((state) => {
//       const updated = state.items
//         .map((item) =>
//           item.id === id
//             ? { ...item, quantity: (item.quantity || 1) - 1 }
//             : item
//         )
//         .filter((item) => (item.quantity || 0) > 0);

//       return { items: updated };
//     }),

//   remove: (id) =>
//     set((state) => ({
//       items: state.items.filter((item) => item.id !== id),
//     })),

//   clear: () => set({ items: [] }),
// }));
import { create } from "zustand";

// Obtener clave dinámica por usuario
const getStorageKey = (userId) => `cart_${userId || "guest"}`;

// Cargar carrito según usuario
const loadFromStorage = (userId) => {
  const key = getStorageKey(userId);
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : [];
};

// Guardar carrito según usuario
const saveToStorage = (userId, items) => {
  const key = getStorageKey(userId);
  localStorage.setItem(key, JSON.stringify(items));
};

export const useCart = create((set, get) => ({
  items: [],      // se carga con loadCart
  userId: null,   // se setea al iniciar sesión

  // Inicializar carrito según usuario activo
  loadCart: (userId) => {
    const items = loadFromStorage(userId);
    set({ items, userId });
  },

  // --- AGREGAR PRODUCTO ---
  add: (product) =>
    set((state) => {
      const qty = product.quantity || 1;
      const existing = state.items.find((item) => item.id === product.id);

      let newItems;
      if (existing) {
        newItems = state.items.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      } else {
        newItems = [...state.items, { ...product, quantity: qty }];
      }

      saveToStorage(state.userId, newItems);
      return { items: newItems };
    }),

  // --- SUMAR ---
  increment: (id) =>
    set((state) => {
      const newItems = state.items.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      );
      saveToStorage(state.userId, newItems);
      return { items: newItems };
    }),

  // --- RESTAR ---
  decrement: (id) =>
    set((state) => {
      const newItems = state.items
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0);

      saveToStorage(state.userId, newItems);
      return { items: newItems };
    }),

  // --- ELIMINAR PRODUCTO ---
  remove: (id) =>
    set((state) => {
      const newItems = state.items.filter((item) => item.id !== id);
      saveToStorage(state.userId, newItems);
      return { items: newItems };
    }),

  // --- LIMPIAR CARRITO ---
  clear: () => {
    const state = get();
    saveToStorage(state.userId, []);
    set({ items: [] });
  },
}));
