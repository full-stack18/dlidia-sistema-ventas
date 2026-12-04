'use client';
import * as jwtDecodeModule from 'jwt-decode';
import { useEffect, useState } from 'react';
import AdminNav from '../../components/AdminNav';
import { apiFetch } from '@/lib/apiClient';

interface Plato {
  id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  precio_promocional?: number | null;
  promocion_activa?: boolean;
  fecha_inicio_promocion?: string | null;
  fecha_fin_promocion?: string | null;
  categoria: string;
  imagen_url?: string; // <-- AÑADE ESTA LÍNEA AQUÍ
}

export default function PanelAdministradora() {
  const [platos, setPlatos] = useState<Plato[]>([]);
  const [autorizado, setAutorizado] = useState(true);
  const [editando, setEditando] = useState<Plato | null>(null);

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [precioPromocional, setPrecioPromocional] = useState('');
  const [promocionActiva, setPromocionActiva] = useState(false);
  const [fechaInicioPromocion, setFechaInicioPromocion] = useState('');
  const [fechaFinPromocion, setFechaFinPromocion] = useState('');
  const [categoria, setCategoria] = useState('Pollería');
  const [imagenUrl, setImagenUrl] = useState('/platos/default.jpg');
  const [busquedaPlato, setBusquedaPlato] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');


  useEffect(() => {
    const token = localStorage.getItem('dlidia_token');
    if (!token) {
      setAutorizado(false);
      return;
    }

    try {
      const decoded: any = (jwtDecodeModule as any).jwtDecode(token);
      if (decoded.rol !== 'Administradora') {
        setAutorizado(false);
        return;
      }
    } catch (error) {
      setAutorizado(false);
      return;
    }

    cargarPlatos();
  }, []);

  const cargarPlatos = async () => {
    try {
      const data = await apiFetch<Plato[]>('/api/platos');
      setPlatos(data);
    } catch (error) {
      console.error("Error al cargar platos:", error);
    }
  };

  const guardarPlato = async (e: React.FormEvent) => {
    e.preventDefault();

    const ruta = editando
      ? `/api/platos/${editando.id}`
      : '/api/platos';
    const method = editando ? 'PUT' : 'POST';

    const valorPromocional = precioPromocional.trim()
      ? Number(precioPromocional)
      : null;

    if (
      promocionActiva &&
      (valorPromocional === null ||
        valorPromocional <= 0 ||
        valorPromocional >= Number(precio))
    ) {
      alert('El precio promocional debe ser menor que el precio regular.');
      return;
    }
    if (
      fechaInicioPromocion &&
      fechaFinPromocion &&
      fechaFinPromocion < fechaInicioPromocion
    ) {
      alert('La fecha de fin debe ser igual o posterior a la fecha de inicio.');
      return;
    }

    try {
      await apiFetch<unknown>(ruta, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nombre,
          descripcion,
          precio: Number(precio),
          categoria,
          precio_promocional: promocionActiva ? valorPromocional : null,
          promocion_activa: promocionActiva,
          fecha_inicio_promocion: promocionActiva
            ? fechaInicioPromocion || null
            : null,
          fecha_fin_promocion: promocionActiva
            ? fechaFinPromocion || null
            : null,
          imagen_url: imagenUrl
        })
      });

      setNombre('');
      setDescripcion('');
      setPrecio('');
      setPrecioPromocional('');
      setPromocionActiva(false);
      setFechaInicioPromocion('');
      setFechaFinPromocion('');
      setCategoria('Pollería');
      setEditando(null);
      setImagenUrl('/platos/default.jpg');
      cargarPlatos();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : 'No se pudo guardar el plato.'
      );
    }
  };

  const eliminarPlato = async (id: number) => {
    if (!confirm('¿Seguro que deseas ocultar este plato del E-commerce?')) return;

    try {
      await apiFetch<unknown>(`/api/platos/${id}`, {
        method: 'DELETE'
      });

      cargarPlatos();
    } catch (error) {
      alert(
        error instanceof Error ? error.message : 'No se pudo ocultar el plato.'
      );
    }
  };

 const editarPlato = (plato: Plato) => {
    setEditando(plato);
    setNombre(plato.nombre);
    setDescripcion(plato.descripcion || '');
    setPrecio(plato.precio.toString());
    setPrecioPromocional(
      plato.precio_promocional != null
        ? String(plato.precio_promocional)
        : ''
    );
    setPromocionActiva(Boolean(plato.promocion_activa));
    setFechaInicioPromocion(plato.fecha_inicio_promocion ?? '');
    setFechaFinPromocion(plato.fecha_fin_promocion ?? '');
    setCategoria(plato.categoria);
    setImagenUrl(plato.imagen_url || '/platos/default.jpg'); // <-- CARGAMOS LA IMAGEN
  };

  if (!autorizado) {
    return <div className="p-8 text-center text-red-600 font-bold">Acceso Denegado. Por favor, inicie sesión con una cuenta de Administrador.</div>;
  }

  const platosFiltrados = platos.filter((plato) => {
    const texto = `${plato.nombre} ${plato.descripcion ?? ''}`.toLowerCase();
    const coincideTexto = texto.includes(busquedaPlato.trim().toLowerCase());
    const coincideCategoria =
      categoriaFiltro === 'Todas' || plato.categoria === categoriaFiltro;

    return coincideTexto && coincideCategoria;
  });

  return (
    <div className="min-h-screen bg-[#f5f3ef] px-4 py-5 font-sans text-slate-900 sm:px-6 lg:px-8">
      <AdminNav />
      <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-red-600">
            Administración de carta
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Mantenimiento de carta
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Registra, actualiza y oculta los platos disponibles para tus clientes.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Platos en la carta</p>
          <p className="text-2xl font-bold text-slate-900">{platos.length}</p>
        </div>
      </section>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/3 bg-white p-6 rounded-xl shadow-lg h-fit border-t-4 border-red-600">
          <h2 className="text-xl font-bold mb-4 text-gray-800">{editando ? 'Editar Plato Existente' : 'Registrar Nuevo Plato'}</h2>
          <form onSubmit={guardarPlato} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Nombre del plato</label>
              <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} required className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100" placeholder="Ej. Caldo de Gallina" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Descripción</label>
              <input type="text" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100" placeholder="Ingredientes o detalles..." />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Precio (S/)</label>
              <input type="number" step="0.10" value={precio} onChange={(e) => setPrecio(e.target.value)} required className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-gray-700">
                Precio promocional (S/)
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={precioPromocional}
                onChange={(e) => {
                  const valor = e.target.value;
                  setPrecioPromocional(valor);

                  if (!valor.trim()) {
                    setPromocionActiva(false);
                  }
                }}
                className="w-full rounded border p-2 text-gray-900"
                placeholder="Opcional"
              />

              <label className="mt-2 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={promocionActiva}
                  disabled={!precioPromocional.trim()}
                  onChange={(e) => setPromocionActiva(e.target.checked)}
                />
                Activar promoción
              </label>

              <p className="mt-1 text-xs text-gray-500">
                El precio promocional debe ser menor al precio regular.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-bold text-gray-700">
                  Inicio de promoción
                </label>
                <input
                  type="date"
                  value={fechaInicioPromocion}
                  onChange={(e) => setFechaInicioPromocion(e.target.value)}
                  disabled={!promocionActiva}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-bold text-gray-700">
                  Fin de promoción
                </label>
                <input
                  type="date"
                  min={fechaInicioPromocion || undefined}
                  value={fechaFinPromocion}
                  onChange={(e) => setFechaFinPromocion(e.target.value)}
                  disabled={!promocionActiva}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
                />
              </div>
            </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Categoría</label>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100">
                <option value="Pollería">Pollería</option>
                <option value="Chifa">Chifa</option>
                <option value="Bebidas">Bebidas</option>
                <option value="Extras">Extras</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">URL de la Imagen</label>
              <input 
                type="text" 
                value={imagenUrl} 
                onChange={(e) => setImagenUrl(e.target.value)} 
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100" 
                placeholder="Ej. /platos/pollo.jpg o https://..." 
              />
              <p className="text-xs text-gray-500 mt-1">Sube la foto a la carpeta public/platos y escribe aquí su nombre, o pega un link web.</p>
            </div>
            <button type="submit" className="mt-2 w-full rounded-xl bg-red-600 py-3 font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 motion-reduce:transform-none motion-reduce:transition-none">
              {editando ? 'Actualizar Precio/Datos' : 'Guardar en Catálogo'}
            </button>
            {editando && (
              <button type="button" onClick={() => {
                              setEditando(null);
                              setNombre('');
                              setDescripcion('');
                              setPrecio('');
                              setFechaInicioPromocion('');
                              setFechaFinPromocion('');
                              setCategoria('Pollería');
                              setImagenUrl('/platos/default.jpg');
                            }} 
              className="w-full bg-gray-400 text-white font-bold py-2 rounded-lg mt-2 hover:bg-gray-500">
                Cancelar Edición
              </button>
            )}
          </form>
        </div>

        <div className="flex-1">
          <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <input
              type="search"
              value={busquedaPlato}
              onChange={(event) => setBusquedaPlato(event.target.value)}
              placeholder="Buscar por plato o descripción..."
              aria-label="Buscar platos"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-red-600 focus:ring-4 focus:ring-red-100"
            />

            <select
              value={categoriaFiltro}
              onChange={(event) => setCategoriaFiltro(event.target.value)}
              aria-label="Filtrar por categoría"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 shadow-sm outline-none focus:border-red-600 focus:ring-4 focus:ring-red-100"
            >
              <option value="Todas">Todas las categorías</option>
              <option value="Pollería">Pollería</option>
              <option value="Chifa">Chifa</option>
              <option value="Bebidas">Bebidas</option>
              <option value="Extras">Extras</option>
            </select>
          </div>

          <p className="mb-3 text-sm text-slate-500">
            Mostrando{' '}
            <span className="font-semibold text-slate-800">
              {platosFiltrados.length}
            </span>{' '}
            de{' '}
            <span className="font-semibold text-slate-800">{platos.length}</span> platos
          </p>
          
          <div className="grid gap-4">
            {platosFiltrados.map((plato) => (
              <div
              key={plato.id}
              className="group flex flex-col gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <img
                  src={plato.imagen_url || '/platos/default.jpg'}
                  alt={plato.nombre}
                  className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover"
                />

                <div className="min-w-0">
                  <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    {plato.categoria}
                  </span>
                  <h3 className="mt-2 truncate text-lg font-bold text-slate-900">
                    {plato.nombre}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                    {plato.descripcion || 'Sin descripción'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                <span className="text-xl font-bold text-emerald-700">
                  S/ {Number(plato.precio).toFixed(2)}
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editarPlato(plato)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => eliminarPlato(plato.id)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    Ocultar
                  </button>
                </div>
              </div>
            </div>
            ))}
            {platosFiltrados.length === 0 && (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-slate-500">
                {platos.length === 0
                  ? 'Aún no hay platos registrados.'
                  : 'No se encontraron platos con esa búsqueda o categoría.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}