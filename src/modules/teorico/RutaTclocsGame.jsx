import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  Flag,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { FUENTE_T_CLOCS, RUTA_T_CLOCS, evaluarRespuesta } from './rutaTclocsContenido';

const TOTAL_PREGUNTAS = RUTA_T_CLOCS.reduce((total, unidad) => total + unidad.preguntas.length, 0);

function EstadoRuta({ unidadActual, preguntasContestadas }) {
  return (
    <ol aria-label="Progreso de la ruta T-CLOCS" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {RUTA_T_CLOCS.map((unidad, index) => {
        const completa = index < unidadActual;
        const actual = index === unidadActual;
        return (
          <li
            key={unidad.id}
            aria-current={actual ? 'step' : undefined}
            className={`rounded-2xl border px-2 py-3 text-center ${
              actual
                ? 'border-blue-300 bg-blue-50 text-blue-800'
                : completa
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <span className="mx-auto grid h-8 w-8 place-items-center rounded-full bg-white text-sm font-black shadow-sm">
              {completa ? <Check size={16} aria-hidden="true" /> : unidad.letra}
            </span>
            <span className="mt-2 block text-[11px] font-bold leading-tight">{unidad.titulo}</span>
          </li>
        );
      })}
      <li className="sr-only" aria-live="polite">
        {preguntasContestadas} de {TOTAL_PREGUNTAS} preguntas respondidas
      </li>
    </ol>
  );
}

function PantallaInicio({ alIniciar }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl sm:p-9">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-blue-100 ring-1 ring-white/15">
          <Sparkles size={14} aria-hidden="true" />
          RUTA DE APRENDIZAJE · 6 PARADAS
        </span>
        <h1 className="mt-5 max-w-xl text-3xl font-black leading-tight sm:text-4xl">
          Prepárate antes de rodar
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Recorre los seis grupos de inspección T-CLOCS con situaciones cortas, feedback inmediato
          y puntos por respuestas correctas.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2 sm:max-w-md sm:gap-3">
          {[
            ['6', 'paradas'],
            ['12', 'preguntas'],
            ['Sin', 'registro'],
          ].map(([valor, texto]) => (
            <div key={texto} className="rounded-2xl bg-white/10 p-3 text-center ring-1 ring-white/10">
              <span className="block text-xl font-black">{valor}</span>
              <span className="mt-1 block text-[11px] font-semibold text-slate-300">{texto}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={alIniciar}
          className="mt-7 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-black text-white transition-colors hover:bg-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
        >
          <Flag size={17} aria-hidden="true" />
          Empezar la ruta
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <h2 className="font-black text-slate-900">Una ruta, seis revisiones</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Cauchos y ruedas, controles, luces, fluidos, chasis y soportes. Tu puntaje solo vive
            en esta sesión; no se guarda en tu perfil.
          </p>
        </div>
        <a
          href={FUENTE_T_CLOCS.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Ver fuente MSF
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function PantallaResultado({ aciertos, xp, alReiniciar }) {
  const estrellas = aciertos >= 11 ? 3 : aciertos >= 8 ? 2 : aciertos > 0 ? 1 : 0;

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <Trophy size={34} aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.18em] text-blue-700">
          Ruta completada
        </p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">¡Buen trabajo!</h1>
        <p className="mt-2 text-sm text-slate-600">
          Terminaste las seis paradas de práctica. Esto no es una certificación ni una evaluación oficial.
        </p>

        <div className="mt-6 flex justify-center gap-1" aria-label={`${estrellas} de 3 estrellas`}>
          {[0, 1, 2].map((estrella) => (
            <Star
              key={estrella}
              size={28}
              aria-hidden="true"
              className={estrella < estrellas ? 'fill-amber-400 text-amber-500' : 'text-slate-200'}
            />
          ))}
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 text-left">
          <div className="rounded-2xl bg-blue-50 p-4">
            <span className="block text-2xl font-black text-blue-800">{aciertos}/{TOTAL_PREGUNTAS}</span>
            <span className="text-xs font-semibold text-blue-700">respuestas correctas</span>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <span className="block text-2xl font-black text-amber-800">{xp} XP</span>
            <span className="text-xs font-semibold text-amber-700">en esta sesión</span>
          </div>
        </div>

        <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-left text-sm leading-relaxed text-slate-600">
          La práctica digital no sustituye el manual de tu motocicleta, una inspección presencial
          ni la formación con una persona instructora.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={alReiniciar}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Repetir ruta
          </button>
          <Link
            to="/emulados/tclocs"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Abrir inspector T-CLOCS
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function RutaTclocsGame() {
  const [iniciada, setIniciada] = useState(false);
  const [posicion, setPosicion] = useState({ unidad: 0, pregunta: 0 });
  const [seleccion, setSeleccion] = useState(null);
  const [racha, setRacha] = useState(0);
  const [xp, setXp] = useState(0);
  const [xpUltimaRespuesta, setXpUltimaRespuesta] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [finalizada, setFinalizada] = useState(false);

  const unidad = RUTA_T_CLOCS[posicion.unidad];
  const pregunta = unidad?.preguntas[posicion.pregunta];
  const preguntasPrevias = RUTA_T_CLOCS
    .slice(0, posicion.unidad)
    .reduce((total, item) => total + item.preguntas.length, 0);
  const preguntasContestadas = preguntasPrevias + posicion.pregunta + (seleccion === null ? 0 : 1);
  const porcentaje = (preguntasContestadas / TOTAL_PREGUNTAS) * 100;
  const esCorrecta = seleccion !== null && seleccion === pregunta?.respuestaCorrecta;

  const reiniciar = () => {
    setIniciada(true);
    setPosicion({ unidad: 0, pregunta: 0 });
    setSeleccion(null);
    setRacha(0);
    setXp(0);
    setXpUltimaRespuesta(0);
    setAciertos(0);
    setFinalizada(false);
  };

  const responder = (indice) => {
    if (seleccion !== null || !pregunta) return;
    const resultado = evaluarRespuesta(pregunta, indice, racha);
    setSeleccion(indice);
    setRacha(resultado.nuevaRacha);
    setXp((actual) => actual + resultado.puntos);
    setXpUltimaRespuesta(resultado.puntos);
    if (resultado.correcta) setAciertos((actual) => actual + 1);
  };

  const avanzar = () => {
    if (seleccion === null || !unidad) return;
    if (posicion.pregunta + 1 < unidad.preguntas.length) {
      setPosicion((actual) => ({ ...actual, pregunta: actual.pregunta + 1 }));
    } else if (posicion.unidad + 1 < RUTA_T_CLOCS.length) {
      setPosicion({ unidad: posicion.unidad + 1, pregunta: 0 });
    } else {
      setFinalizada(true);
      return;
    }
    setSeleccion(null);
  };

  return (
    <main className="min-h-full bg-slate-50 pb-10 text-slate-900">
      {!iniciada ? (
        <PantallaInicio alIniciar={() => setIniciada(true)} />
      ) : finalizada ? (
        <PantallaResultado aciertos={aciertos} xp={xp} alReiniciar={reiniciar} />
      ) : (
        <section className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/emulados"
                aria-label="Salir de la ruta"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-sm font-bold text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <ArrowLeft size={17} aria-hidden="true" />
                Salir
              </Link>
              <div className="flex items-center gap-3 text-sm font-black">
                <span className="inline-flex items-center gap-1.5 text-amber-700" aria-label={`${xp} puntos de experiencia`}>
                  <Sparkles size={16} aria-hidden="true" />
                  {xp} XP
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800" aria-label={`Racha de ${racha} respuestas correctas`}>
                  <Flag size={14} aria-hidden="true" />
                  {racha}
                </span>
              </div>
            </div>

            <div className="mt-4" aria-label={`Progreso: ${preguntasContestadas} de ${TOTAL_PREGUNTAS}`}>
              <div className="flex justify-between text-xs font-bold text-slate-500">
                <span>Parada {posicion.unidad + 1} de {RUTA_T_CLOCS.length}</span>
                <span>{preguntasContestadas}/{TOTAL_PREGUNTAS}</span>
              </div>
              <div
                className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={TOTAL_PREGUNTAS}
                aria-valuenow={preguntasContestadas}
                aria-label="Progreso de la ruta"
              >
                <div
                  className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
                  style={{ width: `${porcentaje}%` }}
                />
              </div>
            </div>

            <div className="mt-5">
              <EstadoRuta
                unidadActual={posicion.unidad}
                preguntasContestadas={preguntasContestadas}
              />
            </div>

            <div className="mt-6 rounded-2xl bg-slate-950 p-5 text-white sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-blue-100">
                  <Shield size={14} aria-hidden="true" />
                  {unidad?.letra} · {unidad?.titulo}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Pregunta {posicion.pregunta + 1} de {unidad?.preguntas.length}
                </span>
              </div>

              <h1 className="mt-5 text-xl font-black leading-snug sm:text-2xl">
                {pregunta?.enunciado}
              </h1>

              <div className="mt-5 grid gap-3">
                {pregunta?.opciones.map((opcion, indice) => {
                  const seleccionada = seleccion === indice;
                  const correcta = seleccion !== null && indice === pregunta.respuestaCorrecta;
                  const incorrecta = seleccionada && !esCorrecta;
                  const estilo = correcta
                    ? 'border-emerald-400 bg-emerald-400/15 text-emerald-50'
                    : incorrecta
                      ? 'border-rose-400 bg-rose-400/15 text-rose-50'
                      : 'border-white/15 bg-white/5 text-white hover:bg-white/10';

                  return (
                    <button
                      key={opcion}
                      type="button"
                      onClick={() => responder(indice)}
                      disabled={seleccion !== null}
                      aria-pressed={seleccionada}
                      className={`flex min-h-[54px] items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default ${estilo}`}
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/15 text-xs font-black">
                        {correcta ? (
                          <Check size={15} aria-hidden="true" />
                        ) : incorrecta ? (
                          <X size={15} aria-hidden="true" />
                        ) : seleccionada ? (
                          <Check size={15} aria-hidden="true" />
                        ) : (
                          String.fromCharCode(65 + indice)
                        )}
                      </span>
                      {opcion}
                    </button>
                  );
                })}
              </div>
            </div>

            {seleccion !== null && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-4 rounded-2xl border p-4 ${
                  esCorrecta
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-amber-200 bg-amber-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {esCorrecta ? (
                    <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={20} aria-hidden="true" />
                  ) : (
                    <Circle className="mt-0.5 shrink-0 text-amber-700" size={20} aria-hidden="true" />
                  )}
                  <div>
                    <p className={`font-black ${esCorrecta ? 'text-emerald-900' : 'text-amber-900'}`}>
                      {esCorrecta ? `¡Correcto! +${xpUltimaRespuesta} XP` : 'Repasa esta decisión'}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {pregunta.explicacion}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-slate-500">
                Fuente: <a className="font-bold text-blue-700 underline" href={FUENTE_T_CLOCS.url} target="_blank" rel="noopener noreferrer">{FUENTE_T_CLOCS.nombre}</a>
              </p>
              {seleccion !== null && (
                <button
                  type="button"
                  onClick={avanzar}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-black text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Continuar
                  <ChevronRight size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <p className="mx-auto mt-4 max-w-3xl px-1 text-center text-xs leading-relaxed text-slate-500">
            Práctica educativa general: consulta el manual de tu modelo y a una persona instructora.
            No sustituye una inspección real, ni otorga licencia o certificación.
          </p>
        </section>
      )}
    </main>
  );
}
