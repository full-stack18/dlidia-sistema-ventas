'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/apiClient';

interface Plato {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: string;
  imagen_url?: string;
}

interface ItemCarrito extends Plato {
  cantidad: number;
  observaciones: string;
}

export default function PortalCliente() {
  const router = useRouter();
  const [menu, setMenu] = useState<Plato[]>([]);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [busquedaPlato, setBusquedaPlato] = useState('');
  const [ordenCatalogo, setOrdenCatalogo] = useState('original');
  const [errorFormulario, setErrorFormulario] = useState('');

  const [tipoEntrega, setTipoEntrega] = useState('Delivery');
  const [nombreCliente, setNombreCliente] = useState('');
  const [telefonoCliente, setTelefonoCliente] = useState('');
  const [direccionEntrega, setDireccionEntrega] = useState('');
  const [consentimientoDatos, setConsentimientoDatos] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  useEffect(() => {
    const cargarCarta = async () => {
      try {
        const data = await apiFetch<Plato[]>('/api/platos');
        setMenu(data);
      } catch (error) {
        console.error("Error al cargar la carta:", error);
      }
    };
    cargarCarta();
  }, []);

  const agregarAlCarrito = (plato: Plato) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.id === plato.id);
      if (existe) {
        return prev.map((item) => item.id === plato.id ? { ...item, cantidad: item.cantidad + 1 } : item);
      }
      return [...prev, { ...plato, cantidad: 1, observaciones: '' }];
    });
  };

  const quitarDelCarrito = (id: number) => {
    setCarrito((prev) => prev.filter(item => item.id !== id));
  };

  const cambiarCantidad = (id: number, cambio: number) => {
    setCarrito((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];

        const nuevaCantidad = item.cantidad + cambio;
        return nuevaCantidad <= 0 ? [] : [{ ...item, cantidad: nuevaCantidad }];
      })
    );
  };

  const total = carrito.reduce((sum, item) => sum + (Number(item.precio) * item.cantidad), 0);
  const cantidadEnCarrito = carrito.reduce(
    (sum, item) => sum + item.cantidad,
    0
  );

  const enviarPedido = async () => {
    setErrorFormulario('');

    if (carrito.length === 0) {
      setErrorFormulario('Agrega al menos un plato a tu pedido.');
      return;
    }

    if (!nombreCliente.trim()) {
      setErrorFormulario('Ingresa tu nombre para continuar.');
      return;
    }

    if (
      tipoEntrega === 'Delivery' &&
      (!telefonoCliente.trim() || !direccionEntrega.trim())
    ) {
      setErrorFormulario('Para delivery, completa tu celular y dirección.');
      return;
    }

    setEnviando(true);

    try {
      const data = await apiFetch<{ pedido: { id: number } }>('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipoEntrega,
          nombreCliente,
          consentimientoDatos:
            tipoEntrega === 'Delivery' && consentimientoDatos,
          telefonoCliente,
          direccionEntrega: tipoEntrega === 'Delivery' ? direccionEntrega : null,
          items: carrito.map((item) => ({
            platoId: item.id,
            cantidad: item.cantidad,
            observaciones: item.observaciones.trim()
          }))
        })
      });

      setCarrito([]);
      setNombreCliente('');
      setTelefonoCliente('');
      setDireccionEntrega('');
      setConsentimientoDatos(false);
      router.push(`/seguimiento/${data.pedido.id}`);
    } catch (error) {
      setErrorFormulario(
        error instanceof Error ? error.message : 'Error de conexión.'
      );
    } finally {
      setEnviando(false);
    }
  };

  const categoriasUnicas = ['Todos', ...Array.from(new Set(menu.map(p => p.categoria)))];
  const menuFiltrado = menu
  .filter((plato) => {
    const coincideCategoria =
      categoriaActiva === 'Todos' || plato.categoria === categoriaActiva;

    const textoPlato =
      `${plato.nombre} ${plato.descripcion ?? ''}`.toLowerCase();

    const coincideBusqueda = textoPlato.includes(
      busquedaPlato.trim().toLowerCase()
    );

    return coincideCategoria && coincideBusqueda;
  })
  .sort((a, b) => {
    switch (ordenCatalogo) {
      case 'nombre':
        return a.nombre.localeCompare(b.nombre, 'es');
      case 'precio-menor':
        return Number(a.precio) - Number(b.precio);
      case 'precio-mayor':
        return Number(b.precio) - Number(a.precio);
      default:
        return 0;
    }
  });

  const iconoCategoria = (categoria: string) => {
    const nombre = categoria.toLowerCase();

    if (nombre === 'todos') return '🍽️';
    if (nombre.includes('bebida')) return '🥤';
    if (nombre.includes('chifa')) return '🍚';
    if (nombre.includes('combo')) return '🍱';
    if (nombre.includes('parrilla')) return '🥩';
    if (nombre.includes('poll')) return '🍗';

    return '🍴';
  };

  return (
    <div className="min-h-screen bg-[#f8f5f2] pb-28 font-sans antialiased text-[#1a1210] lg:pb-12">
      <nav className="relative border-b-4 border-[#7A1010] bg-[#1a1210] p-4 text-[#f8f5f2] shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Logo D' Lidia"
              className="h-12 w-12 rounded-full border-2 border-[#DCA11D] bg-white object-cover sm:h-14 sm:w-14"
            />
            <span className="whitespace-nowrap text-xl font-extrabold tracking-wide sm:text-2xl">
              D&apos; <span className="text-[#DCA11D]">LIDIA</span>
            </span>
          </a>

          <div className="hidden items-center gap-6 text-sm font-semibold lg:flex">
            <a href="/" className="transition-colors hover:text-[#DCA11D]">
              Inicio
            </a>
            <a href="#catalogo" className="transition-colors hover:text-[#DCA11D]">
              Menú
            </a>
            <a href="#" className="transition-colors hover:text-[#DCA11D]">
              Promociones
            </a>
            <a
              href="/ubicacion"
              className="flex items-center gap-1 text-[#DCA11D] transition-colors hover:text-white"
            >
              📍 Cómo llegar
            </a>
          </div>

          <button
            type="button"
            aria-expanded={menuMovilAbierto}
            aria-label={menuMovilAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
            className="rounded-lg border border-[#DCA11D]/50 px-4 py-2 font-bold transition-colors hover:bg-white/10 lg:hidden"
          >
            {menuMovilAbierto ? 'Cerrar ✕' : 'Menú ☰'}
          </button>
        </div>

        {menuMovilAbierto && (
          <div className="mt-4 grid gap-1 border-t border-white/15 pt-3 lg:hidden">
            <a
              href="/"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold transition-colors hover:bg-white/10 hover:text-[#DCA11D]"
            >
              Inicio
            </a>
            <a
              href="#catalogo"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold transition-colors hover:bg-white/10 hover:text-[#DCA11D]"
            >
              Menú
            </a>
            <a
              href="#"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold transition-colors hover:bg-white/10 hover:text-[#DCA11D]"
            >
              Promociones
            </a>
            <a
              href="/ubicacion"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold text-[#DCA11D] transition-colors hover:bg-white/10 hover:text-white"
            >
              📍 Cómo llegar
            </a>
          </div>
        )}
      </nav>

      <div className="bg-linear-to-r from-[#5a0c0c] to-[#7A1010] text-white pt-10 pb-16 px-8 text-center sm:text-left sm:px-16 flex flex-col sm:flex-row items-center justify-between shadow-inner">
        <div className="max-w-3xl">
          <h1 className="mb-4 text-4xl font-extrabold leading-[1.08] tracking-tight drop-shadow-md sm:text-5xl lg:text-6xl">
            El mejor sabor <br/> de <span className="text-[#DCA11D]">Quilmaná</span> - Cañete
          </h1>
          <p className="mb-6 max-w-xl text-base font-medium leading-relaxed text-white/85 sm:text-lg">
            Chifa, Pollos a la brasa y más, directo a tu mesa.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 mb-8">
        <div className="flex gap-4 overflow-x-auto py-2 hide-scroll-bar">
          {categoriasUnicas.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoriaActiva(cat)}
              className={`shrink-0 px-6 py-3 rounded-xl font-bold shadow-md transition-all flex flex-col items-center gap-2 min-w-24
                ${categoriaActiva === cat ? 'bg-[#7A1010] text-white scale-105 border-b-4 border-[#DCA11D]' : 'bg-white text-gray-800 hover:bg-gray-50 border-b-4 border-transparent'}`}
            >
              <span className="text-2xl">{iconoCategoria(cat)}</span>
              <span className="text-sm tracking-wide">{cat}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">

        <div id="catalogo" className="flex-1 scroll-mt-6">
          <h2 className="mb-6 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#1a1210] sm:text-3xl">
            <span className="text-[#DCA11D]">🔖</span> Nuestro Catálogo
          </h2>

          <div className="mb-5">
            <label
              htmlFor="buscar-plato"
              className="mb-2 block text-sm font-bold text-[#1a1210]"
            >
              Buscar en la carta
            </label>
            <input
              id="buscar-plato"
              type="search"
              value={busquedaPlato}
              onChange={(e) => setBusquedaPlato(e.target.value)}
              placeholder="Ej. arroz chaufa, pollo, bebida..."
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-[#1a1210] outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
            />
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="orden-catalogo"
                className="text-sm font-bold text-[#1a1210]"
              >
                Ordenar platos
              </label>

              <select
                id="orden-catalogo"
                value={ordenCatalogo}
                onChange={(e) => setOrdenCatalogo(e.target.value)}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 font-semibold text-[#1a1210] outline-none transition-all focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
              >
                <option value="original">Orden recomendado</option>
                <option value="nombre">Nombre: A–Z</option>
                <option value="precio-menor">Precio: menor a mayor</option>
                <option value="precio-mayor">Precio: mayor a menor</option>
              </select>
            </div>
          </div>

          <p className="mb-4 text-sm text-gray-500" aria-live="polite">
            Mostrando{' '}
            <span className="font-bold text-[#1a1210]">{menuFiltrado.length}</span> de{' '}
            <span className="font-bold text-[#1a1210]">{menu.length}</span> platos
          </p>

          {menu.length === 0 ? (
            <div className="flex justify-center py-12 text-gray-500 font-bold">Cargando platos...</div>
          ) : menuFiltrado.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-10 text-center">
              <p className="mb-4 text-gray-500">
                No encontramos platos con esa búsqueda o categoría.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBusquedaPlato('');
                  setCategoriaActiva('Todos');
                }}
                className="rounded-xl bg-[#7A1010] px-5 py-2.5 font-bold text-white transition-colors hover:bg-[#5a0c0c]"
              >
                Limpiar búsqueda y categoría
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {menuFiltrado.map((plato, index) => (
                <div
                  key={plato.id}
                  className="animar-plato group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none"
                  style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                >
                  <div className="relative h-48 w-full overflow-hidden border-b-4 border-[#DCA11D] bg-gray-200">
                    <img
                      src={plato.imagen_url || '/platos/default.jpg'}
                      alt={plato.nombre}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </div>
                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <h3 className="mb-1 text-lg font-extrabold leading-snug tracking-tight text-[#1a1210] sm:text-xl">{plato.nombre}</h3>
                      <p className="mb-3 line-clamp-2 min-h-10 text-sm leading-relaxed text-gray-600">{plato.descripcion || 'Delicioso plato preparado al instante.'}</p>
                    </div>
                    <div className="flex items-center justify-between mt-auto">
                      <p className="font-extrabold text-[#7A1010] text-xl">S/ {Number(plato.precio).toFixed(2)}</p>
                      <button
                        onClick={() => agregarAlCarrito(plato)}
                        className="flex items-center gap-2 rounded-xl bg-[#DCA11D] px-4 py-2 font-extrabold text-[#1a1210] shadow transition-all duration-200 hover:-translate-y-0.5 hover:bg-yellow-500 hover:shadow-md active:scale-95"
                      >
                        + Añadir
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div id="pedido" className="w-full shrink-0 scroll-mt-6 lg:w-96">
          <div className="rounded-2xl border-t-8 border-[#7A1010] bg-white p-6 shadow-xl lg:sticky lg:top-6">
            <h2 className="text-xl font-bold text-[#1a1210] mb-4 flex items-center gap-2 border-b border-gray-200 pb-3">
              <span>🛒</span> Tu Pedido
            </h2>

            <div className="mb-4 min-h-40 pr-2 lg:max-h-72 lg:overflow-y-auto">
              {carrito.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 py-8">
                  <span className="text-4xl mb-2">🍽️</span>
                  <p className="text-sm font-medium">Aún no has seleccionado platos.</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {carrito.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-[#f8f5f2] p-3 rounded-lg border border-gray-200"
                    >
                      <div className="flex-1">
                        <p className="font-bold text-[#1a1210] text-sm">
                          {item.cantidad}x {item.nombre}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="text-sm font-extrabold text-[#7A1010]">
                            S/ {(Number(item.precio) * item.cantidad).toFixed(2)}
                          </p>

                          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-1">
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(item.id, -1)}
                              aria-label={`Disminuir cantidad de ${item.nombre}`}
                              className="h-8 w-8 rounded-lg font-extrabold text-[#7A1010] transition-colors hover:bg-[#f8f5f2]"
                            >
                              −
                            </button>

                            <span className="min-w-6 text-center text-sm font-bold text-[#1a1210]">
                              {item.cantidad}
                            </span>

                            <button
                              type="button"
                              onClick={() => cambiarCantidad(item.id, 1)}
                              aria-label={`Aumentar cantidad de ${item.nombre}`}
                              className="h-8 w-8 rounded-lg bg-[#DCA11D] font-extrabold text-[#1a1210] transition-colors hover:bg-yellow-500"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <textarea
                          value={item.observaciones}
                          onChange={(e) => {
                            const observaciones = e.target.value;

                            setCarrito((prev) =>
                              prev.map((producto) =>
                                producto.id === item.id
                                  ? { ...producto, observaciones }
                                  : producto
                              )
                            );
                          }}
                          maxLength={500}
                          placeholder="Observaciones para la preparación"
                          className="mt-2 w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-800 outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
                        />
                      </div>

                      <button
                        onClick={() => quitarDelCarrito(item.id)}
                        className="shrink-0 rounded-lg px-2 text-2xl font-bold text-gray-400 transition-all duration-200 hover:bg-red-50 hover:text-[#7A1010] focus:outline-none focus:ring-2 focus:ring-[#7A1010]/30"
                        aria-label={`Quitar ${item.nombre} del carrito`}
                      >
                        &times;
                      </button>
                    </li>   
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-[#1a1210] mb-1 uppercase tracking-wide">Tipo de Entrega</label>
                <select
                  value={tipoEntrega}
                  onChange={(e) => {
                    setTipoEntrega(e.target.value);
                    setErrorFormulario('');
                  }}
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 font-semibold text-[#1a1210] outline-none transition-all duration-200 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
                >
                  <option value="Mesa">Consumo en salón (Mesa)</option>
                  <option value="Para Llevar">Recojo en tienda</option>
                  <option value="Delivery">Delivery a domicilio</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1a1210] mb-1 uppercase tracking-wide">Tu Nombre</label>
                <input
                  type="text"
                  value={nombreCliente}
                  onChange={(e) => {
                    setNombreCliente(e.target.value);
                    setErrorFormulario('');
                  }}
                  placeholder="Ej. Juan Pérez"
                  className="w-full rounded-xl border border-gray-300 bg-white p-3 font-medium text-[#1a1210] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-gray-400 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
                />
              </div>

              {tipoEntrega === 'Delivery' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-[#1a1210] mb-1 uppercase tracking-wide">Celular</label>
                    <input
                      type="text"
                      value={telefonoCliente}
                      onChange={(e) => {
                        setTelefonoCliente(e.target.value);
                        setErrorFormulario('');
                      }}
                      placeholder="987654321"
                      className="w-full rounded-xl border border-gray-300 bg-white p-3 font-medium text-[#1a1210] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-gray-400 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-[#1a1210] mb-1 uppercase tracking-wide">Dirección</label>
                    <input
                      type="text"
                      value={direccionEntrega}
                      onChange={(e) => {
                        setDireccionEntrega(e.target.value);
                        setErrorFormulario('');
                      }}
                      placeholder="Calle, Mz, Lote"
                      className="w-full rounded-xl border border-gray-300 bg-white p-3 font-medium text-[#1a1210] outline-none transition-all duration-200 placeholder:font-normal placeholder:text-gray-400 focus:border-[#7A1010] focus:ring-4 focus:ring-[#7A1010]/10"
                    />
                  </div>
                  <label className="col-span-2 flex items-start gap-2 text-xs text-gray-700">
                    <input
                      type="checkbox"
                      checked={consentimientoDatos}
                      onChange={(e) => setConsentimientoDatos(e.target.checked)}
                      className="mt-0.5 accent-[#7A1010]"
                    />
                    <span>
                      Acepto que D'Lidia guarde mi nombre, celular y dirección para agilizar
                      futuros pedidos. Esta autorización es opcional.
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="border-t-2 border-dashed border-gray-300 pt-4">
                {errorFormulario && (
                  <p
                    role="alert"
                    className="mb-4 rounded-xl border border-[#7A1010]/20 bg-red-50 p-3 text-sm font-semibold text-[#7A1010]"
                  >
                    {errorFormulario}
                  </p>
                )}

              <div className="flex justify-between items-end mb-4">
                <span className="font-bold text-gray-600 text-sm uppercase">Total a Pagar</span>
                <span className="font-extrabold text-3xl text-[#7A1010]">S/ {total.toFixed(2)}</span>
              </div>

              <button
                onClick={enviarPedido}
                disabled={carrito.length === 0 || enviando}
                className={`w-full rounded-xl py-4 text-lg font-extrabold text-white shadow-md transition-all duration-200 motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60
                ${
                  carrito.length === 0
                    ? 'bg-gray-400'
                    : 'bg-[#1a1210] hover:-translate-y-0.5 hover:bg-[#33221e] hover:shadow-lg active:scale-[0.99]'
                }`}
              >
                {enviando ? 'Procesando...' : 'Finalizar Compra'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {carrito.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#DCA11D]/40 bg-[#1a1210] p-3 text-[#f8f5f2] shadow-2xl lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white/70">
                {cantidadEnCarrito}{' '}
                {cantidadEnCarrito === 1 ? 'producto' : 'productos'}
              </p>
              <p className="text-lg font-extrabold text-[#DCA11D]">
                S/ {total.toFixed(2)}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('pedido')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="rounded-xl bg-[#DCA11D] px-5 py-3 font-extrabold text-[#1a1210] transition-all duration-200 hover:-translate-y-0.5 hover:bg-yellow-500 active:scale-95"
            >
              Ver mi pedido
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 mt-16 pb-24 lg:pb-8 border-t border-gray-300 pt-8 flex flex-col md:flex-row justify-between items-center text-gray-700 font-bold text-sm gap-4">
        <div className="flex gap-6">
          <span className="flex items-center gap-2">🥬 Ingredientes Frescos</span>
          <span className="flex items-center gap-2">🔥 Sabor Inigualable</span>
          <span className="flex items-center gap-2">⏱️ Delivery Rápido</span>
        </div>
        <p>© 2026 D'Lidia Chifa - Pollería | Quilmaná, Cañete</p>
      </div>
    </div>
  );
}
