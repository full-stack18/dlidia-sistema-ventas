'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import * as jwtDecodeModule from 'jwt-decode';
import {
  BarChart3,
  Bike,
  ClipboardList,
  LogOut,
  UtensilsCrossed,
  Wallet,
  Menu,
  X
} from 'lucide-react';

export default function AdminNav() {
  const router = useRouter();
  const pathname = usePathname();

  const [rol, setRol] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('dlidia_token');

    if (token) {
      try {
        const decoded: any = (jwtDecodeModule as any).jwtDecode(token);
        setRol(decoded.rol);
        setNombre(decoded.username);
      } catch (error) {
        console.error('Error decodificando token', error);
      }
    }
  }, []);

  const cerrarSesion = () => {
    localStorage.removeItem('dlidia_token');
    router.push('/login');
  };

  const rutaActiva = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const claseEnlace = (href: string) =>
  `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
    rutaActiva(href)
      ? 'bg-[#DCA11D] text-[#641414] shadow-sm ring-1 ring-[#F2C14E]'
      : 'text-white/90 hover:bg-white/10 hover:text-[#DCA11D]'
  }`;

  return (
    <nav className="relative mb-6 rounded-2xl border border-[#7A1010] border-b-4 border-b-[#DCA11D] bg-gradient-to-r from-[#5a0c0c] to-[#7A1010] px-5 py-3 text-white shadow-lg">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 flex-col leading-tight">
          <span className="text-xl font-extrabold tracking-wide text-[#DCA11D]">
            D&apos; LIDIA
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
            Chifa y pollería
          </span>
        </Link>

        <div className="hidden items-center gap-1 xl:flex">
          {rol !== 'Motorizado' && (
            <>
              <Link href="/cocina" className={claseEnlace('/cocina')}>
                <ClipboardList size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>Panel de Pedidos</span>
              </Link>

              <Link href="/caja" className={claseEnlace('/caja')}>
                <Wallet size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>Cuadre de Caja</span>
              </Link>
            </>
          )}

          {rol === 'Administradora' && (
            <Link href="/admin" className={claseEnlace('/admin')}>
              <UtensilsCrossed size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Mantenimiento de Carta</span>
            </Link>
          )}

          <Link href="/analitica" className={claseEnlace('/analitica')}>
            <BarChart3 size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Análisis</span>
          </Link>

          {rol === 'Motorizado' && (
            <span className="rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
              <Bike size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Ruta Activa</span>
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 xl:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 font-extrabold text-red-800">
              {nombre.charAt(0).toUpperCase() || 'U'}
            </span>
            <span className="whitespace-nowrap text-sm text-gray-600">
              {nombre}
              <span className="ml-1 text-gray-400">· {rol}</span>
            </span>
          </div>

          <button
            onClick={cerrarSesion}
            className="hidden min-w-[150px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-800 xl:inline-flex"
          >
            <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>

          <button
            type="button"
            aria-expanded={menuAbierto}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuAbierto(!menuAbierto)}
            className="flex items-center gap-2 rounded-lg border border-white/40 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-white/10 xl:hidden"
          >
            {menuAbierto ? (
              <>
                <X size={18} aria-hidden="true" />
                <span>Cerrar</span>
              </>
            ) : (
              <>
                <Menu size={18} aria-hidden="true" />
                <span>Menú</span>
              </>
            )}
          </button>
        </div>
      </div>

      {menuAbierto && (
        <div className="mt-4 grid gap-2 border-t border-gray-200 pt-4 xl:hidden">
          {rol !== 'Motorizado' && (
            <>
              <Link
                href="/cocina"
                onClick={() => setMenuAbierto(false)}
                className={claseEnlace('/cocina')}
              >
                <ClipboardList size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>Panel de Pedidos</span>
              </Link>

              <Link
                href="/caja"
                onClick={() => setMenuAbierto(false)}
                className={claseEnlace('/caja')}
              >
                <Wallet size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>Cuadre de Caja</span>
              </Link>
            </>
          )}

          {rol === 'Administradora' && (
            <Link
              href="/admin"
              onClick={() => setMenuAbierto(false)}
              className={claseEnlace('/admin')}
            >
              <UtensilsCrossed size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Mantenimiento de Carta</span>
            </Link>
          )}

          <Link
            href="/analitica"
            onClick={() => setMenuAbierto(false)}
            className={claseEnlace('/analitica')}
          >
            <BarChart3 size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Análisis</span>
          </Link>

          {rol === 'Motorizado' && (
            <span className="rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
              <Bike size={18} strokeWidth={2.2} aria-hidden="true" />
              <span>Ruta Activa</span>
            </span>
          )}

          <div className="mt-2 flex flex-col gap-3 border-t border-gray-200 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-white/75">
              Usuario: <strong className="text-white">{nombre}</strong>
              <span className="ml-1 text-white/70">({rol})</span>
            </span>

            <button
              onClick={cerrarSesion}
              className="inline-flex min-w-[150px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-800"
            >
              <LogOut size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}