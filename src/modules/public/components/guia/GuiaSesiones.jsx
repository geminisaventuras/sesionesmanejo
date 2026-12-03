// T-179: pasos guiados de /sesiones. Datos y precios llegan resueltos desde la
// vista; aquí solo se presenta el catálogo real y se emiten acciones.
import { useState } from 'react';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import TextoEnriquecido from '../../../shared/components/TextoEnriquecido';
import ViaTarjetaSesion from '../via/ViaTarjetaSesion';
import {
  duracionCurso,
  etiquetaSesionCurso,
  formatearMonto,
  listaTexto,
  precioCurso,
  precioCursoConSede,
  precioCursoDesde,
  preciosCursoVarPorSede,
  textoPlano,
} from '../via/viaDatos';

const KM_POR_TIPO = {
  equilibrio: 'KM 0',
  basico_auto: 'KM 1',
  basico_sincro: 'KM 1',
  general: 'KM 2',
  motero: 'KM 2',
  equilibrio_avanzado: 'KM 2',
};

function PrecioSesion({ curso, sede, sedes = null, compacto = false }) {
  const base = precioCurso(curso);
  const usaLista = Array.isArray(sedes) && sedes.length > 0;
  // "Desde" es el precio más económico entre las sedes, no el de la sede activa.
  const final = usaLista ? precioCursoDesde(curso, sedes) : precioCursoConSede(curso, sede);
  if (final == null) return null;
  const recargo = base != null ? Math.round((final - base) * 100) / 100 : 0;
  const mostrarDesde = usaLista ? preciosCursoVarPorSede(curso, sedes) : recargo > 0;
  return (
    <div className={compacto ? 'text-right' : 'text-right'}>
      {mostrarDesde && (
        <span className="mr-1 align-middle text-[9px] font-black uppercase tracking-wider text-slate-500">
          Desde
        </span>
      )}
      <span
        className={`font-black tabular-nums text-slate-900 ${compacto ? 'text-xl' : 'text-2xl'}`}
        data-precio-base={base ?? undefined}
        data-recargo={recargo}
        data-precio-final={final}
      >
        ${formatearMonto(final)}
      </span>
      <span className="ml-0.5 text-[11px] font-bold text-slate-500">USD</span>
      {recargo > 0 && (
        <span className="block text-[10px] font-semibold text-slate-500">
          Incluye +${formatearMonto(recargo)} de sede
        </span>
      )}
    </div>
  );
}

