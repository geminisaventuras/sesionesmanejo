// T-179: orientación de 2 preguntas como máximo. La decisión (inseguro ->
// Equilibrio; seguro -> Básica auto/sincrónica) la resuelve la vista con los
// helpers de viaDatos; este componente solo presenta y emite la respuesta.
// ERR-127: en móvil las respuestas ya elegidas se colapsan en filas resumen y
// la pregunta activa recibe scroll y foco para no quedar bajo el pliegue.
import { useEffect, useRef, useState } from 'react';
import { Bike, Check, ShieldCheck } from 'lucide-react';

function Opcion({ activa, onClick, icono: Icono, titulo, detalle }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      className={`flex min-h-[60px] w-full cursor-pointer touch-manipulation items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
        activa
          ? 'border-[#2563EB] bg-[#EFF6FF] shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
          activa ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-500'
        }`}
      >
        <Icono size={19} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold text-slate-900">{titulo}</span>
        <span className="mt-0.5 block text-[11px] font-semibold leading-snug text-slate-500">
          {detalle}
        </span>
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          activa ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-slate-300 bg-white'
        }`}
      >
        {activa && <Check size={12} strokeWidth={3} aria-hidden="true" />}
      </span>
    </button>
  );
}

function Resumen({ titulo, respuesta, onCambiar }) {
  return (
    <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3">
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{titulo}</p>
        <p className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900">{respuesta}</p>
      </div>
      <button
        type="button"
        onClick={onCambiar}
        className="shrink-0 cursor-pointer rounded-lg px-1 py-1 text-[11px] font-extrabold text-[#2563EB] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        Cambiar
      </button>
    </div>
  );
}

export default function GuiaOrientacion({
  seguroMoto,
  tipoMoto,
  bicicleta,
  tiposDisponibles = [],
  onSeguro,
  onTipo,
  onBicicleta,
  variante = 'sesion',
}) {
  const esPack = variante === 'pack';
  const hayAuto = tiposDisponibles.includes('auto');
  const haySincro = tiposDisponibles.includes('sincro');
  const totalPasos = seguroMoto === false ? 3 : 2;
  const mostrarTransmision =
    seguroMoto === true || (seguroMoto === false && bicicleta != null);
  const pasoSinResponder =
    seguroMoto == null
      ? 1
      : seguroMoto === false && bicicleta == null
        ? 2
        : mostrarTransmision && tipoMoto == null
          ? 3
          : null;
  const [editando, setEditando] = useState(null);
  const preguntaActiva = editando ?? pasoSinResponder;
  const completado = pasoSinResponder == null && editando == null;
  const pasoVisible = preguntaActiva ?? totalPasos;
  const pregunta = `${pasoVisible} de ${totalPasos}`;
  const abrirPaso = (paso) =>
    editando == null ? pasoSinResponder === paso : editando === paso;

  const activoRef = useRef(null);
  const seccionRef = useRef(null);
  const objetivoRef = useRef(preguntaActiva);

  useEffect(() => {
    const previo = objetivoRef.current;
    objetivoRef.current = preguntaActiva;
    if (previo === preguntaActiva) return;
    const nodo = preguntaActiva == null ? seccionRef.current : activoRef.current;
    if (!nodo || typeof nodo.scrollIntoView !== 'function') return;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    nodo.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (preguntaActiva != null) {
      const titulo = nodo.querySelector('h1, h2');
      titulo?.focus?.({ preventScroll: true });
    }
  }, [preguntaActiva]);

  const elegirSeguro = (valor) => {
    setEditando(null);
    onSeguro(valor);
  };

  const elegirBicicleta = (valor) => {
    setEditando(null);
    onBicicleta(valor);
  };

  const elegirTipo = (valor) => {
    setEditando(null);
    onTipo(valor);
  };

  return (
    <section
      ref={seccionRef}
      className="mx-auto w-full max-w-3xl scroll-mt-4 px-4 py-5 sm:px-6"
    >
      <div className="via-fade-in rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            aria-live="polite"
            aria-atomic="true"
            className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1D4ED8]"
          >
            {completado ? 'Listo' : `Paso ${pregunta}`}
          </span>
          <span className="text-[11px] font-bold text-slate-500">Sin compromiso</span>
        </div>

        {abrirPaso(1) ? (
          <div ref={activoRef} className="scroll-mt-4">
            <h1
              tabIndex={-1}
              className="mt-3 text-2xl font-black leading-tight tracking-tight text-slate-900 outline-none sm:text-3xl"
            >
              ¿Cómo te sientes con el equilibrio?
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
              Elige la opción que más se parezca a ti. No es un examen: solo nos ayuda a
              recomendarte {esPack ? 'un pack' : 'una sesión'}.
            </p>

            <div className="mt-4 grid gap-2">
              <Opcion
                activa={seguroMoto === false}
                onClick={() => elegirSeguro(false)}
                icono={ShieldCheck}
                titulo="No me siento seguro sobre la moto"
                detalle="Con o sin experiencia en bicicleta"
              />
              <Opcion
                activa={seguroMoto === true}
                onClick={() => elegirSeguro(true)}
                icono={Bike}
                titulo="Me siento seguro sobre la moto"
                detalle="Pasamos a la sesión básica"
              />
            </div>
          </div>
        ) : (
          <Resumen
            titulo="¿Cómo te sientes con el equilibrio?"
            respuesta={
              seguroMoto
                ? 'Me siento seguro sobre la moto'
                : 'No me siento seguro sobre la moto'
            }
            onCambiar={() => setEditando(1)}
          />
        )}

        {seguroMoto === false &&
          (abrirPaso(2) ? (
            <div
              ref={activoRef}
              className="via-fade-in mt-5 scroll-mt-4 border-t border-slate-100 pt-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2
                    tabIndex={-1}
                    className="text-lg font-black leading-tight text-slate-900 outline-none"
                  >
                    ¿Has manejado bicicleta?
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Así elegimos el punto de partida correcto para tu primera sesión.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditando(1)}
                  className="shrink-0 cursor-pointer rounded-lg px-1 py-1 text-[11px] font-extrabold text-[#2563EB] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Cambiar
                </button>
              </div>

              <div className="mt-3 grid gap-2">
                <Opcion
                  activa={bicicleta === false}
                  onClick={() => elegirBicicleta(false)}
                  icono={ShieldCheck}
                  titulo="Nunca he manejado bicicleta"
                  detalle="Empezamos sin encender la moto"
                />
                <Opcion
                  activa={bicicleta === true}
                  onClick={() => elegirBicicleta(true)}
                  icono={Bike}
                  titulo="Sí he manejado bicicleta"
                  detalle="Con tu equilibrio, avanzamos más rápido"
                />
              </div>
            </div>
          ) : bicicleta != null ? (
            <Resumen
              titulo="¿Has manejado bicicleta?"
              respuesta={
                bicicleta
                  ? 'Sí he manejado bicicleta'
                  : 'Nunca he manejado bicicleta'
              }
              onCambiar={() => setEditando(2)}
            />
          ) : null)}

        {mostrarTransmision &&
          (abrirPaso(3) ? (
            <div
              ref={activoRef}
              className="via-fade-in mt-5 scroll-mt-4 border-t border-slate-100 pt-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2
                    tabIndex={-1}
                    className="text-lg font-black leading-tight text-slate-900 outline-none"
                  >
                    ¿Qué moto quieres dominar?
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Elige la transmisión de tu {esPack ? 'pack' : 'sesión'} básica.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditando(seguroMoto === false ? 2 : 1)}
                  className="shrink-0 cursor-pointer rounded-lg px-1 py-1 text-[11px] font-extrabold text-[#2563EB] underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Cambiar
                </button>
              </div>

              <div
                className={`mt-3 grid gap-2 ${
                  hayAuto && haySincro ? 'sm:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {hayAuto && (
                  <button
                    type="button"
                    onClick={() => elegirTipo('auto')}
                    aria-pressed={tipoMoto === 'auto'}
                    className={`min-h-[60px] cursor-pointer touch-manipulation rounded-2xl border-2 px-3.5 py-3 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      tipoMoto === 'auto'
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-sm font-extrabold text-slate-900">Automática</span>
                    <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
                      Más fácil para empezar
                    </span>
                  </button>
                )}
                {haySincro && (
                  <button
                    type="button"
                    onClick={() => elegirTipo('sincro')}
                    aria-pressed={tipoMoto === 'sincro'}
                    className={`min-h-[60px] cursor-pointer touch-manipulation rounded-2xl border-2 px-3.5 py-3 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      tipoMoto === 'sincro'
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-sm font-extrabold text-slate-900">Sincrónica</span>
                    <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
                      Con cambios y embrague
                    </span>
                  </button>
                )}
              </div>

              {tiposDisponibles.length === 1 && (
                <p className="mt-2 text-[11px] font-semibold text-slate-500">
                  Solo hay {hayAuto ? 'Automática' : 'Sincrónica'} disponible ahora.
                </p>
              )}
              {tiposDisponibles.length === 0 && (
                <p className="mt-2 rounded-xl border border-amber-200 bg-[#FFF7ED] px-3 py-2 text-[11px] font-semibold text-[#9A3412]">
                  Todavía no hay una Básica disponible. Te mostramos el mejor punto de partida.
                </p>
              )}
            </div>
          ) : tipoMoto != null ? (
            <Resumen
              titulo="¿Qué moto quieres dominar?"
              respuesta={tipoMoto === 'auto' ? 'Automática' : 'Sincrónica'}
              onCambiar={() => setEditando(3)}
            />
          ) : null)}
      </div>
    </section>
  );
}
