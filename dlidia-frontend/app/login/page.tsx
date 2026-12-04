'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const data = await apiFetch<{
        token: string;
        usuario: { rol: string };
      }>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      localStorage.setItem('dlidia_token', data.token);

      if (data.usuario.rol === 'Motorizado') {
        router.push('/motorizado');
      } else {
        router.push('/cocina');
      }
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : '';

      setError(
        mensaje.includes('HTTP 401')
          ? 'Usuario o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.'
          : mensaje || 'No pudimos conectar con el servidor. Inténtalo nuevamente.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fffaf4] font-sans text-[#251615] lg:grid lg:grid-cols-[0.92fr_1.08fr]">
      <section className="relative isolate flex min-h-[340px] flex-col justify-between overflow-hidden bg-[#280c0c] px-7 py-8 text-white sm:px-12 sm:py-10 lg:min-h-screen lg:px-16 lg:py-14 xl:px-20">
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-24 -z-10 h-80 w-80 rounded-full bg-[#b51d20]/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -right-20 -z-10 h-96 w-96 rounded-full bg-[#e2a329]/10 blur-3xl" />

        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#f1b83b] shadow-[0_0_18px_#f1b83b]" />
          <span className="text-xs font-bold uppercase tracking-[0.28em] text-white/75">D’Lidia · Chifa y Pollería</span>
        </div>

        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center py-8 text-center lg:py-10">
          <div className="relative mb-7 w-40 overflow-hidden rounded-full border border-[#f3bd45]/60 bg-[#3a1110] shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:w-52 lg:mb-9 lg:w-60">
            <Image
              src="/logo.jpg"
              alt="Emblema de D’Lidia Chifa y Pollería"
              width={768}
              height={768}
              priority
              className="aspect-square h-auto w-full object-cover"
            />
          </div>
          <p className="mb-3 text-[11px] font-extrabold uppercase tracking-[0.32em] text-[#f1bd4b] sm:text-xs">El sabor de casa</p>
          <h1 className="max-w-lg text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            El buen sabor <span className="text-[#f0b63f]">nos reúne.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/65 sm:text-base sm:leading-7">
            Gestiona cada pedido con el cariño y la calidad que hacen especial a D’Lidia.
          </p>
        </div>

        <div className="hidden items-center justify-between border-t border-white/10 pt-5 text-xs text-white/45 sm:flex">
          <span>Hecho con sabor en Quilmaná</span>
          <span className="tracking-[0.2em] text-[#e1aa35]/75">SABOR · TRADICIÓN · CALIDAD</span>
        </div>
      </section>

      <section className="flex min-h-[calc(100vh-340px)] items-center justify-center px-6 py-12 sm:px-10 lg:min-h-screen lg:px-12 xl:px-20">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-8 lg:mb-10">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#efd9b7] bg-white px-3.5 py-2 text-xs font-bold text-[#8a4d28] shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#bc2025]" />
              Acceso para personal
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#281818] sm:text-4xl">Bienvenido de nuevo</h2>
            <p className="mt-2 text-sm leading-6 text-[#766965] sm:text-base">
              Ingresa tus credenciales para continuar con tu jornada.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-bold text-[#372522]">Usuario</label>
              <div className="group flex h-14 items-center gap-3 rounded-xl border border-[#e7ddd2] bg-white px-4 shadow-sm transition focus-within:border-[#bc2025] focus-within:ring-4 focus-within:ring-[#bc2025]/10">
                <UserRound aria-hidden="true" className="h-5 w-5 shrink-0 text-[#9b8d84] transition group-focus-within:text-[#bc2025]" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Tu usuario"
                  className="h-full w-full bg-transparent text-sm text-[#2e211e] outline-none placeholder:text-[#b2a8a1]"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-bold text-[#372522]">Contraseña</label>
              <div className="group flex h-14 items-center gap-3 rounded-xl border border-[#e7ddd2] bg-white px-4 shadow-sm transition focus-within:border-[#bc2025] focus-within:ring-4 focus-within:ring-[#bc2025]/10">
                <LockKeyhole aria-hidden="true" className="h-5 w-5 shrink-0 text-[#9b8d84] transition group-focus-within:text-[#bc2025]" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  className="h-full w-full bg-transparent text-sm text-[#2e211e] outline-none placeholder:text-[#b2a8a1]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="rounded-md p-1 text-[#9b8d84] transition hover:text-[#bc2025] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bc2025]"
                >
                  {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-5 text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="group mt-2 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#bd1e24] px-5 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(189,30,36,0.22)] transition hover:bg-[#a9181d] hover:shadow-[0_12px_28px_rgba(189,30,36,0.3)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#bd1e24] disabled:cursor-wait disabled:opacity-75"
            >
              {isSubmitting ? 'Ingresando…' : 'Ingresar al sistema'}
              {!isSubmitting && <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
            </button>
          </form>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs font-medium text-[#8d8078]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#9b7127]" />
            Acceso seguro para el equipo D’Lidia
          </div>
          <p className="mt-10 text-center text-xs text-[#a59a92] sm:hidden">Hecho con sabor en Quilmaná</p>
        </div>
      </section>
    </main>
  );
}
