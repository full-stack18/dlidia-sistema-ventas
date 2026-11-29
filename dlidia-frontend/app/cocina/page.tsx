'use client';
import * as jwtDecodeModule from 'jwt-decode';
import { useEffect, useState } from 'react';
import { socket } from '../../lib/socket';
import AdminNav from '../../components/AdminNav';
import PaginacionPedidos from '../../components/PaginacionPedidos';
import type {
  HistorialEstadoPedido,
  Motorizado,
  Pedido
} from '../../types/pedido';
import PedidoCard from '../../components/PedidoCard';
import { apiFetch } from '@/lib/apiClient';


const obtenerFechaLima = (fecha: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(fecha);

  const formatearFechaPedido = (fecha: string) =>
  new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(fecha));

export default function PanelAdministrativo() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pagina, setPagina] = useState(1);
  const [totalPedidos, setTotalPedidos] = useState(0);
  const LIMITE_POR_PAGINA = 20;
  const totalPaginas = Math.max(
    1,
    Math.ceil(totalPedidos / LIMITE_POR_PAGINA)
  );
  const [autorizado, setAutorizado] = useState(true);
  const [motorizados, setMotorizados] = useState<Motorizado[]>([]);
  const [esAdministradora, setEsAdministradora] = useState(false);
  const [motorizadoSeleccionado, setMotorizadoSeleccionado] = useState<Record<number, string>>({});
  const [fechaDesde, setFechaDesde] = useState(obtenerFechaLima());
  const [fechaHasta, setFechaHasta] = useState(obtenerFechaLima());
  const [errorRango, setErrorRango] = useState('');
  const [ventasTotales, setVentasTotales] = useState(0);
  const [historialPedidoAbierto, setHistorialPedidoAbierto] = useState<number | null>(null);
  const [historialPedido, setHistorialPedido] = useState<HistorialEstadoPedido[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('Activos');
  const [socketConectado, setSocketConectado] = useState(socket.connected);

  useEffect(() => {
    const token = localStorage.getItem('dlidia_token');
    if (!token) {
      setAutorizado(false);
      return;
    }

    let esAdmin = false;

    try {
      const decoded: any = (jwtDecodeModule as any).jwtDecode(token);

      if (decoded.rol === 'Motorizado') {
        setAutorizado(false);
        return;
      }

      esAdmin = decoded.rol === 'Administradora';
      setEsAdministradora(esAdmin);
    } catch (error) {
      setAutorizado(false);
      return;
    }
    

    const cargarHistorial = async () => {
      try {
        if (fechaDesde > fechaHasta) {
          setErrorRango(
            'La fecha inicial no puede ser posterior a la fecha final.'
          );
          setPedidos([]);
          setTotalPedidos(0);
          return;
        }

        setErrorRango('');

        const params = new URLSearchParams({
          desde: fechaDesde,
          hasta: fechaHasta,
          pagina: String(pagina),
          limite: String(LIMITE_POR_PAGINA)
        });

        if (estadoFiltro !== 'Todos') {
          params.set('estado', estadoFiltro);
        }

        const data = await apiFetch<{
          items: Pedido[];
          total: number;
        }>(`/api/pedidos?${params.toString()}`);

        if (!Array.isArray(data.items)) {
          throw new Error(
            'La API devolvió una lista de pedidos con formato inesperado.'
          );
        }

        setPedidos(data.items);
        setTotalPedidos(Number(data.total) || 0);
      } catch (error) {
        console.error('Error al cargar el historial de pedidos:', error);
        setPedidos([]);
        setTotalPedidos(0);
      }
    };
    cargarHistorial();

    if (esAdmin) {
      const cargarMotorizados = async () => {
        try {
          const data = await apiFetch<Motorizado[]>(
            '/api/pedidos/motorizados'
          );

          if (!Array.isArray(data)) {
            throw new Error('La API devolvió una lista de motorizados inválida.');
          }

          setMotorizados(data);
        } catch (error) {
          console.error('Error al cargar motorizados:', error);
        }
      };

      cargarMotorizados();
    }

  }, [fechaDesde, fechaHasta, pagina, estadoFiltro]);

  useEffect(() => {
  const token = localStorage.getItem('dlidia_token');
  if (!token) return;

  try {
    const decoded: any = (jwtDecodeModule as any).jwtDecode(token);

    if (!['Administradora', 'Cajero', 'Cocina'].includes(decoded.rol)) {
      return;
    }
  } catch {
    return;
  }
  const marcarConectado = () => setSocketConectado(true);
  const marcarDesconectado = () => setSocketConectado(false);

  socket.on('connect', marcarConectado);
  socket.on('disconnect', marcarDesconectado);
  socket.connect();

  if (socket.connected) marcarConectado();

  socket.connect();

  // Observer: reacciona a eventos emitidos por el servidor.
  socket.on('nuevo_pedido', (pedidoNuevo) => {
    setPedidos((prev) => [pedidoNuevo, ...prev]);
  });

  socket.on('estado_actualizado', (pedidoActualizado) => {
    setPedidos((prev) =>
      prev.map((pedido) =>
        pedido.id === pedidoActualizado.id ? pedidoActualizado : pedido
      )
    );
  });

  return () => {
    socket.off('nuevo_pedido');
    socket.off('estado_actualizado');
    socket.off('connect', marcarConectado);
    socket.off('disconnect', marcarDesconectado);
    socket.disconnect();
  };
}, []);

  useEffect(() => {
    let activo = true;

    const cargarCajaDelDia = async () => {
      try {
        const data = await apiFetch<{ total: number }>(
          '/api/pedidos/caja/resumen-diario'
        );

        if (activo) {
          setVentasTotales(Number(data.total) || 0);
        }
      } catch (error) {
        console.error('Error al cargar la caja del día:', error);
      }
    };

    cargarCajaDelDia();

    const intervalo = window.setInterval(cargarCajaDelDia, 60_000);

    return () => {
      activo = false;
      window.clearInterval(intervalo);
    };
  }, []);

  const cambiarEstado = async (id: number, nuevoEstado: string) => {
    try {
      const data = await apiFetch<Pedido>(`/api/pedidos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ estado: nuevoEstado })
      });

      setPedidos((actuales) =>
        actuales.map((pedido) => (pedido.id === id ? data : pedido))
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Error de conexión al actualizar el estado.'
      );
    }
  };

  const abrirHistorialPedido = async (pedidoId: number) => {
    if (historialPedidoAbierto === pedidoId) {
      setHistorialPedidoAbierto(null);
      setHistorialPedido([]);
      setErrorHistorial('');
      return;
    }

    setHistorialPedidoAbierto(pedidoId);
    setHistorialPedido([]);
    setErrorHistorial('');
    setCargandoHistorial(true);

    try {
      const data = await apiFetch<HistorialEstadoPedido[]>(
        `/api/pedidos/${pedidoId}/historial`
      );

      if (!Array.isArray(data)) {
        throw new Error('La API devolvió un historial con formato inesperado.');
      }

      setHistorialPedido(data);
    } catch (error) {
      setErrorHistorial(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al cargar el historial.'
      );
    } finally {
      setCargandoHistorial(false);
    }
  };

  const anularPedido = async (pedidoId: number) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas anular el pedido #${pedidoId}? Esta acción quedará registrada.`
    );

    if (!confirmar) return;

    await cambiarEstado(pedidoId, 'Cancelado');
  };

  const asignarMotorizado = async (pedidoId: number) => {
    const motorizadoId = motorizadoSeleccionado[pedidoId];

    if (!motorizadoId) {
      alert('Selecciona un motorizado antes de asignar el pedido.');
      return;
    }

    try {
      const data = await apiFetch<Pedido>(
        `/api/pedidos/${pedidoId}/asignar`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            motorizadoId: Number(motorizadoId)
          })
        }
      );

      setPedidos((actuales) =>
        actuales.map((pedido) =>
          pedido.id === pedidoId ? data : pedido
        )
      );

      setMotorizadoSeleccionado((actual) => ({
        ...actual,
        [pedidoId]: ''
      }));
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Error de conexión al asignar el motorizado.'
      );
    }
  };

  if (!autorizado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow-lg text-center">
          <p className="text-red-600 font-bold text-xl mb-4">Acceso Denegado</p>
          <p className="text-gray-600 mb-6">Esta es una zona restringida para el personal de D' Lidia.</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-red-600 text-white px-6 py-2 rounded font-bold hover:bg-red-700"
          >
            Ir al Login
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="p-8 bg-gray-100 min-h-screen font-sans">
      <AdminNav />
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-[0.18em] text-red-600">
            Gestión de cocina
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Centro de pedidos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Revisa los pedidos y actualiza su preparación.
          </p>
          <div
            role="status"
            aria-live="polite"
            className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
              socketConectado
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                socketConectado ? 'bg-emerald-500 motion-safe:animate-pulse' : 'bg-amber-500'
              }`}
            />
            {socketConectado
              ? 'Pedidos en tiempo real conectados'
              : 'Sin conexión en tiempo real'}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white px-5 py-3 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Caja del día</p>
          <p className="text-2xl font-bold text-emerald-700">
            S/ {ventasTotales.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
          Desde
          <input
            type="date"
            value={fechaDesde}
            max={fechaHasta}
            onChange={(e) => setFechaDesde(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
          Hasta
          <input
            type="date"
            value={fechaHasta}
            min={fechaDesde}
            onChange={(e) => setFechaHasta(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-semibold text-slate-700">
          Estado
          <select
            value={estadoFiltro}
            onChange={(event) => {
              setEstadoFiltro(event.target.value);
              setPagina(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="Activos">Activos</option>
            <option value="Todos">Todos los pedidos</option>
            <option value="Pendiente">Pendientes</option>
            <option value="En Preparación">En preparación</option>
            <option value="Listo">Listos</option>
            <option value="Asignado">Asignados</option>
            <option value="Recogido">Recogidos</option>
            <option value="En camino">En camino</option>
            <option value="Entregado">Entregados</option>
            <option value="Cancelado">Cancelados</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => {
            const hoy = obtenerFechaLima();
            setFechaDesde(hoy);
            setFechaHasta(hoy);
            setPagina(1);
          }}
          className="rounded-xl bg-[#7A1010] px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-[#5f0c0c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A1010] motion-reduce:transition-none"
        >
          Ver pedidos de hoy
        </button>

        <button
          type="button"
          onClick={() => {
            const hasta = obtenerFechaLima();
            const desde = new Date();
            desde.setDate(desde.getDate() - 30);

            setFechaDesde(obtenerFechaLima(desde));
            setFechaHasta(hasta);
            setPagina(1);
          }}
          className="rounded-xl border border-[#7A1010] bg-white px-4 py-2.5 font-semibold text-[#7A1010] transition hover:bg-red-50 motion-reduce:transition-none"
        >
          Ver últimos 30 días
        </button>

        {errorRango && (
          <p className="text-sm font-semibold text-red-600">{errorRango}</p>
        )}
      </div>

      {pedidos.length === 0 && (
        <section
          role="status"
          className="mb-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center shadow-sm"
        >
          <div className="mb-3 text-4xl" aria-hidden="true">
            🍽️
          </div>
          <h2 className="text-lg font-bold text-slate-800">
            No hay pedidos para estas fechas
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Prueba con otro rango. Los pedidos nuevos aparecerán aquí automáticamente.
          </p>
        </section>
      )}

      <div
        className={`grid grid-cols-1 items-start gap-4 ${
          pedidos.length === 1
            ? 'mx-auto w-full max-w-2xl'
            : 'md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {pedidos.map((pedido) => (
          <PedidoCard
            key={pedido.id}
            pedido={pedido}
            esAdministradora={esAdministradora}
            motorizados={motorizados}
            motorizadoSeleccionado={motorizadoSeleccionado[pedido.id]}
            historialAbierto={historialPedidoAbierto === pedido.id}
            historial={historialPedido}
            cargandoHistorial={cargandoHistorial}
            errorHistorial={errorHistorial}
            formatearFecha={formatearFechaPedido}
            onCambiarEstado={cambiarEstado}
            onSeleccionarMotorizado={(pedidoId, motorizadoId) =>
              setMotorizadoSeleccionado((actual) => ({
                ...actual,
                [pedidoId]: motorizadoId
              }))
            }
            onAsignarMotorizado={asignarMotorizado}
            onAbrirHistorial={abrirHistorialPedido}
            onAnularPedido={anularPedido}
          />
        ))}
      </div>
      <PaginacionPedidos
        pagina={pagina}
        totalPaginas={totalPaginas}
        totalPedidos={totalPedidos}
        onCambiarPagina={setPagina}
      />
    </div>
  );
}