export function GuiaEntradaSesiones({ onElegir, onCatalogo, sedes = [] }) {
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
          <span>Sesiones de manejo · 1 a 1</span>
        </div>

        <h1 className="mt-3 text-3xl font-black leading-[1.06] tracking-tight text-white sm:text-5xl">
          Aprende a manejar moto sin miedo y a tu ritmo.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          ¿Nunca has manejado una moto? Empieza aquí: tu tutor te acompaña desde el primer minuto,
          con moto y casco incluidos, en una pista cerrada y sin tráfico.
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-extrabold text-slate-100">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <ShieldCheck size={12} className="text-[#10B981]" aria-hidden="true" />
            Pista cerrada
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <Bike size={12} className="text-blue-300" aria-hidden="true" />
            Moto y casco incluidos
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
            <UserCheck size={12} className="text-[#93C5FD]" aria-hidden="true" />
            Sin tráfico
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
                2 preguntas y te digo por dónde empezar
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
                Ver todas las sesiones y precios
              </span>
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-[11px] font-semibold text-slate-400">
          Solo 2 preguntas. Puedes cambiar tus respuestas cuando quieras.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ['1', 'Cuéntanos tu nivel'],
          ['2', 'Elige tu sede'],
          ['3', 'Reserva tu lugar'],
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

export function GuiaRecomendacionSesion({
  curso,
  sede,
  sedes = null,
  motivos = [],
  ahorroPack = null,
  packNombre = null,
  onCatalogo,
  onReset,
  onVerPack,
}) {
  if (!curso) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
          <Compass size={36} aria-hidden="true" className="mx-auto text-slate-400" />
          <h1 className="mt-3 text-xl font-black text-slate-900">No encontramos tu sesión ideal</h1>
          <p className="mt-1 text-sm text-slate-600">
            Con tus respuestas no dimos con la sesión perfecta. Mira todas las opciones: seguro hay
            una para ti.
          </p>
          <button
            type="button"
            onClick={onCatalogo}
            className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3 text-sm font-black text-white"
          >
            Ver todas las sesiones
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  const duracion = duracionCurso(curso);
  const etiqueta = etiquetaSesionCurso(curso);
  const etiquetaPack = packNombre
    ? /^pack\b/i.test(packNombre)
      ? packNombre
      : `Pack ${packNombre}`
    : 'Con un pack';

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in rounded-3xl border-2 border-[#2563EB] bg-white p-5 shadow-xl ring-4 ring-blue-500/15 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#047857]">
              <Sparkles size={11} aria-hidden="true" />
              Tu mejor primera parada
            </span>
            <h1 className="mt-2 break-words text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {curso.nombre}
            </h1>
            {curso.descripcion && (
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
                {textoPlano(curso.descripcion)}
              </p>
            )}
          </div>
          <PrecioSesion curso={curso} sede={sede} sedes={sedes} />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-600">
          {etiqueta && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
              <Bike size={12} className="text-[#2563EB]" aria-hidden="true" />
              {etiqueta}
            </span>
          )}
          {duracion && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
              <Clock size={12} className="text-[#2563EB]" aria-hidden="true" />
              {duracion}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1">
            <UserCheck size={12} className="text-[#10B981]" aria-hidden="true" />
            Privada 1 a 1
          </span>
        </div>

        {motivos.length > 0 && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Por qué esta sesión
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

        {Number(ahorroPack) > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-[#EEF2FF] px-3.5 py-3">
            <span className="text-xs font-bold leading-snug text-slate-800">
              {etiquetaPack}:{' '}
              <strong className="text-[#4338CA]">ahorras ${formatearMonto(ahorroPack)} USD</strong>
            </span>
            <button
              type="button"
              onClick={onVerPack}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg px-1 text-[11px] font-black text-[#4F46E5] underline underline-offset-2"
            >
              Ver pack
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onCatalogo}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-extrabold text-slate-700 hover:bg-slate-50"
          >
            Ver todas las sesiones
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

export function GuiaDetalleSesion({ curso, sede, sedes = null, prerequisitoLabel, bloqueado }) {
  const [verTodo, setVerTodo] = useState(false);
  if (!curso) return null;

  const final = precioCursoConSede(curso, sede);
  const duracion = duracionCurso(curso);
  const etiqueta = etiquetaSesionCurso(curso);
  const queAprenderas = listaTexto(curso.queAprenderas);
  const modulos = (Array.isArray(curso.modulos) ? curso.modulos : [])
    .map((modulo) => (typeof modulo === 'string' ? modulo : modulo?.nombre))
    .map((nombre) => String(nombre || '').trim())
    .filter(Boolean);
  const tiposMoto = Array.isArray(curso.tiposMotoEscuela)
    ? curso.tiposMotoEscuela.filter(Boolean)
    : [];
  const dirigidoA = textoPlano(curso.dirigidoA);
  const objetivosVisibles = verTodo ? queAprenderas : queAprenderas.slice(0, 3);
  const modulosVisibles = verTodo ? modulos : modulos.slice(0, 4);
  const hayMas = queAprenderas.length > objetivosVisibles.length || modulos.length > modulosVisibles.length;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center rounded-full bg-[#0F172A] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
              Tu sesión
            </span>
            <h1 className="mt-2 break-words text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {curso.nombre}
            </h1>
            {curso.descripcion && (
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
                {textoPlano(curso.descripcion)}
              </p>
            )}
          </div>
          <PrecioSesion curso={curso} sede={sede} sedes={sedes} compacto />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-400">Duración</div>
            <div className="mt-0.5 text-xs font-black text-slate-900 sm:text-sm">
              {duracion || 'Por confirmar'}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-2.5">
            <div className="text-[10px] font-bold uppercase text-slate-400">Tipo de cambio</div>
            <div className="mt-0.5 text-xs font-black text-slate-900 sm:text-sm">
              {etiqueta || 'Por confirmar'}
            </div>
          </div>
          <div className="rounded-2xl border border-[#6EE7B7] bg-[#ECFDF5] p-2.5">
            <div className="text-[10px] font-bold uppercase text-[#047857]">Moto</div>
            <div className="mt-0.5 text-xs font-black text-[#047857] sm:text-sm">
              {curso.motoIncluida === false ? 'Propia' : 'Incluida'}
            </div>
          </div>
        </div>

        {dirigidoA && (
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <h2 className="mb-1 text-[11px] font-black uppercase tracking-wider text-slate-600">
              Para quién es
            </h2>
            <TextoEnriquecido texto={curso.dirigidoA} className="text-xs leading-relaxed text-slate-700" />
          </div>
        )}

        {queAprenderas.length > 0 && (
          <div>
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
              Qué se practica
            </h2>
            <ul className="mt-2 space-y-1.5">
              {objetivosVisibles.map((objetivo, indice) => (
                <li
                  key={`${objetivo}-${indice}`}
                  className="flex items-start gap-2 rounded-xl border border-slate-100 bg-white p-2.5 text-xs text-slate-700"
                >
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <span className="break-words leading-relaxed">{objetivo}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {modulos.length > 0 && (
          <div>
            <h2 className="text-[11px] font-black uppercase tracking-wider text-slate-600">
              Módulos de la sesión
            </h2>
            <ol className="mt-2 space-y-1.5">
              {modulosVisibles.map((modulo, indice) => (
                <li key={`${modulo}-${indice}`} className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-bold text-white">
                    {indice + 1}
                  </span>
                  <span className="break-words text-xs text-slate-700">{modulo}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {hayMas && (
          <button
            type="button"
            onClick={() => setVerTodo((valor) => !valor)}
            aria-expanded={verTodo}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-extrabold text-[#2563EB] hover:bg-slate-50"
          >
            <span>{verTodo ? 'Ver menos contenido' : `Ver todo el contenido (${queAprenderas.length + modulos.length})`}</span>
            {verTodo ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          </button>
        )}

        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-2xl border border-[#6EE7B7] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#047857]">
            <Bike size={15} className="shrink-0" aria-hidden="true" />
            <span>
              {curso.motoIncluida === false
                ? 'Trae tu moto para practicar.'
                : tiposMoto.length > 0
                  ? `Te prestamos la moto: ${tiposMoto.join(' o ')}`
                  : 'Te prestamos la moto.'}
            </span>
          </div>

          <p className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-600">
            No llevas prisa: los módulos se recorren según tu avance y no siempre se completan todos
            en una sesión.
          </p>

          {prerequisitoLabel && (
            <p className="rounded-2xl border border-orange-200 bg-[#FFF7ED] px-3.5 py-3 text-[11px] font-semibold leading-relaxed text-[#9A3412]">
              {bloqueado ? 'La abres al terminar tu Básica' : 'Antes conviene'}:{' '}
              <strong>{prerequisitoLabel}</strong>.
            </p>
          )}
        </div>
      </article>
    </section>
  );
}

export function GuiaSedeTotalSesion({ curso, sedes = [], sedeId, onSede, whatsappHref }) {
  const sede = sedes.find((item) => item.id === sedeId) || sedes[0] || null;
  const base = precioCurso(curso);
  const final = precioCursoConSede(curso, sede);
  const recargo = base != null && final != null ? Math.round((final - base) * 100) / 100 : 0;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <article className="via-fade-in space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]">
            Paso final
          </span>
          <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight text-slate-900 sm:text-3xl">
            ¿Dónde practicas?
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Elige sede para ver el total. Los recargos se muestran antes de confirmar.
          </p>
        </div>

        {sedes.length === 0 ? (
          <p className="rounded-2xl border border-amber-200 bg-[#FFF7ED] px-3.5 py-3 text-xs font-semibold text-[#9A3412]">
            Todavía no hay sedes disponibles. Vuelve en un momento o escríbenos.
          </p>
        ) : (
          <div className="space-y-2">
            {sedes.map((item) => {
              const activa = item.id === sede?.id;
              const precioSede = precioCursoConSede(curso, item);
              const recargoSede =
                base != null && precioSede != null ? Math.round((precioSede - base) * 100) / 100 : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSede(item.id)}
                  aria-pressed={activa}
                  className={`flex min-h-[64px] w-full cursor-pointer touch-manipulation items-start gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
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
                    {item.puntoReferencia && (
                      <span className="mt-0.5 block break-words text-[10px] text-slate-500">
                        Referencia: {item.puntoReferencia}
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
                        recargoSede > 0 ? 'text-[#9A3412]' : 'text-[#047857]'
                      }`}
                    >
                      {recargoSede > 0 ? `+$${formatearMonto(recargoSede)}` : 'Sin recargo'}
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
              Total de tu sesión
            </h2>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>Sesión</span>
              <span className="font-bold tabular-nums text-slate-800">
                {base != null ? `$${formatearMonto(base)}` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>Recargo de {sede.nombreMostrado || sede.nombre || 'la sede'}</span>
              <span className="font-bold tabular-nums text-slate-800">
                {recargo > 0 ? `+$${formatearMonto(recargo)}` : 'Sin recargo'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-sm font-black text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">
                {final != null ? `$${formatearMonto(final)} USD` : 'Por confirmar'}
              </span>
            </div>
          </div>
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

function TarjetaBloqueada({ curso }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-sm sm:p-5">
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-[#EEF2FF] px-2.5 py-1 text-[10px] font-extrabold text-[#4F46E5]">
        <Lock size={11} aria-hidden="true" />
        Solo estudiantes con Básica
      </span>
      <h3 className="mt-2 break-words text-lg font-black leading-snug text-slate-900">
        {curso.nombre}
      </h3>
      <p className="mt-2 rounded-xl border border-indigo-100 bg-white/80 px-3 py-2 text-[11px] font-semibold leading-snug text-[#4338CA]">
        La abres al terminar tu Básica; no se compra por separado.
      </p>
    </article>
  );
}

function GrupoCatalogo({ titulo, cursos, etapaNumero, sede, sedes = null, prerequisitoDe, estaBloqueado, onInscribirme, onVerDetalle, onIrAPacks }) {
  if (!Array.isArray(cursos) || cursos.length === 0) return null;
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <h2 className="text-lg font-black text-slate-900">{titulo}</h2>
        <span className="text-[11px] font-bold text-slate-500">
          {cursos.length} {cursos.length === 1 ? 'sesión' : 'sesiones'}
        </span>
      </div>
      <div className="space-y-3">
        {cursos.map((curso) => {
          const bloqueado = estaBloqueado(curso);
          if (bloqueado) {
            return <TarjetaBloqueada key={String(curso.id)} curso={curso} />;
          }
          return (
            <ViaTarjetaSesion
              key={String(curso.id)}
              curso={curso}
              kmLabel={KM_POR_TIPO[curso.tipoCurso] || null}
              etapaNumero={etapaNumero}
              sede={sede}
              sedes={sedes}
              prerequisitoLabel={prerequisitoDe(curso)}
              onInscribirme={onInscribirme}
              onVerDetalle={onVerDetalle}
              onIrAPacks={onIrAPacks}
            />
          );
        })}
      </div>
    </div>
  );
}

export function GuiaCatalogoSesiones({
  ruta,
  sede,
  sedes = null,
  packsVia = [],
  errorPacks = null,
  onReintentarPacks,
  onVolverGuia,
  prerequisitoDe,
  estaBloqueado,
  onInscribirme,
  onVerDetalle,
  onIrAPacks,
}) {
  const grupos = [
    { clave: 'equilibrio', titulo: 'Equilibrio', cursos: ruta.etapas[0]?.cursos || [], etapa: 1 },
    { clave: 'basicas', titulo: 'Sesiones básicas', cursos: ruta.etapas[1]?.cursos || [], etapa: 2 },
    { clave: 'practica', titulo: 'Práctica y refuerzo', cursos: ruta.etapas[2]?.cursos || [], etapa: 3 },
    { clave: 'extra', titulo: 'Más sesiones', cursos: ruta.cursosExtra || [], etapa: null },
  ];

  const packDestacado = packsVia.find((item) => Number(item?.precio?.ahorro) > 0) || null;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Todas las sesiones
          </h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
            Todas las sesiones, con su precio y lo que vas a practicar. Abre una para ver el detalle
            o reservar.
          </p>
        </div>
        <button
          type="button"
          onClick={onVolverGuia}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 text-[11px] font-extrabold text-slate-700 hover:bg-slate-50"
        >
          Volver a la guía
        </button>
      </div>

      {packDestacado && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-[#EEF2FF] p-3.5">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
              <Package size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-black text-slate-900">
                {packDestacado.pack?.nombre || 'Pack de sesiones'}
              </p>
              <p className="text-[11px] font-semibold text-slate-600">
                Ahorras ${formatearMonto(packDestacado.precio.ahorro)} frente a las sesiones sueltas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onIrAPacks}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 text-[11px] font-black text-white"
          >
            Ver packs
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      {errorPacks && (
        <div className="mt-3 rounded-2xl border border-amber-200 bg-[#FFF7ED] px-3.5 py-3 text-xs text-[#9A3412]">
          {errorPacks}{' '}
          <button type="button" onClick={onReintentarPacks} className="font-black underline">
            Reintentar
          </button>
        </div>
      )}

      <div className="mt-5 space-y-6">
        {grupos.map((grupo) => (
          <GrupoCatalogo
            key={grupo.clave}
            titulo={grupo.titulo}
            cursos={grupo.cursos}
            etapaNumero={grupo.etapa}
            sede={sede}
            sedes={sedes}
            prerequisitoDe={prerequisitoDe}
            estaBloqueado={estaBloqueado}
            onInscribirme={onInscribirme}
            onVerDetalle={onVerDetalle}
            onIrAPacks={onIrAPacks}
          />
        ))}
      </div>

      {ruta.totalCursos === 0 && (
        <div className="mt-5 rounded-3xl border-2 border-dashed border-slate-300 bg-white px-5 py-10 text-center">
          <p className="text-sm font-bold text-slate-600">
            Estamos actualizando las sesiones. Vuelve en un momento o escríbenos.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={onVolverGuia}
        className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
      >
        Volver a la guía
      </button>
    </section>
  );
}
