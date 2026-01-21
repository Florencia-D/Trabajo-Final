import { useEffect, useMemo, useState } from "react";
import { Filter, PackageSearch } from "lucide-react";
import { useCart } from "../../store/cart.store.js";
import ProductCard from "../ProductCard.jsx";
import { mockCategories } from "../../data/products.js";
import { useLocation } from "react-router-dom";

const API_URL = "http://localhost:8000/api/productos";

const normalizeImg = (raw) => {
  if (!raw) return "";
  const s = String(raw).trim();
  if (s.startsWith("http")) return s;
  return s.startsWith("/") ? s : `/${s}`;
};

export default function MainProductos() {
  const { add } = useCart();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [categories] = useState(mockCategories);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Detectar categoría desde URL una sola vez
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const catName = params.get("categoria");

    if (!catName) return;

    const found = categories.find(
      (c) => c.name.toLowerCase() === catName.toLowerCase()
    );

    if (found) {
      setSelectedCategoryId(Number(found.id));
    }
  }, [location.search, categories]);

  //  Traer productos del backend (solo una vez)
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(API_URL);
        if (!res.ok) throw new Error("No se pudieron cargar los productos.");

        const data = await res.json();
        const list = Array.isArray(data)
          ? data
          : data.productos ?? data.products ?? [];

        const normalized = list.map((p) => ({
          id: Number(p.id_producto ?? p.id ?? p.ID ?? 0),
          name: p.nombre ?? p.Nombre_producto ?? p.name ?? "",
          brand: p.marca ?? p.Marca ?? p.brand ?? "",
          model: p.modelo ?? p.Modelo ?? p.model ?? "",
          sku: p.sku ?? p.N_serie ?? "",
          img: normalizeImg(p.imagen ?? p.Imagen ?? p.img ?? ""),
          price: Number(p.precio ?? p.Precio ?? p.price ?? 0),
          desc: p.descripcion ?? p.Descripcion ?? p.desc ?? "",
          categoryId: Number(p.id_categoria ?? p.categoryId ?? null),
        }));

        setProducts(normalized);
      } catch (err) {
        console.error(err);
        setError(err.message || "Error al cargar productos.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Filtro combinado (búsqueda + categoría)
  const filtered = useMemo(() => {
    const q = search.toLowerCase();

    return products.filter((p) => {
      const matchesText =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.model?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategoryId === null || p.categoryId === selectedCategoryId;

      return matchesText && matchesCategory;
    });
  }, [search, products, selectedCategoryId]);

  const currentCategory = useMemo(() => {
    if (selectedCategoryId === null) return null;
    return categories.find(
      (c) => Number(c.id) === Number(selectedCategoryId)
    );
  }, [selectedCategoryId, categories]);

  
  // UI STATES
 

  if (loading) {
    return (
      <div className="bg-[#F4F5F7] min-h-[calc(100vh-96px)]">
        <main className="max-w-6xl mx-auto px-4 py-10 space-y-8">
          <HeaderProductos currentCategory={currentCategory} />
          <section className="grid grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-gray-200 animate-pulse h-48" />
            ))}
          </section>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#F4F5F7] min-h-[calc(100vh-96px)]">
        <main className="max-w-6xl mx-auto px-4 py-10 space-y-6">
          <HeaderProductos currentCategory={currentCategory} />
          <section className="bg-red-50 border-red-200 text-red-800 rounded-xl p-4 text-center">
            {error}
          </section>
        </main>
      </div>
    );
  }

  
  // RENDER PRINCIPAL
  

  return (
    <div className="bg-[#F4F5F7] min-h-[calc(100vh-96px)]">
      <main className="max-w-6xl mx-auto px-4 py-10 space-y-8">
        <HeaderProductos currentCategory={currentCategory} />

        {/* FILTROS */}
        <section className="bg-white rounded-2xl shadow-sm border border-[#E2E4EA] p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm text-[#4E5A62]">
            <Filter className="w-4 h-4" />
            <span className="font-semibold uppercase tracking-widest">
              Filtrar por categoría
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="flex gap-2 pb-1 min-w-max">
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className={`px-4 py-2 rounded-full text-sm border transition-all ${
                  selectedCategoryId === null
                    ? "bg-[#005598] text-white border-[#005598]"
                    : "bg-white text-[#4E5A62] border-[#D1D5DB]"
                }`}
              >
                Todos
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(Number(cat.id))}
                  className={`px-4 py-2 rounded-full text-sm border transition-all ${
                    Number(selectedCategoryId) === Number(cat.id)
                      ? "bg-[#DF5438] text-white border-[#DF5438]"
                      : "bg-white text-[#4E5A62] border-[#D1D5DB]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* RESULTADOS */}
        <section className="bg-white rounded-2xl shadow-sm border border-[#E2E4EA] p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <PackageSearch className="w-4 h-4" />
              <span>
                {filtered.length} producto
                {filtered.length !== 1 && "s"}{" "}
                {currentCategory && `en "${currentCategory.name}"`}
              </span>
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, marca o SKU…"
              className="border rounded-full px-4 py-2 text-sm w-80"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="text-center text-gray-500">
              No se encontraron productos.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  {...p}
                  onAdd={() =>
                    add({
                      id: p.id,
                      name: p.name,
                      price: p.price,
                      img: p.img,
                      sku: p.sku,
                      quantity: 1,
                    })
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function HeaderProductos({ currentCategory }) {
  return (
    <header className="text-center space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#4E5A62]">
        Productos {currentCategory ? ` / ${currentCategory.name}` : ""}
      </p>
      <h1 className="text-3xl font-bold text-[#005598]">
        {currentCategory ? currentCategory.name.toUpperCase() : "NUESTROS PRODUCTOS"}
      </h1>
      <p className="text-sm text-gray-500 max-w-2xl mx-auto">
        Encontrá la solución ideal para tu negocio: controladores fiscales,
        balanzas, software y más.
      </p>
    </header>
  );
}
