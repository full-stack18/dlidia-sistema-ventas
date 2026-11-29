'use client';
import { useEffect, useState } from 'react';
import { socket } from '../../lib/socket';
import { apiFetch } from '@/lib/apiClient';
import { Bike, LogOut, MapPin, Phone, UserRound, Banknote, PackageCheck, Navigation, CircleCheck } from 'lucide-react';

interface Pedido {
  id: number;
  origen: string;
  total: number;
  estado: string;
  nombre_cliente?: string;
  telefono_cliente?: string;
  direccion_entrega?: string;
}

export default function MotorizadoApp() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [autorizado, setAutorizado] = useState(true);

  useEffect(() => {
    const cargarRuta = async () => {
      const token = localStorage.getItem('dlidia_token');
      if (!token) {
        setAutorizado(false);
        return;
      }

      try {
        const data = await apiFetch<Pedido[]>('/api/pedidos/delivery');
        setPedidos(data);
      } catch (error) {
        console.error("Error:", error);
      }
    };
    cargarRuta();

    socket.connect();
    socket.on('estado_actualizado', (pedidoActualizado) => {
      if (pedidoActualizado.tipo_entrega === 'Delivery') {
        setPedidos(prev => {
          const existe = prev.find(p => p.id === pedidoActualizado.id);
          if (existe) {
            return prev.map(p => p.id === pedidoActualizado.id ? pedidoActualizado : p).filter(p => p.estado !== 'Entregado');
          } else if (pedidoActualizado.estado === 'En Preparación') {
             return [...prev, pedidoActualizado];
          }
          return prev;
        });
      }
    });

    return () => {
      socket.off('estado_actualizado');
      socket.disconnect();
    };
  }, []);

  const marcarEntregado = async (id: number, nuevoEstado: string) => {
    try {
      await apiFetch<unknown>(`/api/pedidos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ estado: nuevoEstado })
      });

      if (nuevoEstado === 'Entregado') {
        setPedidos((prev) => prev.filter((p) => p.id !== id));
      } else {
        setPedidos((prev) =>
          prev.map((p) => (p.id === id ? { ...p, estado: nuevoEstado } : p))
        );
      }
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'No se pudo confirmar la entrega.'
      );
    }
  };

  if (!autorizado) {
    return <div className="p-8 text-center text-red-600 font-bold">Acceso Denegado. Por favor, inicie sesión.</div>;
  }

  const cerrarSesion = () => {
    localStorage.removeItem('dlidia_token');
    window.location.href = '/login';
  };

  return (
    <div className="bg-gray-100 min-h-screen font-sans pb-10">
      <header className="flex items-center justify-between border-b-4 border-[#DCA11D] bg-gradient-to-r from-[#641414] to-[#7F1D1D] px-5 py-4 text-white shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#F2C14E]">
            <Bike size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>

          <div>
            <h1 className="text-lg font-extrabold tracking-wide">D’ LIDIA</h1>
            <p className="text-xs text-white/75">Ruta de entregas</p>
          </div>
        </div>

        <button
          onClick={cerrarSesion}
          className="flex items-center gap-2 rounded-lg bg-[#C90016] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#A80012] focus:outline-none focus:ring-2 focus:ring-white/70"
        >
          <LogOut size={17} aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-5">
        <section className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#B00020]">
              Reparto
            </p>
            <h2 className="text-2xl font-extrabold text-gray-900">Mis entregas</h2>
            <p className="text-sm text-gray-500">
              Consulta los pedidos Delivery asignados a tu ruta.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#eadede] bg-white px-4 py-2 text-sm font-bold text-[#7F1D1D] shadow-sm">
            <Bike size={18} aria-hidden="true" />
            <span>
              {pedidos.length}{' '}
              {pedidos.length === 1 ? 'entrega pendiente' : 'entregas pendientes'}
            </span>
          </div>
        </section>
        
        {pedidos.length === 0 ? (
          <div className="text-center mt-10 text-gray-500">
            <span className="text-4xl block mb-2">🛵</span>
            <p>No tienes pedidos pendientes de entrega.</p>
          </div>
        ) : (
          pedidos.map((pedido) => (
            <article
              key={pedido.id}
              className="overflow-hidden rounded-2xl border border-[#eadede] bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1e6e6] bg-[#fffafa] px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7F1D1D] text-[#F2C14E]">
                    <PackageCheck size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8a6262]">
                      Seguimiento de entrega
                    </p>
                    <h2 className="text-lg font-extrabold text-gray-900">
                      Pedido #{pedido.id}
                    </h2>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    pedido.estado === 'En camino'
                      ? 'bg-amber-100 text-amber-800'
                      : pedido.estado === 'Recogido'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  {pedido.estado}
                </span>
              </div>

              <div className="grid gap-3 p-5 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-xl bg-[#faf7f5] p-4">
                  <UserRound size={19} className="mt-0.5 shrink-0 text-[#8a1c1c]" />
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Cliente</p>
                    <p className="font-semibold text-gray-900">
                      {pedido.nombre_cliente || 'No registrado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-[#faf7f5] p-4">
                  <Phone size={19} className="mt-0.5 shrink-0 text-[#8a1c1c]" />
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Teléfono</p>
                    {pedido.telefono_cliente ? (
                      <a
                        href={`tel:${pedido.telefono_cliente}`}
                        className="font-semibold text-gray-900 underline decoration-[#dca11d] underline-offset-2"
                      >
                        {pedido.telefono_cliente}
                      </a>
                    ) : (
                      <p className="font-semibold text-gray-900">No registrado</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl bg-[#faf7f5] p-4 sm:col-span-2">
                  <MapPin size={19} className="mt-0.5 shrink-0 text-[#8a1c1c]" />
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Dirección</p>
                    {pedido.direccion_entrega ? (
                      <>
                        <p className="font-semibold text-gray-900">
                          {pedido.direccion_entrega}
                        </p>

                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            pedido.direccion_entrega
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[#eadede] bg-white px-3 py-2 text-sm font-bold text-[#7F1D1D] transition hover:bg-[#fff5e5]"
                        >
                          <MapPin size={16} aria-hidden="true" />
                          Abrir en Google Maps
                        </a>
                      </>
                    ) : (
                      <p className="font-semibold text-gray-500">No registrada</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mx-5 flex items-center justify-between rounded-xl border border-[#f1e6e6] px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-gray-600">
                  <Banknote size={18} className="text-[#8a1c1c]" />
                  Monto a cobrar
                </span>
                <strong className="text-lg font-extrabold text-green-700">
                  S/ {Number(pedido.total).toFixed(2)}
                </strong>
              </div>

              <div className="mx-5 mt-4 rounded-xl bg-[#fffaf2] p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-gray-800">Progreso de entrega</p>
                    <span className="text-xs font-bold text-[#7F1D1D]">{pedido.estado}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {['Asignado', 'Recogido', 'En camino'].map((etapa, index) => {
                      const etapaActual = ['Asignado', 'Recogido', 'En camino'].indexOf(pedido.estado);
                      const completada = index <= etapaActual;

                      return (
                        <div key={etapa} className="text-center">
                          <div
                            className={`h-1.5 rounded-full ${
                              completada ? 'bg-[#DCA11D]' : 'bg-[#eadede]'
                            }`}
                          />
                          <span
                            className={`mt-2 block text-xs ${
                              index === etapaActual
                                ? 'font-bold text-[#7F1D1D]'
                                : 'text-gray-500'
                            }`}
                          >
                            {etapa}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

              <div className="p-5">
                {pedido.estado === 'Asignado' && (
                  <button
                    onClick={() => marcarEntregado(pedido.id, 'Recogido')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7F1D1D] px-4 py-3 font-bold text-white transition hover:bg-[#641414] focus:outline-none focus:ring-2 focus:ring-[#DCA11D]"
                  >
                    <PackageCheck size={19} />
                    Confirmar recojo
                  </button>
                )}

                {pedido.estado === 'Recogido' && (
                  <button
                    onClick={() => marcarEntregado(pedido.id, 'En camino')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#DCA11D] px-4 py-3 font-bold text-[#4a2800] transition hover:bg-[#c48e0c] focus:outline-none focus:ring-2 focus:ring-[#7F1D1D]"
                  >
                    <Navigation size={19} />
                    Iniciar entrega
                  </button>
                )}

                {pedido.estado === 'En camino' && (
                  <button
                    onClick={() => marcarEntregado(pedido.id, 'Entregado')}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-3 font-bold text-white transition hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-400"
                  >
                    <CircleCheck size={19} />
                    Confirmar entrega
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </main>
    </div>
  );
}