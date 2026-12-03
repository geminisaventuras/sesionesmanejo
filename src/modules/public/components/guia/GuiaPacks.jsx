// T-179: pasos guiados de /packs. El precio y los recargos llegan resueltos
// desde la vista; aquí solo se presenta el pack real y se emiten acciones.
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { duracionCurso, formatearMonto, textoPlano } from '../via/viaDatos';
import { kmDeCurso, sesionesDelPack } from '../packs-via/packsViaDatos';

function teoricosDe(pack) {
  if (Number.isInteger(pack?.teoricosCount) && pack.teoricosCount >= 0) return pack.teoricosCount;
  return Array.isArray(pack?.cursosTeoricosIncluidos) ? pack.cursosTeoricosIncluidos.length : 0;
}

export function GuiaEntradaPacks({ onElegir, onCatalogo, sedes = [] }) {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 pb-6 pt-5 sm:px-6">
      <div
        className="via-fade-in relative overflow-hidden rounded-[28px] p-5 text-white shadow-lg sm:p-7"
        style={{ background: 'linear-gradient(165deg,#111C33 0%,#0B1220 70%)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-10 h-52 w-52 rounded-full"
          style={{ background: 'radial-gradient(circle,rgba(37,99,235,.45),transparent 68%)' }}
        />
        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-blue-200">
          <Compass size={12} className="text-[#93C5FD]" aria-hidden="true" />
          <span>Packs de La Vía · 1 a 1</span>
        </div>

        <h1 className="mt-3 text-3xl font-black leading-[1.06] tracking-tight text-white sm:text-5xl">
          Ahorra y avanza con un pack de sesiones.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Combina tus etapas en una sola inscripción. Tu tutor te acompaña en cada sesión, con moto y
          casco incluidos, en una pista cerrada y sin tráfico.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-extrabold text-slate-100">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <UserCheck size={12} className="text-[#10B981]" aria-hidden="true" />
            1 a 1 privada
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <Bike size={12} className="text-blue-300" aria-hidden="true" />
            Moto y casco
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <ShieldCheck size={12} className="text-[#93C5FD]" aria-hidden="true" />
            Cero juicios
          </span>
        </div>

        <div className="mt-5 grid gap-2.5">
          <button
            type="button"
            onClick={onElegir}
            className="flex min-h-[64px] w-full cursor-pointer touch-manipulation items-center gap-3 rounded-2xl bg-[#2563EB] px-4 py-3 text-left text-white shadow-sm transition-all hover:bg-[#1D4ED8] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Compass size={19} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black">Ayúdame a elegir</span>
              <span className="mt-0.5 block text-[11px] font-semibold text-blue-100">
                2 preguntas y te digo qué pack encaja
              </span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCatalogo}
            className="flex min-h-[58px] w-full cursor-pointer touch-manipulation items-center gap-3 rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-left text-white transition-all hover:bg-white/10 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black">Ya sé lo que busco</span>
              <span className="mt-0.5 block text-[11px] font-semibold text-slate-300">
                Ver todos los packs y precios
              </span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-[11px] font-semibold text-slate-400">
          Son 2 preguntas. Puedes cambiarlas cuando quieras.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ['1', 'Responde 2 preguntas'],
          ['2', 'Elige sede y total'],
          ['3', 'Inscríbete'],
        ].map(([numero, texto]) => (
          <div key={numero} className="rounded-2xl border border-slate-200 bg-white p-2.5 text-center">
            <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[11px] font-black text-[#1D4ED8]">
              {numero}
            </span>
            <span className="mt-1.5 block text-[10px] font-extrabold leading-snug text-slate-600">
              {texto}
            </span>
          </div>
        ))}
      </div>

      {sedes.length > 0 && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-500">
          <MapPin size={13} className="text-[#93C5FD]" aria-hidden="true" />
          {sedes.length} {sedes.length === 1 ? 'sede disponible' : 'sedes disponibles'} para elegir
        </p>
      )}
    </section>
  );
}

