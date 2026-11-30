import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Eye,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { calcularPuntajeEscena, ESCENAS_RIESGOS, FUENTE_RIESGOS } from './radarRiesgosContenido';

const PUNTAJE_MAXIMO = ESCENAS_RIESGOS.reduce(
  (total, escena) => total + escena.zonas.filter((zona) => zona.esRiesgo).length + 1,
  0,
);

function Coche({ x, y, color = '#2563eb', furgoneta = false }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <rect x="4" y="12" width={furgoneta ? 120 : 98} height="40" rx="11" fill={color} />
      <path
        d={furgoneta ? 'M22 12 35 0h48l12 12Z' : 'M22 12 34 1h40l15 11Z'}
        fill="#bfdbfe"
        stroke="#1e293b"
        strokeWidth="2"
      />
      <circle cx="26" cy="52" r="9" fill="#0f172a" />
      <circle cx={furgoneta ? 102 : 82} cy="52" r="9" fill="#0f172a" />
      <circle cx="26" cy="52" r="3" fill="#cbd5e1" />
      <circle cx={furgoneta ? 102 : 82} cy="52" r="3" fill="#cbd5e1" />
    </g>
  );
}

function Peaton({ x, y, color = '#7c3aed' }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle cx="12" cy="7" r="7" fill="#f3c9a8" />
      <path d="M12 15v20M12 21 2 29m10-8 10 5m-10 9-8 14m8-14 9 13" fill="none" stroke={color} strokeLinecap="round" strokeWidth="7" />
    </g>
  );
}

function Motocicleta() {
  return (
    <g transform="translate(53 253)" aria-hidden="true">
      <circle cx="16" cy="36" r="13" fill="#0f172a" />
      <circle cx="73" cy="36" r="13" fill="#0f172a" />
      <path d="m16 36 18-21 17 21H16l18-21 12-4 9 8h18l-9 17" fill="none" stroke="#f97316" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6" />
      <circle cx="45" cy="7" r="8" fill="#0f172a" />
      <path d="m43 16 9 11 13-7" fill="none" stroke="#0f172a" strokeLinecap="round" strokeWidth="6" />
    </g>
  );
}

function IlustracionEscena({ escena }) {
  return (
    <svg
      viewBox="0 0 640 360"
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label={escena.descripcionAccesible}
    >
      <rect width="640" height="360" fill="#dbeafe" />
      <circle cx="555" cy="56" r="25" fill="#fde68a" />
      <rect x="0" y="112" width="640" height="32" fill="#cbd5e1" />
      <rect x="0" y="144" width="640" height="216" fill="#475569" />
      <path d="M0 164h640M0 348h640" stroke="#e2e8f0" strokeWidth="5" />
      <path d="M12 250h88m40 0h45m390 0h45" stroke="#f8fafc" strokeDasharray="22 18" strokeWidth="5" />
      <rect x="23" y="48" width="118" height="64" rx="5" fill="#94a3b8" />
      <rect x="35" y="60" width="25" height="22" rx="3" fill="#dbeafe" />
      <rect x="75" y="60" width="25" height="22" rx="3" fill="#dbeafe" />
      <rect x="112" y="60" width="18" height="52" fill="#64748b" />

      {escena.tipo === 'interseccion' && (
        <>
          <rect x="258" y="144" width="215" height="216" fill="#334155" />
          <path d="M284 151v90m0 40v70" stroke="#f8fafc" strokeDasharray="18 15" strokeWidth="4" />
          {[0, 1, 2, 3].map((item) => (
            <rect key={item} x={270 + item * 48} y="160" width="25" height="8" fill="#f8fafc" opacity=".8" />
          ))}
          <Coche x={185} y={156} color="#64748b" furgoneta />
          <Coche x={373} y={208} color="#dc2626" />
          <Peaton x={300} y={190} />
          <rect x="524" y="90" width="9" height="58" rx="3" fill="#334155" />
          <circle cx="528" cy="82" r="15" fill="#ef4444" />
        </>
      )}

      {escena.tipo === 'borde' && (
        <>
          <Coche x={385} y={117} color="#0f766e" />
          <path d="M471 133 510 177 466 179Z" fill="#f97316" stroke="#9a3412" strokeWidth="3" />
          <Coche x={506} y={117} color="#7c3aed" />
          <Peaton x={536} y={193} color="#be123c" />
          <path d="m284 303 43-7 11 14-50 9Z" fill="#fbbf24" stroke="#78350f" strokeWidth="3" />
          <rect x="430" y="108" width="160" height="9" fill="#64748b" />
        </>
      )}

      {escena.tipo === 'trafico' && (
        <>
          <rect x="367" y="139" width="155" height="87" rx="15" fill="#fbbf24" />
          <rect x="382" y="149" width="60" height="34" rx="5" fill="#bae6fd" />
          <rect x="451" y="149" width="57" height="34" rx="5" fill="#bae6fd" />
          <rect x="374" y="205" width="14" height="10" rx="4" fill="#ef4444" />
          <rect x="501" y="205" width="14" height="10" rx="4" fill="#ef4444" />
          <Coche x={263} y={196} color="#2563eb" />
          <Peaton x={526} y={214} color="#be123c" />
          <path d="m193 298 74-11 38 17-52 15-61-5Z" fill="#94a3b8" />
          <path d="m207 301 78-8" stroke="#cbd5e1" strokeWidth="5" />
        </>
      )}

      <Motocicleta />
    </svg>
  );
}

