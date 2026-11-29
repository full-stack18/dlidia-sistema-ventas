'use client';

import type {
  HistorialEstadoPedido,
  Motorizado,
  Pedido
} from '../types/pedido';

interface PedidoCardProps {
  pedido: Pedido;
  esAdministradora: boolean;
  motorizados: Motorizado[];
  motorizadoSeleccionado?: string;
  historialAbierto: boolean;
  historial: HistorialEstadoPedido[];
  cargandoHistorial: boolean;
  errorHistorial: string;
  formatearFecha: (fecha: string) => string;
  onCambiarEstado: (pedidoId: number, nuevoEstado: string) => void;
  onSeleccionarMotorizado: (
    pedidoId: number,
    motorizadoId: string
  ) => void;
  onAsignarMotorizado: (pedidoId: number) => void;
  onAbrirHistorial: (pedidoId: number) => void;
  onAnularPedido: (pedidoId: number) => void;
}

export default function PedidoCard({
  pedido,
  esAdministradora,
  motorizados,
  motorizadoSeleccionado,
  historialAbierto,
  historial,
  cargandoHistorial,
  errorHistorial,
  formatearFecha,
  onCambiarEstado,
  onSeleccionarMotorizado,
  onAsignarMotorizado,
  onAbrirHistorial,
  onAnularPedido
}: PedidoCardProps) {
  const estilosEstado: Record<string, { borde: string; insignia: string }> = {
    Pendiente: {
      borde: 'border-amber-500',
      insignia: 'bg-amber-50 text-amber-700 ring-amber-200'
    },
    'En Preparación': {
      borde: 'border-orange-500',
      insignia: 'bg-orange-50 text-orange-700 ring-orange-200'
    },
    Listo: {
      borde: 'border-emerald-500',
      insignia: 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    },
    Asignado: {
      borde: 'border-violet-500',
      insignia: 'bg-violet-50 text-violet-700 ring-violet-200'
    },
    Recogido: {
      borde: 'border-indigo-500',
      insignia: 'bg-indigo-50 text-indigo-700 ring-indigo-200'
    },
    'En camino': {
      borde: 'border-sky-500',
      insignia: 'bg-sky-50 text-sky-700 ring-sky-200'
    },
    Entregado: {
      borde: 'border-green-600',
      insignia: 'bg-green-50 text-green-700 ring-green-200'
    },
    Cancelado: {
      borde: 'border-red-700',
      insignia: 'bg-red-50 text-red-700 ring-red-200'
    }
  };

const estiloEstado = estilosEstado[pedido.estado] ?? {
  borde: 'border-slate-400',
  insignia: 'bg-slate-100 text-slate-700 ring-slate-200'
};

const pasosCocina = ['Pendiente', 'En Preparación', 'Listo'];

const estadosPosteriores = [
  'Asignado',
  'Recogido',
  'En camino',
  'Entregado'
];

const progresoCocina =
  pedido.estado === 'Pendiente'
    ? 0
    : pedido.estado === 'En Preparación'
      ? 1
      : pedido.estado === 'Listo' || estadosPosteriores.includes(pedido.estado)
        ? 2
        : -1;

  return (
    <article
      className={`group rounded-2xl border border-slate-200 border-l-4 ${estiloEstado.borde} bg-white p-5 text-slate-800 shadow-sm transition duration-200 ease-out hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none`}
    >
      <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Pedido #{pedido.id}
        </h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${estiloEstado.insignia}`}
        >
          {pedido.estado}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Origen
          </p>
          <p className="mt-1 font-medium text-slate-800">{pedido.origen}</p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Creado
          </p>
          <p className="mt-1 text-sm font-medium text-slate-800">
            {formatearFecha(pedido.fecha_creacion)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Tipo de entrega
          </p>
          <span
            className={`mt-1 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
              pedido.tipo_entrega.toLowerCase().includes('delivery')
                ? 'bg-blue-100 text-blue-700'
                : pedido.tipo_entrega.toLowerCase().includes('llevar')
                  ? 'bg-orange-100 text-orange-700'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {pedido.tipo_entrega}
          </span>
        </div>
      </div>

      {progresoCocina >= 0 && (
        <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Progreso de cocina
            </span>
            <span className="text-xs font-semibold text-red-800">
              {pedido.estado}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {pasosCocina.map((paso, indice) => (
              <div key={paso}>
                <div
                  className={`h-1.5 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                    indice <= progresoCocina ? 'bg-[#7A1010]' : 'bg-slate-200'
                  }`}
                />
                <p className="mt-1.5 text-center text-[10px] font-medium text-slate-500 sm:text-xs">
                  {paso}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {pedido.detalles?.length > 0 && (
        <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
            Productos
          </p>
          <ul className="space-y-2">
            {pedido.detalles.map((detalle) => (
              <li
                key={detalle.id}
                className="flex justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-gray-800">
                    {detalle.cantidad}x {detalle.nombre}
                  </p>
                  {detalle.observaciones && (
                    <p className="mt-1 text-xs text-gray-600">
                      Observación: {detalle.observaciones}
                    </p>
                  )}
                </div>
                <span className="font-bold text-gray-600">
                  S/ {Number(detalle.subtotal).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-2 text-lg font-bold text-green-600">
        Total: S/ {Number(pedido.total).toFixed(2)}
      </p>

      <div className="mt-4 flex gap-2">
        {pedido.estado === 'Pendiente' && (
          <button
            type="button"
            onClick={() => onCambiarEstado(pedido.id, 'En Preparación')}
            className="w-full rounded-xl bg-amber-500 py-2.5 font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-amber-600 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 motion-reduce:transform-none motion-reduce:transition-none"
          >
            Preparar
          </button>
        )}

        {pedido.estado === 'En Preparación' && (
          <button
            type="button"
            onClick={() => onCambiarEstado(pedido.id, 'Listo')}
            className="w-full rounded-xl bg-blue-600 py-2.5 font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 motion-reduce:transform-none motion-reduce:transition-none"
          >
            Marcar como listo
          </button>
        )}

        {pedido.estado === 'Listo' &&
          pedido.tipo_entrega === 'Delivery' &&
          esAdministradora && (
            <div className="flex w-full flex-col gap-2 sm:flex-row">
              <select
                value={motorizadoSeleccionado ?? ''}
                onChange={(event) =>
                  onSeleccionarMotorizado(pedido.id, event.target.value)
                }
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-800 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <option value="">Selecciona un motorizado</option>
                {motorizados.map((motorizado) => (
                  <option key={motorizado.id} value={motorizado.id}>
                    {motorizado.username}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => onAsignarMotorizado(pedido.id)}
                disabled={!motorizadoSeleccionado}
                className="rounded-xl bg-blue-700 px-4 py-2.5 font-semibold text-white shadow-sm transition duration-200 hover:bg-blue-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                Asignar
              </button>
            </div>
          )}

        {pedido.estado === 'Listo' &&
          pedido.tipo_entrega === 'Delivery' &&
          !esAdministradora && (
            <p className="w-full rounded bg-blue-50 py-2 text-center font-bold text-blue-600">
              🛵 Pedido listo; esperando asignación de motorizado
            </p>
          )}

        {pedido.estado === 'Listo' &&
          pedido.tipo_entrega !== 'Delivery' && (
            <button
              type="button"
              onClick={() => onCambiarEstado(pedido.id, 'Entregado')}
              className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 motion-reduce:transform-none motion-reduce:transition-none"
            >
              Marcar como entregado
            </button>
          )}
      </div>

      <button
        type="button"
        aria-expanded={historialAbierto}
        onClick={() => onAbrirHistorial(pedido.id)}
        className="mt-3 w-full rounded-xl border border-slate-200 bg-white py-2.5 font-semibold text-slate-700 shadow-sm transition duration-200 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 motion-reduce:transition-none"
      >
        {historialAbierto ? 'Ocultar historial' : 'Ver historial del pedido'}
      </button>

      {historialAbierto && (
        <section
          aria-label={`Historial del pedido ${pedido.id}`}
          className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
        >
          <h3 className="mb-3 font-bold text-gray-800">
            Trazabilidad del pedido
          </h3>

          {cargandoHistorial ? (
            <p className="text-sm text-gray-600">Cargando historial...</p>
          ) : errorHistorial ? (
            <p role="alert" className="text-sm font-medium text-red-600">
              {errorHistorial}
            </p>
          ) : historial.length === 0 ? (
            <p className="text-sm text-gray-600">
              El pedido aún no tiene cambios de estado registrados.
            </p>
          ) : (
            <ol className="space-y-3">
              {historial.map((evento) => (
                <li
                  key={evento.id}
                  className="border-l-2 border-[#7A1010] pl-3"
                >
                  <p className="font-semibold text-gray-800">
                    {evento.estado_anterior ?? 'Creado'} → {evento.estado_nuevo}
                  </p>
                  <p className="text-sm text-gray-600">
                    {formatearFecha(evento.fecha_cambio)} · Responsable:{' '}
                    {evento.usuario}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {esAdministradora &&
        !['Entregado', 'Cancelado'].includes(pedido.estado) && (
          <button
            type="button"
            onClick={() => onAnularPedido(pedido.id)}
            className="mt-3 w-full rounded-xl bg-red-600 py-2.5 font-bold text-white shadow-sm transition duration-200 hover:bg-red-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 motion-reduce:transition-none"
          >
            Anular pedido
          </button>
        )}
    </article>
  );
}