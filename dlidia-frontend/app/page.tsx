'use client';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/apiClient';
import Link from "next/link";
import {
  Clock,
  Flame,
  Leaf,
  MapPin,
  Menu as MenuIcon,
  ShoppingCart,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';

import {
  BowlFoodIcon,
  ChefHatIcon,
  CoffeeIcon,
  FireIcon,
  ForkKnifeIcon
} from '@phosphor-icons/react';

import { Toaster, toast } from 'sonner';

interface Plato {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  precio_promocional?: number | string | null;
  promocion_activa?: boolean;
  categoria: string;
  imagen_url?: string;
  promocion_vigente?: boolean;
}

interface ItemCarrito extends Plato {
  cantidad: number;
  observaciones: string;
}

function obtenerPrecioFinal(plato: Plato): number {
  const precioRegular = Number(plato.precio);
  const precioPromocional = Number(plato.precio_promocional);

  if (
    plato.promocion_vigente &&
    Number.isFinite(precioPromocional) &&
    precioPromocional > 0 &&
    precioPromocional < precioRegular
  ) {
    return precioPromocional;
  }

  return precioRegular;
}

export default function PortalCliente() {
  const router = useRouter();
  const [menu, setMenu] = useState<Plato[]>([]);
  const [montado, setMontado] = useState(false);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [busquedaPlato, setBusquedaPlato] = useState('');
  const [ordenCatalogo, setOrdenCatalogo] = useState('original');
  const [errorFormulario, setErrorFormulario] = useState('');
  const [soloPromociones, setSoloPromociones] = useState(false);

  const [tipoEntrega, setTipoEntrega] = useState('Delivery');
  const [nombreCliente, setNombreCliente] = useState('');
  const [telefonoCliente, setTelefonoCliente] = useState('');
  const [direccionEntrega, setDireccionEntrega] = useState('');
  const [consentimientoDatos, setConsentimientoDatos] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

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
    toast.success(`${plato.nombre} agregado al pedido`, {
      description: `S/ ${obtenerPrecioFinal(plato).toFixed(2)}`,
      action: {
        label: 'Ver pedido',
        onClick: () =>
          document
            .getElementById('pedido')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      },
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

  const total = carrito.reduce(
    (sum, item) => sum + obtenerPrecioFinal(item) * item.cantidad,
    0
  );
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
    if (
      tipoEntrega === 'Delivery' &&
      !/^9\d{8}$/.test(telefonoCliente.trim())
    ) {
      setErrorFormulario('Ingresa un celular válido de 9 dígitos.');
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
  const categoriaCombos = categoriasUnicas.find((categoria) =>
    categoria.toLowerCase().includes('combo')
  );

  const platoDestacado = menu.find(
    (plato) =>
      plato.categoria.toLowerCase().includes('combo') && plato.imagen_url
  );

  const irACombos = () => {
    if (!categoriaCombos) return;

    setCategoriaActiva(categoriaCombos);
    document
      .getElementById('catalogo')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const irAPromociones = () => {
    setSoloPromociones(true);
    setCategoriaActiva('Todos');
    setBusquedaPlato('');
    setMenuMovilAbierto(false);

    document
      .getElementById('catalogo')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalPromocionesActivas = menu.filter(
    (plato) =>
      Boolean(plato.promocion_vigente) &&
      obtenerPrecioFinal(plato) < Number(plato.precio)
  ).length;

  const menuFiltrado = menu
  .filter((plato) => {
    const coincideCategoria =
      categoriaActiva === 'Todos' || plato.categoria === categoriaActiva;

    const textoPlato =
      `${plato.nombre} ${plato.descripcion ?? ''}`.toLowerCase();

    const coincideBusqueda = textoPlato.includes(
      busquedaPlato.trim().toLowerCase()
    );

    const tienePromocion =
      Boolean(plato.promocion_vigente) &&
      obtenerPrecioFinal(plato) < Number(plato.precio);

    return (
      coincideCategoria &&
      coincideBusqueda &&
      (!soloPromociones || tienePromocion)
    );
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
      return (
        Number(Boolean(b.promocion_vigente)) -
        Number(Boolean(a.promocion_vigente))
      );
    }
  });

 const iconoCategoria = (categoria: string) => {
  const nombre = categoria.toLowerCase();
  const props = {
    size: 27,
    weight: 'duotone' as const,
    'aria-hidden': true as const,
  };

  if (nombre === 'todos') return <ForkKnifeIcon {...props} />;
  if (nombre.includes('bebida')) return <CoffeeIcon {...props} />;
  if (nombre.includes('chifa')) return <BowlFoodIcon {...props} />;
  if (nombre.includes('combo')) return <span className="text-[25px]" aria-hidden="true">🍱</span>;
  if (nombre.includes('parrilla')) return <FireIcon {...props} />;
  if (nombre.includes('poll')) return <ChefHatIcon {...props} />;

  return <ForkKnifeIcon {...props} />;
};

  return (
    <div className="min-h-screen bg-[#f8f5f2] pb-28 font-sans antialiased text-[#1a1210] lg:pb-12">
      {montado &&
        createPortal(
          <Toaster position="top-right" offset={16} richColors />,
          document.body
        )}
      <nav className="relative border-b-4 border-[#7A1010] bg-[#1a1210] p-4 text-[#f8f5f2] shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Logo D' Lidia"
              className="h-12 w-12 rounded-full border-2 border-[#DCA11D] bg-white object-cover sm:h-14 sm:w-14"
            />
            <span className="whitespace-nowrap text-xl font-extrabold tracking-wide sm:text-2xl">
              D&apos; <span className="text-[#DCA11D]">LIDIA</span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 text-sm font-semibold lg:flex">
            <a href="/" className="transition-colors hover:text-[#DCA11D]">
              Inicio
            </a>
            <a href="#catalogo" className="transition-colors hover:text-[#DCA11D]">
              Menú
            </a>
            <button
              type="button"
              onClick={irAPromociones}
              className="transition-colors hover:text-[#DCA11D]"
            >
              Promociones
            </button>
            <Link
              href="/ubicacion"
              className="flex items-center gap-1 text-[#DCA11D] transition-colors hover:text-white"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Cómo llegar</span>
            </Link>
          </div>

          <button
            type="button"
            aria-expanded={menuMovilAbierto}
            aria-label={menuMovilAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
            className="rounded-lg border border-[#DCA11D]/50 px-4 py-2 font-bold transition-colors hover:bg-white/10 lg:hidden inline-flex items-center gap-2" 
          >
            {menuMovilAbierto ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cerrar</span>
              </>
            ) : (
              <>
                <MenuIcon className="h-4 w-4" aria-hidden="true" />
                <span>Menú</span>
              </>
            )}
          </button>
        </div>

        {menuMovilAbierto && (
          <div className="mt-4 grid gap-1 border-t border-white/15 pt-3 lg:hidden">
            <Link
              href="/"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold transition-colors hover:bg-white/10 hover:text-[#DCA11D]"
            >
              Inicio
            </Link>
            <a
              href="#catalogo"
              onClick={() => setMenuMovilAbierto(false)}
              className="rounded-lg px-3 py-2 font-semibold transition-colors hover:bg-white/10 hover:text-[#DCA11D]"
            >
              Menú
            </a>
            <a
              href="#catalogo"
              onClick={(event) => {
                event.preventDefault();
                irAPromociones();
              }}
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

      <section
        id="inicio"
        className="bg-linear-to-r from-[#5a0c0c] to-[#7A1010] px-6 py-10 text-white shadow-inner sm:px-10 lg:px-16 lg:py-14"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-[#DCA11D]">
              Sabor para compartir
            </p>

            <h1 className="mb-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              El mejor sabor de{' '}
              <span className="text-[#DCA11D]">Quilmaná</span> - Cañete
            </h1>

            <p className="mb-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Chifa, pollos a la brasa y más, directo a tu mesa.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#catalogo"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#DCA11D] px-6 py-3 font-extrabold text-[#1a1210] shadow-lg transition hover:-translate-y-0.5 hover:bg-yellow-500 focus:outline-none focus:ring-4 focus:ring-white/30"
              >
                Pedir ahora
              </a>
            </div>

            <p className="mt-5 text-sm text-white/75">
              Delivery · Recojo en tienda · Consumo en salón
            </p>
          </div>

          {platoDestacado && (
            <article className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl">
              <img
                src={platoDestacado.imagen_url}
                alt={platoDestacado.nombre}
                className="h-56 w-full object-cover sm:h-72"
              />

              <div className="p-5">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#7A1010]">
                      Un combo para disfrutar
                    </p>
                    <h2 className="text-xl font-extrabold text-[#1a1210]">
                      {platoDestacado.nombre}
                    </h2>
                  </div>

                  <div className="shrink-0 text-right">
                    {platoDestacado.promocion_vigente &&
                      obtenerPrecioFinal(platoDestacado) < Number(platoDestacado.precio) && (
                        <p className="text-sm font-semibold text-gray-500 line-through">
                          S/ {Number(platoDestacado.precio).toFixed(2)}
                        </p>
                      )}

                    <p className="text-xl font-extrabold text-[#7A1010]">
                      S/ {obtenerPrecioFinal(platoDestacado).toFixed(2)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => agregarAlCarrito(platoDestacado)}
                  className="w-full rounded-xl bg-[#DCA11D] px-5 py-3 font-extrabold text-[#1a1210] shadow transition hover:bg-yellow-500 active:scale-[0.98]"
                >
                  + Añadir al pedido
                </button>
              </div>
            </article>
          )}
        </div>
      </section>

      <div className="mx-auto mb-8 -mt-8 w-full min-w-0 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          aria-label="Categorías del menú"
          className="hide-scroll-bar flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain py-2 lg:justify-start lg:gap-4 lg:overflow-visible"
        >
          {categoriasUnicas.map(cat => (
            <button
              key={cat}
              aria-pressed={categoriaActiva === cat}
              onClick={() => setCategoriaActiva(cat)}
              className={`flex min-h-12 shrink-0 snap-start items-center gap-2 rounded-xl border-b-4 px-4 py-2.5 font-bold shadow-md transition-all sm:px-5 lg:min-w-24 lg:flex-col lg:gap-2 lg:px-6 lg:py-3
                ${categoriaActiva === cat ? 'border-[#DCA11D] bg-[#7A1010] text-white' : 'border-transparent bg-white text-gray-800 hover:bg-gray-50'}`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg lg:h-10 lg:w-10 lg:rounded-xl ${
                  categoriaActiva === cat
                    ? 'bg-white/10 text-[#DCA11D]'
                    : 'bg-[#DCA11D]/15 text-[#7A1010]'
                }`}
              >
                {iconoCategoria(cat)}
              </span>
              <span className="whitespace-nowrap text-sm tracking-wide">{cat}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">

        <div id="catalogo" className="flex-1 scroll-mt-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-[#1a1210] sm:text-3xl">
              <UtensilsCrossed
                className="h-6 w-6 text-[#DCA11D]"
                aria-hidden="true"
              />
              {soloPromociones ? 'Promociones activas' : 'Nuestro Catálogo'}
            </h2>

            {soloPromociones && (
              <button
                type="button"
                onClick={() => setSoloPromociones(false)}
                className="rounded-xl border border-[#7A1010] px-4 py-2 text-sm font-bold text-[#7A1010] transition hover:bg-[#7A1010] hover:text-white"
              >
                Ver toda la carta
              </button>
            )}
          </div>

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
            {soloPromociones ? (
              <>
                Mostrando{' '}
                <span className="font-bold text-[#1a1210]">{menuFiltrado.length}</span> de{' '}
                <span className="font-bold text-[#1a1210]">{totalPromocionesActivas}</span>{' '}
                {totalPromocionesActivas === 1
                  ? 'promoción activa'
                  : 'promociones activas'}
              </>
            ) : (
              <>
                Mostrando{' '}
                <span className="font-bold text-[#1a1210]">{menuFiltrado.length}</span> de{' '}
                <span className="font-bold text-[#1a1210]">{menu.length}</span> platos
              </>
            )}
          </p>

          {menu.length === 0 ? (
            <div className="flex justify-center py-12 text-gray-500 font-bold">Cargando platos...</div>
          ) : menuFiltrado.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white py-10 text-center">
              <p className="mb-4 text-gray-500">
                {soloPromociones && totalPromocionesActivas === 0
                  ? 'Aún no hay promociones activas. Revisa pronto nuestras ofertas.'
                  : soloPromociones
                    ? 'No encontramos promociones que coincidan con tu búsqueda.'
                    : 'No encontramos platos con esa búsqueda o categoría.'}
              </p>

              <button
                type="button"
                onClick={() => {
                  setBusquedaPlato('');
                  setCategoriaActiva('Todos');
                  setSoloPromociones(false);
                }}
                className="rounded-xl bg-[#7A1010] px-5 py-2.5 font-bold text-white transition-colors hover:bg-[#5a0c0c]"
              >
                Ver toda la carta
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
                soloPromociones ? 'xl:grid-cols-2' : 'xl:grid-cols-3'
              }`}
            >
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
                      <div>
                        {plato.promocion_vigente &&
                          obtenerPrecioFinal(plato) < Number(plato.precio) && (
                            <>
                              <span className="mb-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-[#7A1010]">
                                OFERTA ·{' '}
                                {Math.round(
                                  ((Number(plato.precio) - obtenerPrecioFinal(plato)) /
                                    Number(plato.precio)) *
                                    100
                                )}
                              %
                              </span>

                              <p className="mb-1 text-xs font-semibold text-green-700">
                                Ahorras S/ {(Number(plato.precio) - obtenerPrecioFinal(plato)).toFixed(2)}
                              </p>
                              <p className="text-sm font-semibold text-gray-500 line-through">
                                S/ {Number(plato.precio).toFixed(2)}
                              </p>
                            </>
                          )}

                        <p className="text-xl font-extrabold text-[#7A1010]">
                          S/ {obtenerPrecioFinal(plato).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => agregarAlCarrito(plato)}
                        className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#DCA11D] px-3 py-2.5 text-sm font-extrabold text-[#1a1210] shadow transition-all duration-200 hover:-translate-y-0.5 hover:bg-yellow-500 hover:shadow-md active:scale-95"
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
              <span><ShoppingCart className="h-5 w-5 text-[#7A1010]" aria-hidden="true" /></span> Tu Pedido
            </h2>

            <div className="mb-4 min-h-40 pr-2 lg:max-h-72 lg:overflow-y-auto">
              {carrito.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 py-8">
                  <span className="text-4xl mb-2"><Utensils className="mb-2 h-8 w-8 text-gray-300" aria-hidden="true" /></span>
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
                            S/ {(obtenerPrecioFinal(item) * item.cantidad).toFixed(2)}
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
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={9}
                      value={telefonoCliente}
                      onChange={(e) => {
                        setTelefonoCliente(e.target.value.replace(/\D/g, '').slice(0, 9));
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

      {montado && carrito.length > 0 && createPortal(
        <div className="fixed inset-x-0 bottom-0 z-[9999] border-t border-[#DCA11D]/40 bg-[#1a1210] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[#f8f5f2] shadow-2xl lg:hidden">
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
        </div>,
        document.body
      )}

      <div className="max-w-7xl mx-auto px-4 mt-16 pb-24 lg:pb-8 border-t border-gray-300 pt-8 flex flex-col md:flex-row justify-between items-center text-gray-700 font-bold text-sm gap-4">
        <div className="flex gap-6">
          <span className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#7A1010]" aria-hidden="true" />
            Ingredientes Frescos
          </span>

          <span className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#DCA11D]" aria-hidden="true" />
            Sabor Inigualable
          </span>

          <span className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#7A1010]" aria-hidden="true" />
            Delivery Rápido
          </span>
        </div>
        <p>© 2026 D'Lidia Chifa - Pollería | Quilmaná, Cañete</p>
      </div>
    </div>
  );
}