export function GuiaRecomendacionPack({
  pack,
  calculo,
  motivos = [],
  anonimo = true,
  nuncaBicicleta = false,
  onCatalogo,
  onReset,
  onVerSesiones,
  errorPacks = null,
  onReintentarPacks,
}) {
  if (!pack) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
          <Package size={36} aria-hidden="true" className="mx-auto text-slate-400" />
          <h1 className="mt-3 text-xl font-black text-slate-900">No encontramos tu pack ideal</h1>
          <p className="mt-1 text-sm text-slate-600">
            {errorPacks || 'Con tus respuestas no dimos con el pack perfecto. Mira todos los packs disponibles.'}
          </p>
          {errorPacks && (
            <button
              type="button"
              onClick={onReintentarPacks}
              className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-slate-200 bg-white px-4 text-xs font-extrabold text-slate-700"
            >
              Reintentar
            </button>
          )}
          <div>
            <button
              type="button"
              onClick={onCatalogo}
              className="mt-3 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3 text-sm font-black text-white"
            >
              Ver todos los packs
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  const sesiones = sesionesDelPack(pack);
  const teoricos = teoricosDe(pack);
  const final = calculo && calculo.permitida !== false ? calculo.final : null;
  const base = calculo?.base;
  const ahorro = Number(calculo?.ahorro);
  const noDisponible = Boolean(calculo) && calculo.permitida === false;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in rounded-3xl border-2 border-[#2563EB] bg-white p-5 shadow-xl ring-4 ring-blue-500/15 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#047857]">
              <Sparkles size={11} aria-hidden="true" />
              Tu pack ideal
            </span>
            <h1 className="mt-2 break-words text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {pack.nombre}
            </h1>
            {pack.descripcion && (
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
                {textoPlano(pack.descripcion)}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            {noDisponible ? (
              <span className="text-xs font-bold text-[#9A3412]">No disponible en esta sede</span>
            ) : final != null ? (
              <>
                <div className="flex items-baseline justify-end gap-2">
                  {Number(ahorro) > 0 && base != null && (
                    <span className="text-sm font-bold tabular-nums text-slate-400 line-through">
                      ${formatearMonto(base)}
                    </span>
                  )}
                  <span className="text-2xl font-black tabular-nums text-slate-900">
                    ${formatearMonto(final)}
                    <span className="ml-0.5 text-[11px] font-bold text-slate-500">USD</span>
                  </span>
                </div>
                {Number(ahorro) > 0 && (
                  <span className="block text-[10px] font-black text-[#047857]">
                    Ahorras ${formatearMonto(ahorro)} ({calculo.porcentajeOff}% OFF)
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs font-bold text-slate-600">Precio a confirmar</span>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
            <Package size={12} className="text-[#2563EB]" aria-hidden="true" />
            {sesiones.length} {sesiones.length === 1 ? 'sesión' : 'sesiones'}
          </span>
          {teoricos > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
              <GraduationCap size={12} className="text-[#4F46E5]" aria-hidden="true" />
              {teoricos} {teoricos === 1 ? 'teórico digital' : 'teóricos digitales'}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
            <UserCheck size={12} className="text-[#10B981]" aria-hidden="true" />
            Privada 1 a 1
          </span>
        </div>

        {anonimo && teoricos > 0 && (
          <p className="mt-2 text-[10px] leading-snug text-slate-500">
            Los nombres de los teóricos se muestran al iniciar sesión.
          </p>
        )}

        {motivos.length > 0 && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Por qué este pack
            </h2>
            <ul className="mt-2 space-y-1.5">
              {motivos.map((motivo) => (
                <li key={motivo} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#047857]" aria-hidden="true" />
                  <span className="break-words">{motivo}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {nuncaBicicleta && (
          <div className="mt-3 rounded-2xl border border-orange-200 bg-[#FFF7ED] p-3.5">
            <p className="text-xs font-bold leading-relaxed text-[#9A3412]">
              Si nunca has manejado bicicleta, la sesión de 2 días de Equilibrio es el mejor
              inicio. Los packs actuales incluyen el Equilibrio de 1 día.
            </p>
            <button
              type="button"
              onClick={onVerSesiones}
              className="mt-2 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF6B00] px-3 text-[11px] font-black text-white"
            >
              Ver la sesión de 2 días
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        )}

        {noDisponible && (
          <p className="mt-3 rounded-2xl border border-amber-200 bg-[#FFF7ED] px-3.5 py-3 text-xs font-semibold leading-relaxed text-[#9A3412]">
            Este pack no está habilitado en la sede elegida. En el paso de sede puedes cambiarla.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCatalogo}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-extrabold text-slate-700 hover:bg-slate-50"
          >
            Ver todos los packs
            <ArrowRight size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-[11px] font-extrabold text-slate-500 underline underline-offset-2 hover:text-slate-800"
          >
            Cambiar mis respuestas
          </button>
        </div>
      </article>
    </section>
  );
}

export function GuiaDetallePack({ pack, calculo, anonimo = true }) {
  if (!pack) return null;

  const sesiones = sesionesDelPack(pack);
  const teoricos = teoricosDe(pack);
  const final = calculo?.final;
  const base = calculo?.base;
  const ahorro = Number(calculo?.ahorro);

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#0F172A] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
            Tu pack
          </span>
          <h1 className="mt-2 break-words text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {pack.nombre}
          </h1>
          {pack.descripcion && (
            <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
              {textoPlano(pack.descripcion)}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-400">Sesiones</div>
            <div className="mt-0.5 text-xs font-black text-slate-900 sm:text-sm">{sesiones.length}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-400">Teóricos</div>
            <div className="mt-0.5 text-xs font-black text-slate-900 sm:text-sm">{teoricos}</div>
          </div>
          <div className="rounded-2xl border border-[#6EE7B7] bg-[#ECFDF5] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#047857]">Ahorro</div>
            <div className="mt-0.5 text-xs font-black text-[#047857] sm:text-sm">
              {ahorro > 0 ? `$${formatearMonto(ahorro)}` : '—'}
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
            Sesiones incluidas
          </h2>
          <ul className="mt-2 space-y-1.5">
            {sesiones.map((sesionItem, indice) => {
              const duracion = duracionCurso(sesionItem);
              return (
                <li
                  key={String(sesionItem.id ?? indice)}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-7 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-[10px] font-black text-white">
                      {kmDeCurso(sesionItem)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-extrabold text-slate-900">
                        {sesionItem.nombre}
                      </span>
                      {duracion && (
                        <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Clock size={11} aria-hidden="true" />
                          {duracion}
                        </span>
                      )}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
          {sesiones.length === 0 && (
            <p className="mt-2 text-xs text-slate-500">Este pack todavía no tiene sesiones asignadas.</p>
          )}
        </div>

        {teoricos > 0 && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-[#EEF2FF] px-3.5 py-3">
            <GraduationCap size={17} className="mt-0.5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
            <div>
              <p className="text-xs font-extrabold text-[#4338CA]">
                Incluye {teoricos} {teoricos === 1 ? 'módulo teórico digital' : 'módulos teóricos digitales'}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-indigo-900/75">
                {anonimo
                  ? 'El acceso se activa al confirmar tu inscripción.'
                  : 'Disponible en tu Portal de Estudiante al confirmar tu inscripción.'}
              </p>
            </div>
          </div>
        )}

        {calculo && calculo.permitida !== false && (
          <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Cómo se arma el total
            </h2>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>Valor regular de las sesiones</span>
              <span className="font-bold tabular-nums text-slate-800">
                {base != null ? `$${formatearMonto(base)}` : '—'}
              </span>
            </div>
            {Number(calculo.recargoTotal) > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Traslado (+${formatearMonto(calculo.recargoPorSesion)} × {calculo.sesiones} sesiones)
                </span>
                <span className="font-bold tabular-nums text-slate-800">
                  +${formatearMonto(calculo.recargoTotal)}
                </span>
              </div>
            )}
            {ahorro > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#047857]">
                <span>Descuento por llevar pack</span>
                <span className="tabular-nums">−${formatearMonto(ahorro)}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">
                {final != null ? `$${formatearMonto(final)} USD` : 'Por confirmar'}
              </span>
            </div>
          </div>
        )}

        <p className="text-[10px] leading-snug text-slate-500">
          Al reservar se confirman tu lugar y el precio final. Después eliges las fechas según
          disponibilidad.
        </p>
      </article>
    </section>
  );
}

export function GuiaSedeTotalPack({
  pack,
  sedes = [],
  sedeId,
  onSede,
  calculoPorSede,
  bloqueado = false,
  onIrPortal,
  whatsappHref,
}) {
  if (!pack) return null;

  const sede = sedes.find((item) => item.id === sedeId) || sedes[0] || null;
  const calculo = sede ? calculoPorSede(sede.id) : null;
  const noDisponible = Boolean(calculo) && calculo.permitida === false;
  const final = calculo?.final;
  const base = calculo?.base;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]">
            Paso final
          </span>
          <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
            Elige sede y revisa tu total
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            El recargo se suma por cada sesión y se muestra antes de confirmar.
          </p>
        </div>

        {bloqueado && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-[#FFF7ED] p-3.5">
            <Lock size={16} className="mt-0.5 shrink-0 text-[#FF6B00]" aria-hidden="true" />
            <div>
              <p className="text-xs font-black text-slate-900">Ya tienes un pack de sesiones activo</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                Para evitar cobros duplicados, finaliza tu pack actual antes de adquirir otro.
              </p>
              <button
                type="button"
                onClick={onIrPortal}
                className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 text-[11px] font-extrabold text-white"
              >
                Ir a mi Portal
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {sedes.length === 0 ? (
          <p className="rounded-2xl border border-amber-200 bg-[#FFF7ED] px-3.5 py-3 text-xs font-semibold text-[#9A3412]">
            Este pack todavía no tiene sedes disponibles.
          </p>
        ) : (
          <div className="space-y-2">
            {sedes.map((item) => {
              const calculoSede = calculoPorSede(item.id);
              const permitida = !calculoSede || calculoSede.permitida !== false;
              const activa = item.id === sede?.id;
              const recargo = Number(item.recargo) || 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => permitida && onSede(item.id)}
                  disabled={!permitida}
                  aria-pressed={activa}
                  className={`flex min-h-[64px] w-full touch-manipulation items-start gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition-all ${
                    permitida ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                  } ${
                    activa ? 'border-[#2563EB] bg-[#EFF6FF]' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      activa ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <MapPin size={17} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold text-slate-900">
                      {item.nombreMostrado || item.nombre || item.nombreCorto || 'Sede'}
                    </span>
                    {item.direccion && (
                      <span className="mt-0.5 block break-words text-[11px] font-semibold text-slate-600">
                        {item.direccion}
                      </span>
                    )}
                    {item.horario && (
                      <span className="mt-1 flex flex-wrap gap-1">
                        {String(item.horario)
                          .split(' · ')
                          .filter(Boolean)
                          .map((bloque) => (
                            <span
                              key={bloque}
                              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600"
                            >
                              <Clock size={10} aria-hidden="true" />
                              {bloque}
                            </span>
                          ))}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Sede
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] font-black ${
                        permitida ? (recargo > 0 ? 'text-[#9A3412]' : 'text-[#047857]') : 'text-slate-500'
                      }`}
                    >
                      {permitida ? (recargo > 0 ? `+$${formatearMonto(recargo)}` : 'Sin recargo') : 'No disponible'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {sede && (
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Total del pack
            </h2>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>Valor regular de las sesiones</span>
              <span className="font-bold tabular-nums text-slate-800">
                {base != null ? `$${formatearMonto(base)}` : '—'}
              </span>
            </div>
            {calculo && Number(calculo.recargoTotal) > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  Traslado (+${formatearMonto(calculo.recargoPorSesion)} × {calculo.sesiones} sesiones)
                </span>
                <span className="font-bold tabular-nums text-slate-800">
                  +${formatearMonto(calculo.recargoTotal)}
                </span>
              </div>
            )}
            {calculo && Number(calculo.ahorro) > 0 && (
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#047857]">
                <span>Descuento por llevar pack</span>
                <span className="tabular-nums">−${formatearMonto(calculo.ahorro)}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">
                {!noDisponible && final != null ? `$${formatearMonto(final)} USD` : 'No disponible'}
              </span>
            </div>
          </div>
        )}

        {noDisponible && (
          <p className="rounded-2xl border border-amber-200 bg-[#FFF7ED] px-3.5 py-3 text-xs font-semibold text-[#9A3412]">
            Este pack no está disponible en esta sede. Elige otra para continuar.
          </p>
        )}

        <p className="text-[10px] leading-snug text-slate-500">
          Sin sorpresas: el precio final se confirma al reservar. Si tu sede tiene un recargo, lo ves
          antes de pagar.
        </p>

        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
          >
            ¿Dudas? Escríbenos por WhatsApp
          </a>
        )}
      </article>
    </section>
  );
}
