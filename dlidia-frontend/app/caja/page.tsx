'use client';
import { useEffect, useState } from 'react';
import AdminNav from '../../components/AdminNav';
import * as jwtDecodeModule from 'jwt-decode';
import { apiFetch } from '@/lib/apiClient';

interface Venta {
  id: number;
  origen: string;
  tipo_entrega: string;
  total: number;
  metodo_pago: string;
  fecha_creacion: string;
  detalles: DetalleVenta[]; 
}

interface PedidoPendiente {
  id: number;
  estado: string;
  origen: string;
  tipo_entrega: string;
  total: number | string;
  fecha_creacion: string;
  detalles: DetalleVenta[];
}

interface DetalleVenta {
  id: number;
  nombre: string;
  cantidad: number;
  subtotal: number;
}

interface CierreCaja {
  cierre_id: number;
  usuario_id: number;
  usuario: string;
  fecha_cierre: string;
  monto_esperado: number | string;
  monto_contado: number | string;
  diferencia: number | string;
  observacion: string | null;
}

interface AnulacionCaja {
  historial_id: number;
  pedido_id: number;
  origen: string;
  tipo_entrega: string;
  total: number | string;
  nombre_cliente: string | null;
  estado_anterior: string | null;
  fecha_anulacion: string;
  usuario: string | null;
}

const obtenerFechaLocal = () => {
    const hoy = new Date();
    const año = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');

    return `${año}-${mes}-${dia}`;
  };

