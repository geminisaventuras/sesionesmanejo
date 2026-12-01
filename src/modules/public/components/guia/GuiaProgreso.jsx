// T-179: barra y carretera de avance del recorrido guiado. Presentacional:
// recibe el paso actual y no consulta datos ni decide negocio.
import { ArrowLeft, ArrowRight, ChevronLeft } from 'lucide-react';

const PASOS = [
  { clave: 'entrada', etiqueta: 'Inicio' },
  { clave: 'orientacion', etiqueta: 'Orientación' },
  { clave: 'recomendacion', etiqueta: 'Tu sesión' },
  { clave: 'sede', etiqueta: 'Sede' },
];

function indiceDePaso(paso) {
  if (paso === 'detalle') return 2;
  if (paso === 'catalogo') return -1;
  return PASOS.findIndex((item) => item.clave === paso);
}

export function GuiaProgreso({
  paso = 'entrada',
  onVolver,
  onVerTodas,
  mostrarAccion = true,
  textoVerTodas = 'Ver todas',
  subtitulo = 'Sesiones 1 a 1',
}) {
  const indice = indiceDePaso(paso);
  const mostrarStepper = indice >= 0 && paso !== 'entrada';
  const avance = indice > 0 ? (indice / (PASOS.length - 1)) * 100 : 0;

  return (
    <header
      className="sticky top-0 z-40 border-b border-white/10 bg-[#0F172A]/95 text-white backdrop-blur-md"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="mx-auto w-full max-w-3xl px-3 pb-2 pt-2 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onVolver}
            aria-label="Volver"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-white/10 text-white transition-all hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <span className="block truncate text-sm font-black tracking-tight text-white">
              Moto App · La Vía
            </span>
            <span className="block truncate text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200">
              {subtitulo}
            </span>
          </div>

          {mostrarAccion ? (
            <button
              type="button"
              onClick={onVerTodas}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-white/15 bg-white/10 px-3 text-[11px] font-extrabold text-slate-100 transition-all hover:bg-white/20 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              {textoVerTodas}
            </button>
          ) : (
            <span className="h-11 w-11 shrink-0" aria-hidden="true" />
          )}
        </div>

        {mostrarStepper && (
          <div className="mt-2 px-1">
            <div className="relative mx-2 h-1.5 rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-sky-400 to-[#93C5FD] transition-all duration-300 ease-out"
                style={{ width: `${avance}%` }}
              />
              {PASOS.map((item, posicion) => (
                <span
                  key={item.clave}
                  aria-hidden="true"
                  className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors ${
                    posicion <= indice
                      ? 'border-white bg-[#2563EB]'
                      : 'border-slate-600 bg-[#0F172A]'
                  }`}
                  style={{ left: `${(posicion / (PASOS.length - 1)) * 100}%` }}
                />
              ))}
            </div>

            <ol className="mt-2 grid grid-cols-4 gap-1 text-center" aria-label="Avance del recorrido">
              {PASOS.map((item, posicion) => (
                <li
                  key={item.clave}
                  aria-current={posicion === indice ? 'step' : undefined}
                  className={`truncate text-[10px] font-extrabold ${
                    posicion === indice
                      ? 'text-white'
                      : posicion < indice
                        ? 'text-emerald-400'
                        : 'text-slate-400'
                  }`}
                >
                  {item.etiqueta}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </header>
  );
}

export function GuiaPieNavegacion({
  onBack,
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
  nota = null,
}) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto w-full max-w-3xl px-3 py-2.5 sm:px-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[50px] shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white px-3.5 text-xs font-extrabold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Atrás</span>
          </button>

          <button
            type="button"
            onClick={onPrimary}
            disabled={primaryDisabled}
            className="flex min-h-[50px] flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-3 text-xs font-black text-white shadow-sm transition-all hover:bg-[#1D4ED8] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm"
          >
            <span>{primaryLabel}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        {nota && <p className="mt-1.5 text-center text-[10px] font-semibold text-slate-500">{nota}</p>}
      </div>
    </div>
  );
}