function PantallaInicio({ alIniciar }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl sm:p-9">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-indigo-100 ring-1 ring-white/15">
          <Sparkles size={14} aria-hidden="true" />
          RETO DE PERCEPCIÓN · 3 ESCENAS
        </span>
        <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">
          Radar de riesgos
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Observa cada escena, toca las señales que te llaman la atención y elige cómo ganar tiempo
          para decidir. Recibirás una explicación al terminar cada reto.
        </p>
        <div className="mt-6 grid grid-cols-3 gap-2 sm:max-w-md sm:gap-3">
          {[
            ['3', 'escenas'],
            ['Toca', 'para detectar'],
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
          className="mt-7 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-black text-white transition-colors hover:bg-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
        >
          <Target size={17} aria-hidden="true" />
          Empezar el reto
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <h2 className="font-black text-slate-900">Práctica orientativa</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Las escenas son ilustraciones educativas. El puntaje solo vive en esta sesión; esto no
            es una evaluación oficial ni sustituye la formación práctica.
          </p>
          <p className="mt-2 text-xs text-slate-500">{FUENTE_RIESGOS.nombre}</p>
        </div>
        <a
          href={FUENTE_RIESGOS.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Recursos de MSF
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

function ResultadoEscena({ escena, seleccionadas, decisionId, resultado }) {
  return (
    <section
      aria-live="polite"
      className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white text-indigo-700">
          {resultado.decisionCorrecta ? (
            <CheckCircle2 size={20} aria-hidden="true" />
          ) : (
            <Eye size={20} aria-hidden="true" />
          )}
        </span>
        <div>
          <h2 className="font-black text-slate-900">
            {resultado.decisionCorrecta ? 'Buena lectura' : 'Hay otra opción más prudente'}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-700">{escena.explicacion}</p>
        </div>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Señales de la escena">
        {escena.zonas.filter((zona) => zona.esRiesgo).map((zona) => {
          const detectada = seleccionadas.includes(zona.id);
          return (
            <li
              key={zona.id}
              className="flex items-start gap-2 rounded-xl bg-white/80 p-3 text-sm text-slate-700"
            >
              <span className={`mt-0.5 ${detectada ? 'text-emerald-700' : 'text-amber-700'}`}>
                {detectada ? <Check size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </span>
              <span>
                <strong>{detectada ? 'Detectada: ' : 'Para observar: '}</strong>
                {zona.nombre}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 rounded-xl bg-white/80 p-3 text-sm text-slate-700">
        <strong>Tu decisión: </strong>
        {escena.opciones.find((opcion) => opcion.id === decisionId)?.texto}
      </div>
      <p className="mt-3 text-xs font-bold text-indigo-900">
        {resultado.detectados}/{resultado.totalPeligros} señales detectadas · +{resultado.puntos} puntos
      </p>
    </section>
  );
}

function PantallaFinal({ puntaje, alReiniciar }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-amber-50 text-amber-600">
          <Trophy size={34} aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.18em] text-indigo-700">
          Reto completado
        </p>
        <h1 className="mt-2 text-3xl font-black text-slate-950">Buen trabajo observando</h1>
        <p className="mt-2 text-sm text-slate-600">
          Practicaste reconocer señales y pensar una respuesta con margen. El resultado es orientativo,
          no es una calificación oficial.
        </p>
        <div className="mx-auto mt-6 max-w-xs rounded-2xl bg-indigo-50 p-4">
          <span className="block text-3xl font-black text-indigo-800">
            {puntaje}/{PUNTAJE_MAXIMO}
          </span>
          <span className="text-xs font-semibold text-indigo-700">puntos en esta sesión</span>
        </div>
        <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-left text-sm leading-relaxed text-slate-600">
          Las condiciones reales cambian. Usa este reto como apoyo y practica las maniobras con una
          persona instructora en un entorno adecuado.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={alReiniciar}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Repetir reto
          </button>
          <Link
            to="/sesiones"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
          >
            Explorar sesiones prácticas
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function RadarRiesgosGame() {
  const [iniciado, setIniciado] = useState(false);
  const [indiceEscena, setIndiceEscena] = useState(0);
  const [seleccionadas, setSeleccionadas] = useState([]);
  const [decisionId, setDecisionId] = useState('');
  const [resultado, setResultado] = useState(null);
  const [puntaje, setPuntaje] = useState(0);
  const [completado, setCompletado] = useState(false);

  const escena = ESCENAS_RIESGOS[indiceEscena];

  const reiniciar = () => {
    setIniciado(true);
    setIndiceEscena(0);
    setSeleccionadas([]);
    setDecisionId('');
    setResultado(null);
    setPuntaje(0);
    setCompletado(false);
  };

  const alternarZona = (id) => {
    if (resultado) return;
    setSeleccionadas((actuales) =>
      actuales.includes(id) ? actuales.filter((seleccion) => seleccion !== id) : [...actuales, id],
    );
  };

  const confirmar = () => {
    if (!decisionId || resultado) return;
    const evaluacion = calcularPuntajeEscena(escena, seleccionadas, decisionId);
    setResultado(evaluacion);
    setPuntaje((actual) => actual + evaluacion.puntos);
  };

  const avanzar = () => {
    if (indiceEscena === ESCENAS_RIESGOS.length - 1) {
      setCompletado(true);
      return;
    }
    setIndiceEscena((actual) => actual + 1);
    setSeleccionadas([]);
    setDecisionId('');
    setResultado(null);
  };

  if (!iniciado) return <PantallaInicio alIniciar={() => setIniciado(true)} />;
  if (completado) return <PantallaFinal puntaje={puntaje} alReiniciar={reiniciar} />;

  return (
    <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-7">
      <Link
        to="/emulados"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-bold text-slate-700 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Volver a práctica
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-indigo-700">
            Escena {indiceEscena + 1} de {ESCENAS_RIESGOS.length}
          </p>
          <h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">{escena.titulo}</h1>
        </div>
        <div className="rounded-2xl bg-white px-4 py-2 text-sm font-black text-indigo-800 shadow-sm ring-1 ring-slate-200">
          {puntaje} puntos
        </div>
      </div>

      <ol aria-label="Progreso del reto" className="mt-4 grid grid-cols-3 gap-2">
        {ESCENAS_RIESGOS.map((item, index) => (
          <li
            key={item.id}
            aria-current={index === indiceEscena ? 'step' : undefined}
            className={`rounded-full px-3 py-2 text-center text-xs font-bold ${
              index === indiceEscena
                ? 'bg-indigo-700 text-white'
                : index < indiceEscena
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-white text-slate-500'
            }`}
          >
            {index < indiceEscena ? 'Completada' : `Escena ${index + 1}`}
          </li>
        ))}
      </ol>

      <p className="mt-4 text-sm leading-relaxed text-slate-700">{escena.contexto}</p>
      <p className="mt-2 text-xs font-semibold text-slate-500">
        Toca las zonas que te parecen relevantes; luego selecciona una respuesta.
      </p>

      <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-2xl border border-slate-300 bg-slate-200 shadow-inner">
        <IlustracionEscena escena={escena} />
        {escena.zonas.map((zona, index) => {
          const seleccionada = seleccionadas.includes(zona.id);
          return (
            <button
              key={zona.id}
              type="button"
              aria-pressed={seleccionada}
              aria-label={`Zona ${index + 1} de ${escena.zonas.length}`}
              onClick={() => alternarZona(zona.id)}
              disabled={Boolean(resultado)}
              style={{ left: `${zona.x}%`, top: `${zona.y}%` }}
              className={`absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-sm font-black shadow-md transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:cursor-default ${
                seleccionada
                  ? 'border-white bg-indigo-700 text-white ring-4 ring-indigo-300'
                  : 'border-indigo-800/70 bg-white/80 text-indigo-900 hover:bg-white'
              }`}
            >
              {seleccionada ? <Check size={20} aria-hidden="true" /> : <span>{index + 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="sr-only">{escena.descripcionAccesible}</p>
      <p className="mt-2 text-right text-xs font-semibold text-slate-500" aria-live="polite">
        {seleccionadas.length} zonas señaladas
      </p>

      {!resultado && (
        <fieldset className="mt-4">
          <legend className="text-sm font-black text-slate-900">
            ¿Qué respuesta te parece más prudente para esta escena?
          </legend>
          <div className="mt-2 grid gap-2">
            {escena.opciones.map((opcion, index) => (
              <label
                key={opcion.id}
                className={`flex min-h-[52px] cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-relaxed transition ${
                  decisionId === opcion.id
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200'
                }`}
              >
                <input
                  type="radio"
                  name={`decision-${escena.id}`}
                  value={opcion.id}
                  checked={decisionId === opcion.id}
                  onChange={() => setDecisionId(opcion.id)}
                  className="mt-1 h-4 w-4 accent-indigo-700"
                />
                <span>
                  <strong className="mr-1">{String.fromCharCode(65 + index)}.</strong>
                  {opcion.texto}
                </span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={confirmar}
            disabled={!decisionId}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-black text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
          >
            Revisar mi respuesta
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </fieldset>
      )}

      {resultado && (
        <>
          <ResultadoEscena
            escena={escena}
            seleccionadas={seleccionadas}
            decisionId={decisionId}
            resultado={resultado}
          />
          <button
            type="button"
            onClick={avanzar}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-black text-white hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:w-auto"
          >
            {indiceEscena === ESCENAS_RIESGOS.length - 1 ? 'Ver resultado' : 'Siguiente escena'}
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </>
      )}

      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        Referencia educativa: {FUENTE_RIESGOS.nombre}. El reto no sustituye la práctica acompañada.
      </p>
    </main>
  );
}