export default function CuadreCaja() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [pedidosPendientes, setPedidosPendientes] = useState<PedidoPendiente[]>([]);
  const [metodosSeleccionados, setMetodosSeleccionados] = useState<Record<number, string>>({});
  const [pedidoCobrando, setPedidoCobrando] = useState<number | null>(null);
  const [cargandoPendientes, setCargandoPendientes] = useState(false);  
  const [total, setTotal] = useState(0);
  const [fechaDesde, setFechaDesde] = useState(obtenerFechaLocal());
  const [fechaHasta, setFechaHasta] = useState(obtenerFechaLocal());
  const [autorizado, setAutorizado] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [montoContado, setMontoContado] = useState('');
  const [observacionCierre, setObservacionCierre] = useState('');
  const [cerrandoCaja, setCerrandoCaja] = useState(false);
  const [cierreRegistrado, setCierreRegistrado] = useState<CierreCaja | null>(null);
  const [historialCierres, setHistorialCierres] = useState<CierreCaja[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState('');
  const [anulaciones, setAnulaciones] = useState<AnulacionCaja[]>([]);
  const [cargandoAnulaciones, setCargandoAnulaciones] = useState(false);
  const [errorAnulaciones, setErrorAnulaciones] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('dlidia_token');
    if (!token) {
      setAutorizado(false);
      return;
    }

    try {
      const decoded: any = (jwtDecodeModule as any).jwtDecode(token);
      if (decoded.rol !== 'Cajero' && decoded.rol !== 'Administradora') {
        setAutorizado(false);
        return;
      }
    } catch (error) {
      setAutorizado(false);
      return;
    }

    if (fechaDesde && fechaHasta && fechaDesde <= fechaHasta) {
      cargarCaja();
      cargarAnulaciones();
    }

    cargarPedidosPendientes();
    cargarHistorialCierres();
  }, [fechaDesde, fechaHasta]);

  const cargarCaja = async () => {
    setCargando(true);

    try {
      const params = new URLSearchParams({
        desde: fechaDesde,
        hasta: fechaHasta
      });

      const data = await apiFetch<{
        ventas: Venta[];
        total: number;
      }>(`/api/pedidos/caja?${params.toString()}`);

      if (!Array.isArray(data.ventas)) {
        throw new Error('La API devolvió una lista de ventas inválida.');
      }

      setVentas(data.ventas);
      setTotal(Number(data.total) || 0);
    } catch (error) {
      console.error('Error al cargar la caja:', error);
    } finally {
      setCargando(false);
    }
  };


  const cargarPedidosPendientes = async () => {
    setCargandoPendientes(true);

    try {
      const data = await apiFetch<PedidoPendiente[]>(
        '/api/pedidos/caja/pendientes-pago'
      );

      if (!Array.isArray(data)) {
        throw new Error('La API devolvió una lista de pedidos pendientes inválida.');
      }

      setPedidosPendientes(data);
    } catch (error) {
      console.error('Error al cargar pedidos pendientes:', error);
    } finally {
      setCargandoPendientes(false);
    }
  };

  const cargarHistorialCierres = async () => {
    setCargandoHistorial(true);
    setErrorHistorial('');

    const token = localStorage.getItem('dlidia_token');

    if (!token) {
      setErrorHistorial('Tu sesión expiró. Inicia sesión nuevamente.');
      setCargandoHistorial(false);
      return;
    }

    try {
      const data = await apiFetch<CierreCaja[]>(
        '/api/pedidos/caja/cierres'
      );

      if (!Array.isArray(data)) {
        throw new Error('La API devolvió un historial de cierres inválido.');
      }

      const decoded: any = (jwtDecodeModule as any).jwtDecode(token);
      const usuarioIdActual = Number(decoded.id);

      const cierreDeHoy = data.find((cierre: CierreCaja) => {
        const fechaDelCierre = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'America/Lima',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).format(new Date(cierre.fecha_cierre));

        return (
          Number(cierre.usuario_id) === usuarioIdActual &&
          fechaDelCierre === obtenerFechaLocal()
        );
      });

      setCierreRegistrado(cierreDeHoy ?? null);

      setHistorialCierres(data);
    } catch (error) {
      setErrorHistorial(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al cargar el historial'
      );
    } finally {
      setCargandoHistorial(false);
    }
  };

  const cargarAnulaciones = async () => {
    setCargandoAnulaciones(true);
    setErrorAnulaciones('');

    try {
      const params = new URLSearchParams({
        desde: fechaDesde,
        hasta: fechaHasta
      });

      const data = await apiFetch<AnulacionCaja[]>(
        `/api/pedidos/caja/anulaciones?${params.toString()}`
      );

      if (!Array.isArray(data)) {
        throw new Error('La API devolvió una lista de anulaciones inválida.');
      }

      setAnulaciones(data);
    } catch (error) {
      setErrorAnulaciones(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al cargar las anulaciones.'
      );
    } finally {
      setCargandoAnulaciones(false);
    }
  };

  const registrarPago = async (pedidoId: number) => {
    const metodoPago = metodosSeleccionados[pedidoId] || 'Efectivo';

    setPedidoCobrando(pedidoId);

    try {
      await apiFetch<unknown>(`/api/pedidos/${pedidoId}/pagos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ metodoPago })
      });

      await cargarPedidosPendientes();
      await cargarCaja();

      alert('Pago registrado correctamente.');
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al registrar el pago.'
      );
    } finally {
      setPedidoCobrando(null);
    }
  };
  
const registrarCierre = async () => {
    if (
      fechaDesde !== obtenerFechaLocal() ||
      fechaHasta !== obtenerFechaLocal()
    ) {
      alert(
        'Solo puedes registrar el cierre cuando Desde y Hasta corresponden al día actual.'
      );
      return;
    }

    if (
      montoContado.trim() === '' ||
      !Number.isFinite(Number(montoContado)) ||
      Number(montoContado) < 0
    ) {
      alert('Ingresa un monto contado válido, mayor o igual a cero.');
      return;
    }

    setCerrandoCaja(true);

    try {
      const data = await apiFetch<{ cierre: CierreCaja }>(
        '/api/pedidos/caja/cierre',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            montoContado: Number(montoContado),
            observacion: observacionCierre
          })
        }
      );

      setCierreRegistrado(data.cierre);
      alert('Cierre de caja registrado correctamente.');
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al cerrar la caja.'
      );
    } finally {
      setCerrandoCaja(false);
    }
  };

  if (!autorizado) {
    return <div className="p-8 text-center text-red-600 font-bold">Acceso Denegado. Solo personal de Caja.</div>;
  }

  return (
    <div className="bg-gray-100 min-h-screen font-sans pb-10">
      <div className="p-8">
        <AdminNav />

        <div className="max-w-6xl mx-auto mt-8 animate-fade-in-up">
          <div className="mb-8 overflow-hidden rounded-2xl border border-gray-200 border-t-4 border-t-red-600 bg-white shadow-sm">
            <div className="flex flex-col gap-2 px-6 pb-5 pt-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-red-600">
                Administración · Caja
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
                Cuadre de Caja
              </h1>
              <p className="text-sm text-gray-500">
                Revisa ingresos, pagos y cierres según el periodo seleccionado.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-gray-100 bg-gray-50/70 p-6 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-bold text-gray-700">
                Desde
                <input
                  type="date"
                  value={fechaDesde}
                  max={fechaHasta}
                  onChange={(e) => setFechaDesde(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 font-semibold text-gray-800 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-bold text-gray-700">
                Hasta
                <input
                  type="date"
                  value={fechaHasta}
                  min={fechaDesde}
                  onChange={(e) => setFechaHasta(e.target.value)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 font-semibold text-gray-800 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100"
                />
              </label>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="min-h-[150px] rounded-2xl bg-gradient-to-br from-green-600 to-green-800 p-6 text-white shadow-md transition duration-200 hover:-translate-y-1 hover:shadow-lg">
              <p className="text-sm font-bold text-green-100">Ingresos Totales (S/)</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight">
                S/ {total.toFixed(2)}
              </p>
              <p className="mt-2 text-xs font-medium text-green-100">
                Ventas del periodo seleccionado
              </p>
            </div>

            <div className="min-h-[150px] rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
              <p className="text-sm font-bold text-gray-500">Total de pedidos</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight text-gray-900">
                {ventas.length}
              </p>
              <p className="mt-2 text-xs font-medium text-gray-500">
                Ventas registradas en el periodo
              </p>
            </div>

            <div className="min-h-[150px] rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md">
              <p className="text-sm font-bold text-gray-500">Ticket promedio</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight text-blue-600">
                S/ {ventas.length > 0 ? (total / ventas.length).toFixed(2) : '0.00'}
              </p>
              <p className="mt-2 text-xs font-medium text-gray-500">
                Promedio por pedido
              </p>
            </div>
          </div>

          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-gray-900">
                Pedidos pendientes de pago
              </h2>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  pedidosPendientes.length > 0
                    ? 'bg-[#fff5d6] text-[#7A1010]'
                    : 'bg-green-50 text-green-700'
                }`}
              >
                {pedidosPendientes.length}{' '}
                {pedidosPendientes.length === 1
                  ? 'pedido pendiente'
                  : 'pedidos pendientes'}
              </span>
            </div>

            {cargandoPendientes ? (
              <p className="text-gray-500">Cargando pedidos pendientes...</p>
            ) : pedidosPendientes.length === 0 ? (
              <p className="text-gray-500">No hay pedidos pendientes de pago.</p>
            ) : (
              <div className="space-y-4">
                {pedidosPendientes.map((pedido) => (
                  <div
                    key={pedido.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-gray-200 rounded-xl p-4"
                  >
                    <div>
                      <p className="font-bold text-gray-900">Pedido #{pedido.id}</p>
                      <p className="text-sm text-gray-500">
                        {pedido.tipo_entrega} · Estado: {pedido.estado}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Creado el{' '}
                        {new Date(pedido.fecha_creacion).toLocaleString('es-PE', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: 'America/Lima',
                        })}
                      </p>
                      {pedido.detalles?.length > 0 && (
                        <ul className="mt-2 space-y-1 text-sm text-gray-600">
                          {pedido.detalles.map((detalle) => (
                            <li key={detalle.id}>
                              {detalle.cantidad}x {detalle.nombre}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="font-extrabold text-green-700">
                        S/ {Number(pedido.total).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <label className="flex flex-col gap-1 text-sm font-semibold text-gray-700">
                        <span>Método de pago</span>

                        <select
                          value={metodosSeleccionados[pedido.id] || 'Efectivo'}
                          onChange={(e) =>
                            setMetodosSeleccionados((actuales) => ({
                              ...actuales,
                              [pedido.id]: e.target.value
                            }))
                          }
                          className="min-w-[180px] rounded-lg border border-gray-400 bg-white px-3 py-2 text-gray-900 font-semibold focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-200"
                          style={{ color: '#111827', backgroundColor: '#ffffff', opacity: 1 }}
                        >
                          <option value="Efectivo">Efectivo</option>
                          <option value="Yape">Yape</option>
                          <option value="Plin">Plin</option>
                          <option value="Tarjeta">Tarjeta</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </label>

                      <button
                        onClick={() => registrarPago(pedido.id)}
                        disabled={pedidoCobrando === pedido.id}
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-green-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-300 disabled:cursor-wait disabled:opacity-60"
                        style={{
                          height: '44px',
                          minHeight: '44px',
                          width: 'auto',
                          padding: '0 16px',
                          fontSize: '15px',
                          lineHeight: '20px'
                        }}
                      >
                        {pedidoCobrando === pedido.id
                          ? 'Registrando...'
                          : 'Registrar pago'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-extrabold text-gray-900 mb-2">
              Cierre de caja
            </h2>
            <p className="text-sm text-gray-500 mb-5">
              Ingresa el efectivo que contaste físicamente. El sistema lo comparará
              con los pagos en efectivo confirmados del día actual.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
                Efectivo contado (S/)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={montoContado}
                  onChange={(e) => setMontoContado(e.target.value)}
                  placeholder="Ejemplo: 150.00"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-semibold text-gray-700">
                Observación (opcional)
                <input
                  type="text"
                  value={observacionCierre}
                  onChange={(e) => setObservacionCierre(e.target.value)}
                  placeholder="Ejemplo: Todo conforme"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
                />
              </label>
            </div>

            {montoContado.trim() === '' && !cierreRegistrado && (
              <p className="mt-3 text-sm text-gray-500">
                Ingresa el efectivo contado para habilitar el cierre.
              </p>
            )}

            {(fechaDesde !== obtenerFechaLocal() || fechaHasta !== obtenerFechaLocal()) && (
              <p className="mt-3 text-sm text-amber-700">
                Seleccionaste un rango distinto de hoy. El cierre solo se registra cuando el rango corresponde al día actual.
              </p>
            )}

            <button
              type="button"
              onClick={registrarCierre}
              disabled={
                cerrandoCaja ||
                cierreRegistrado !== null ||
                fechaDesde !== obtenerFechaLocal() ||
                fechaHasta !== obtenerFechaLocal() ||
                montoContado.trim() === '' ||
                !Number.isFinite(Number(montoContado)) ||
                Number(montoContado) < 0
              }
              className="mt-5 rounded-lg bg-red-600 px-5 py-3 font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 disabled:opacity-100"
            >
              {cerrandoCaja
                ? 'Registrando cierre...'
                : cierreRegistrado
                  ? 'Caja cerrada'
                  : 'Registrar cierre de caja'}
            </button>

            {cierreRegistrado && (
              <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-gray-800">
                <p className="font-bold text-green-800">Cierre registrado</p>
                <p>Monto esperado en efectivo: S/ {Number(cierreRegistrado.monto_esperado).toFixed(2)}</p>
                <p>Monto contado: S/ {Number(cierreRegistrado.monto_contado).toFixed(2)}</p>
                <p className="font-bold">
                  Diferencia: S/ {Number(cierreRegistrado.diferencia).toFixed(2)}
                </p>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-extrabold text-gray-900 mb-4">
              Historial de cierres de caja
            </h2>

            {cargandoHistorial ? (
              <p className="text-gray-500">Cargando historial...</p>
            ) : errorHistorial ? (
              <p className="text-red-600">{errorHistorial}</p>
            ) : historialCierres.length === 0 ? (
              <p className="text-gray-500">Todavía no hay cierres registrados.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-sm uppercase border-b">
                      <th className="p-3">Fecha</th>
                      <th className="p-3">Usuario</th>
                      <th className="p-3 text-right">Esperado</th>
                      <th className="p-3 text-right">Contado</th>
                      <th className="p-3 text-right">Diferencia</th>
                      <th className="p-3">Observación</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {historialCierres.map((cierre) => (
                      <tr key={cierre.cierre_id} className="hover:bg-gray-50">
                        <td className="p-3 text-gray-700">
                          {new Date(cierre.fecha_cierre).toLocaleDateString('es-PE', {
                            timeZone: 'America/Lima'
                          })}
                        </td>
                        <td className="p-3 text-gray-700">{cierre.usuario}</td>
                        <td className="p-3 text-right text-gray-700">
                          S/ {Number(cierre.monto_esperado).toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-gray-700">
                          S/ {Number(cierre.monto_contado).toFixed(2)}
                        </td>
                        <td className="p-3 text-right">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-sm font-bold ${
                              Number(cierre.diferencia) === 0
                                ? 'bg-green-50 text-green-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            S/ {Number(cierre.diferencia).toFixed(2)}
                          </span>
                        </td>
                        <td className="p-3 text-gray-700">
                          {cierre.observacion || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-xl font-extrabold text-gray-900">
                  Pedidos anulados
                </h2>
                <p className="text-sm text-gray-500">
                  Anulaciones registradas en el rango seleccionado.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-800">
                  <span className="font-semibold">Cantidad:</span> {anulaciones.length}
                </div>

                <div className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-800">
                  Monto anulado: S/ {
                    anulaciones
                      .reduce((suma, anulacion) => suma + (Number(anulacion.total) || 0), 0)
                      .toFixed(2)
                  }
                </div>
              </div>
            </div>

            {cargandoAnulaciones ? (
              <p className="text-gray-500">Cargando anulaciones...</p>
            ) : errorAnulaciones ? (
              <p className="text-red-600">{errorAnulaciones}</p>
            ) : anulaciones.length === 0 ? (
              <p className="rounded-lg bg-gray-50 p-4 text-gray-500">
                No hay pedidos anulados en el rango seleccionado.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-sm uppercase border-b">
                      <th className="p-3">Pedido</th>
                      <th className="p-3">Fecha de anulación</th>
                      <th className="p-3">Cliente</th>
                      <th className="p-3">Entrega</th>
                      <th className="p-3">Anulado por</th>
                      <th className="p-3 text-right">Monto anulado</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {anulaciones.map((anulacion) => (
                      <tr key={anulacion.historial_id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold text-gray-900">
                          #{anulacion.pedido_id}
                        </td>
                        <td className="p-3 text-gray-700">
                          {new Date(anulacion.fecha_anulacion).toLocaleString('es-PE', {
                            timeZone: 'America/Lima'
                          })}
                        </td>
                        <td className="p-3 text-gray-700">
                          {anulacion.nombre_cliente || 'Sin nombre'}
                        </td>
                        <td className="p-3 text-gray-700">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              anulacion.tipo_entrega?.toLowerCase().includes('delivery')
                                ? 'bg-blue-100 text-blue-700'
                                : anulacion.tipo_entrega?.toLowerCase().includes('llevar')
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {anulacion.tipo_entrega}
                          </span>
                        </td>
                        <td className="p-3 text-gray-700">
                          {anulacion.usuario || 'No identificado'}
                        </td>
                        <td className="p-3 text-right font-semibold text-red-700">
                            <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700">
                              S/ {Number(anulacion.total).toFixed(2)}
                            </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {anulaciones.length > 0 && (
              <p className="mt-4 text-sm text-gray-500">
                El monto anulado se muestra por separado y no forma parte de los ingresos.
              </p>
            )}
          </section>  

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-x-auto">
            <div className="px-6 pt-6 pb-3">
              <h2 className="text-xl font-extrabold text-gray-900">
                Ventas del periodo
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Pedidos con pago registrado dentro del rango seleccionado.
              </p>
            </div>
            {cargando ? (
              <div className="p-10 text-center text-gray-500 font-bold animate-pulse">Consultando base de datos...</div>
            ) : ventas.length === 0 ? (
              <div className="p-10 text-center text-gray-500 font-medium">No hay ventas registradas en el rango seleccionado.</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 text-sm uppercase tracking-wider border-b">
                    <th className="p-4 font-bold">ID Pedido</th>
                    <th className="p-4 font-bold">Hora</th>
                    <th className="p-4 font-bold">Tipo Entrega</th>
                    <th className="p-4 font-bold">Origen</th>
                    <th className="p-4 font-bold">Método de pago</th>
                    <th className="p-4 font-bold">Productos</th>
                    <th className="p-4 font-bold text-right">Total (S/)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ventas.map((venta) => (
                    <tr key={venta.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-4 font-bold text-gray-900">#{venta.id}</td>
                      <td className="p-4 text-gray-600">{new Date(venta.fecha_creacion).toLocaleTimeString()}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          venta.tipo_entrega === 'Delivery' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {venta.tipo_entrega}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600">{venta.origen}</td>
                      <td className="p-4 text-gray-600">{venta.metodo_pago}</td>
                      <td className="p-4 text-gray-600 min-w-52">
                        {venta.detalles?.length > 0 ? (
                          <ul className="space-y-1">
                            {venta.detalles.map((detalle) => (
                              <li key={detalle.id} className="text-sm">
                                {detalle.cantidad}x {detalle.nombre}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-xs italic text-gray-400">Sin detalle histórico</span>
                        )}
                      </td>
                      <td className="p-4 font-extrabold text-green-600 text-right">S/ {Number(venta.total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
