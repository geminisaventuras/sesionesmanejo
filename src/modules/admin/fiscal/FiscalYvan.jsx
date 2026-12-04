// T-207 / F-18.9: panel de estado y chat de Yvan (solo lectura fiscal/finanzas).
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Banknote,
  BarChart3,
  Bot,
  CalendarClock,
  ChevronRight,
  CircleDollarSign,
  Landmark,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { db } from '../../../firebase';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { useFiscalData } from './useFiscalData';
import { useIngresosPorCompra } from '../hooks/useIngresosPorCompra';
import {
  aplicarCorte,
  calcularConciliacionIngresos,
  calcularDeudas,
  calcularDisponibilidad,
  calcularResumen,
  getCorteFinanzas,
} from '../finance/financeUtils';
import {
  construirAlertasYvan,
  construirContextoYvan,
  construirGraficosYvan,
  construirHistoricoFinanciero,
  formatearMonto,
  normalizarHistorialYvan,
  resumenObligaciones,
  resumirDeudasPorMes,
} from './yvanHelpers';
import { preguntarYvan } from '../../public/utils/asistente';

const CLAVE_CHAT = 'yvan:chat:v1';
const MAX_MENSAJES = 60;

const cargarChat = (uid) => {
  if (typeof window === 'undefined') return [];
  try {
    const crudo = window.localStorage.getItem(`${CLAVE_CHAT}:${uid || 'admin'}`);
    if (!crudo) return [];
    const datos = JSON.parse(crudo);
    return Array.isArray(datos) ? datos.slice(-MAX_MENSAJES) : [];
  } catch {
    return [];
  }
};

const guardarChat = (uid, mensajes) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CLAVE_CHAT}:${uid || 'admin'}`, JSON.stringify(mensajes.slice(-MAX_MENSAJES)));
  } catch {
    // Preferencia local: si el navegador no deja escribir, se ignora.
  }
};

const fechaCorta = () => new Date().toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });

const Kpi = ({ icon: Icono, label, valor, pista, tono = 'slate' }) => {
  const tonos = {
    slate: 'bg-slate-100 text-slate-700',
    cyan: 'bg-cyan-100 text-cyan-800',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
  };
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2">
        <span className={`grid h-8 w-8 place-items-center rounded-xl ${tonos[tono] || tonos.slate}`}>
          <Icono size={16} aria-hidden="true" />
        </span>
        <p className="text-[10px] font-black uppercase tracking-wide text-slate-500">{label}</p>
      </div>
      <p className="mt-2 truncate text-lg font-black text-slate-900">{valor}</p>
      {pista ? <p className="mt-0.5 truncate text-[11px] text-slate-500">{pista}</p> : null}
    </div>
  );
};

const Barras = ({ serie = [], moneda = 'USD' }) => {
  const maximo = Math.max(1, ...serie.map((item) => Math.abs(Number(item.valor) || 0)));
  return (
    <div className="space-y-3">
      {serie.map((item) => {
        const valor = Number(item.valor) || 0;
        const ancho = Math.max(2, Math.round((Math.abs(valor) / maximo) * 100));
        const color = item.tono === 'negativo' ? 'bg-rose-500' : item.tono === 'aviso' ? 'bg-amber-500' : 'bg-emerald-500';
        return (
          <div key={item.label}>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
              <span>{item.label}</span>
              <span className="tabular-nums">{formatearMonto(valor, moneda)}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${ancho}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Dona = ({ serie = [], moneda = 'USD' }) => {
  const total = serie.reduce((acc, item) => acc + Math.max(0, Number(item.valor) || 0), 0);
  const colores = ['#0e7490', '#f59e0b', '#e11d48'];
  let acumulado = 0;
  const partes = serie.map((item, indice) => {
    const valor = Math.max(0, Number(item.valor) || 0);
    const inicio = total > 0 ? (acumulado / total) * 360 : 0;
    acumulado += valor;
    const fin = total > 0 ? (acumulado / total) * 360 : 0;
    return `${colores[indice % colores.length]} ${inicio}deg ${fin}deg`;
  });
  return (
    <div className="flex items-center gap-4">
      <div
        className="relative h-24 w-24 shrink-0 rounded-full"
        style={{ background: total > 0 ? `conic-gradient(${partes.join(', ')})` : '#e2e8f0' }}
        aria-hidden="true"
      >
        <div className="absolute inset-3 grid place-items-center rounded-full bg-white text-[10px] font-black text-slate-500">
          {formatearMonto(total, moneda)}
        </div>
      </div>
      <div className="min-w-0 space-y-1.5">
        {serie.map((item, indice) => (
          <div key={item.label} className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colores[indice % colores.length] }} />
            <span className="truncate">{item.label}</span>
            <span className="ml-auto tabular-nums">{formatearMonto(item.valor, moneda)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const BarrasHorizontales = ({ serie = [] }) => {
  const maximo = Math.max(1, ...serie.map((item) => Number(item.valor) || 0));
  return (
    <div className="space-y-3">
      {serie.map((item) => {
        const valor = Number(item.valor) || 0;
        const ancho = Math.max(2, Math.round((valor / maximo) * 100));
        const color = item.tono === 'negativo' ? 'bg-rose-500' : item.tono === 'aviso' ? 'bg-amber-500' : 'bg-emerald-500';
        return (
          <div key={item.label} className="flex items-center gap-2">
            <span className="w-20 shrink-0 text-[11px] font-bold text-slate-600">{item.label}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${ancho}%` }} />
            </div>
            <span className="w-6 shrink-0 text-right text-[11px] font-black tabular-nums text-slate-700">{valor}</span>
          </div>
        );
      })}
    </div>
  );
};

const TarjetaGrafico = ({ icon: Icono, titulo, children }) => (
  <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
    <div className="mb-3 flex items-center gap-2">
      <Icono size={15} className="text-cyan-700" aria-hidden="true" />
      <h3 className="text-[11px] font-black uppercase tracking-wide text-slate-600">{titulo}</h3>
    </div>
    {children}
  </div>
);

const FiscalYvan = () => {
  const { user, reservas, movimientos, config, instructores, proveedores, cursos = [], metodosPago = [] } = useContext(AppContext);
  const { perfil, tasas, obligaciones, cargando, error, recargar } = useFiscalData(true);
  const { reservas: reservasCompras = [], packs: packsCompras = [] } = useIngresosPorCompra();
  const moneda = config?.monedaPagoStaff || 'USD';
  const uid = user?.uid || 'admin';

  const corte = useMemo(() => getCorteFinanzas(config), [config]);
  const reservasBase = useMemo(() => aplicarCorte(reservas || [], corte, { campo: 'fechaCompra' }), [reservas, corte]);
  const movimientosBase = useMemo(() => aplicarCorte(movimientos || [], corte, { campo: 'fecha' }), [movimientos, corte]);
  const reservasComprasBase = useMemo(() => aplicarCorte(reservasCompras, corte, { campo: 'fechaCompra' }), [reservasCompras, corte]);
  const packsComprasBase = useMemo(() => aplicarCorte(packsCompras, corte, { campo: 'fechaCompra' }), [packsCompras, corte]);

  const resumen = useMemo(
    () => calcularResumen({ reservas: reservasBase, movimientos: movimientosBase, config }),
    [reservasBase, movimientosBase, config]
  );
  const disponibilidad = useMemo(
    () => calcularDisponibilidad({ reservas: reservasBase, instructores, proveedores, movimientos: movimientosBase, config }),
    [reservasBase, instructores, proveedores, movimientosBase, config]
  );
  const conciliacion = useMemo(
    () => calcularConciliacionIngresos({
      reservas: reservasComprasBase,
      packs: packsComprasBase,
      movimientos: movimientosBase,
    }),
    [reservasComprasBase, packsComprasBase, movimientosBase]
  );
  const fiscales = useMemo(() => resumenObligaciones(obligaciones), [obligaciones]);
  const deudas = useMemo(
    () => resumirDeudasPorMes(
      calcularDeudas({ reservas, instructores, proveedores, config }),
      reservas
    ),
    [reservas, instructores, proveedores, config]
  );
  const historico = useMemo(
    () => construirHistoricoFinanciero({ reservas, movimientos, config, meses: 6 }),
    [reservas, movimientos, config]
  );

  const comisiones = useMemo(() => {
    const lista = disponibilidad.comisiones || [];
    const tutores = lista.filter((item) => item.tipo === 'instructor').reduce((acc, item) => acc + Number(item.monto || 0), 0);
    const prov = lista.filter((item) => item.tipo === 'proveedor').reduce((acc, item) => acc + Number(item.monto || 0), 0);
    const pagadoTutores = (movimientosBase || [])
      .filter((mov) => mov.tipo === 'egreso' && mov.categoria === 'comision_instructor')
      .reduce((acc, mov) => acc + Number(mov.monto || 0), 0);
    const pagadoProveedores = (movimientosBase || [])
      .filter((mov) => mov.tipo === 'egreso' && mov.categoria === 'comision_proveedor')
      .reduce((acc, mov) => acc + Number(mov.monto || 0), 0);
    const aprobadas = (disponibilidad.sesiones || []).filter((sesion) => sesion.estadoPago === 'Aprobado');
    const promedio = (lista) => (lista.length > 0 ? lista.reduce((acc, valor) => acc + Number(valor || 0), 0) / lista.length : 0);
    return {
      devengadas: resumen.comisionesDevengadas,
      porPagar: disponibilidad.porPagarActores,
      tutores,
      proveedores: prov,
      pagadoTutores,
      pagadoProveedores,
      promedioTutores: promedio(aprobadas.map((sesion) => sesion.comisionInstructor)),
      promedioProveedores: promedio(aprobadas.map((sesion) => sesion.comisionProveedor)),
    };
  }, [disponibilidad, resumen, movimientosBase]);

  const cursosActivos = useMemo(
    () => (Array.isArray(cursos) ? cursos : []).filter((curso) => curso && curso.activo !== false).slice(0, 10),
    [cursos]
  );

  const graficos = useMemo(
    () => construirGraficosYvan({ resumen, disponibilidad, obligaciones }),
    [resumen, disponibilidad, obligaciones]
  );
  const alertas = useMemo(
    () => construirAlertasYvan({ obligaciones, disponibilidad, conciliacion }),
    [obligaciones, disponibilidad, conciliacion]
  );
  const contexto = useMemo(
    () => construirContextoYvan({
      perfil,
      tasas,
      obligaciones,
      resumen,
      disponibilidad,
      conciliacion,
      alertas,
      configFinanciera: config,
      comisiones,
      deudas,
      historico,
      cursos: cursosActivos,
      tasasConfig: config,
      metodosPago,
    }),
    [perfil, tasas, obligaciones, resumen, disponibilidad, conciliacion, alertas, config, comisiones, deudas, historico, cursosActivos, metodosPago]
  );

  const recomendaciones = useMemo(() => {
    const lista = [];
    if (fiscales.vencidas > 0) lista.push('Registra el comprobante de las obligaciones vencidas y revisa si generan interes.');
    if (fiscales.porVencer > 0) lista.push('Agenda las obligaciones que vencen en 30 dias antes de que se acumulen.');
    if (Number(disponibilidad.libre) < 0) lista.push('El dinero libre esta negativo: revisa pagos comprometidos y cobros pendientes.');
    if (Math.abs(Number(conciliacion.diferencia) || 0) >= 0.01) lista.push('Concilia la diferencia entre ingresos aprobados y caja.');
    if (lista.length === 0) lista.push('Sin desviaciones criticas: mantén las tasas con fuente y el calendario al dia.');
    return lista.slice(0, 3);
  }, [fiscales, disponibilidad, conciliacion]);

  const [mensajes, setMensajes] = useState(() => cargarChat(uid));
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorChat, setErrorChat] = useState('');
  const [alertasCron, setAlertasCron] = useState([]);
  const finChat = useRef(null);

  useEffect(() => {
    let activo = true;
    const fecha = new Date().toISOString().slice(0, 10);
    getDocs(query(collection(db, 'fiscalAlertas'), where('fecha', '==', fecha), limit(10)))
      .then((snap) => {
        if (!activo) return;
        setAlertasCron(snap.docs.map((registro) => ({ id: registro.id, ...registro.data() })));
      })
      .catch(() => {
        // Las alertas del cron son un extra: si fallan, el panel sigue con las calculadas.
      });
    return () => {
      activo = false;
    };
  }, []);

  const alertasPanel = useMemo(() => {
    const titulos = new Set(alertas.map((alerta) => alerta.titulo));
    return [...alertas, ...alertasCron.filter((alerta) => !titulos.has(alerta.titulo))];
  }, [alertas, alertasCron]);

  useEffect(() => {
    guardarChat(uid, mensajes);
  }, [uid, mensajes]);

  useEffect(() => {
    if (finChat.current) finChat.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [mensajes, enviando]);

  const enviar = async (evento) => {
    evento.preventDefault();
    const mensaje = texto.trim();
    if (!mensaje || enviando) return;
    const historial = normalizarHistorialYvan(mensajes);
    setMensajes((prev) => [...prev, { rol: 'usuario', texto: mensaje }].slice(-MAX_MENSAJES));
    setTexto('');
    setErrorChat('');
    setEnviando(true);
    try {
      const resultado = await preguntarYvan({ mensaje, historial, contexto });
      if (!resultado?.ok) {
        setErrorChat(resultado?.respuesta || 'Yvan no pudo responder. Revisa la conexion e intentalo otra vez.');
        return;
      }
      setMensajes((prev) => [...prev, { rol: 'asistente', texto: String(resultado.respuesta || '').trim() }].slice(-MAX_MENSAJES));
    } catch {
      setErrorChat('Yvan no pudo responder. Revisa la conexion e intentalo otra vez.');
    } finally {
      setEnviando(false);
    }
  };

  const limpiarChat = () => {
    setMensajes([]);
    setErrorChat('');
    guardarChat(uid, []);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-2xl border border-cyan-100 bg-cyan-50/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-700 text-white">
            <Bot size={18} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-black text-slate-900">Yvan · estado y asesoría</h2>
            <p className="text-[11px] text-slate-600">Solo lectura · no ejecuta pagos ni cambios · {fechaCorta()}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={recargar}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-cyan-200 bg-white px-3 py-1.5 text-[11px] font-bold text-cyan-800 transition-colors hover:bg-cyan-100"
        >
          <RefreshCw size={13} aria-hidden="true" /> Actualizar estado
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Kpi icon={TrendingUp} label="Ingresos del mes" valor={formatearMonto(resumen.ingresosCaja, moneda)} pista="Caja cobrada" tono="emerald" />
        <Kpi icon={Banknote} label="Caja cobrada" valor={formatearMonto(disponibilidad.cajaCobrada, moneda)} pista="Historico operativo" tono="cyan" />
        <Kpi icon={Wallet} label="Libre para operar" valor={formatearMonto(disponibilidad.libre, moneda)} pista="Caja - bloqueos - por pagar" tono={Number(disponibilidad.libre) < 0 ? 'rose' : 'emerald'} />
        <Kpi icon={CalendarClock} label="Obligaciones" valor={`${fiscales.porVencer + fiscales.vencidas}`} pista={`${fiscales.vencidas} vencidas · ${fiscales.porVencer} por vencer`} tono={fiscales.vencidas > 0 ? 'rose' : fiscales.porVencer > 0 ? 'amber' : 'slate'} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <TarjetaGrafico icon={BarChart3} titulo="Ingresos vs egresos">
          <Barras serie={graficos.ingresosEgresos} moneda={moneda} />
        </TarjetaGrafico>
        <TarjetaGrafico icon={CircleDollarSign} titulo="Caja y compromisos">
          <Dona serie={graficos.caja} moneda={moneda} />
        </TarjetaGrafico>
        <TarjetaGrafico icon={CalendarClock} titulo="Obligaciones fiscales">
          <BarrasHorizontales serie={graficos.obligaciones} />
        </TarjetaGrafico>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <AlertTriangle size={15} className="text-amber-600" aria-hidden="true" />
            <h3 className="text-[11px] font-black uppercase tracking-wide text-slate-600">Alertas abiertas</h3>
          </div>
          {alertasPanel.length === 0 ? (
            <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <BadgeCheck size={15} aria-hidden="true" /> Sin desviaciones detectadas.
            </p>
          ) : (
            <ul className="space-y-2">
              {alertasPanel.map((alerta) => (
                <li key={`${alerta.tipo}-${alerta.titulo}`} className="flex items-start gap-2 rounded-xl bg-slate-50 p-2">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${alerta.severidad === 'critica' ? 'bg-rose-500' : alerta.severidad === 'alta' ? 'bg-amber-500' : 'bg-cyan-500'}`} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-800">
                      {alerta.titulo}
                      {alerta.origen === 'cron' ? (
                        <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-cyan-800">cron</span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-slate-600">{alerta.detalle}</p>
                    <Link to={alerta.ruta} className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-bold text-cyan-700 hover:underline">
                      Revisar <ChevronRight size={11} aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={15} className="text-cyan-700" aria-hidden="true" />
            <h3 className="text-[11px] font-black uppercase tracking-wide text-slate-600">Recomendaciones de Yvan</h3>
          </div>
          <ul className="space-y-2">
            {recomendaciones.map((recomendacion) => (
              <li key={recomendacion} className="flex items-start gap-2 text-[11px] text-slate-700">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                {recomendacion}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-900 text-white">
              <Bot size={14} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-black text-slate-900">Habla con Yvan</p>
              <p className="text-[10px] text-slate-500">Contexto fiscal y financiero del período · memoria local</p>
            </div>
          </div>
          <button
            type="button"
            onClick={limpiarChat}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
          >
            <Trash2 size={12} aria-hidden="true" /> Limpiar
          </button>
        </div>

        <div className="h-64 space-y-2 overflow-y-auto px-3 py-3">
          {mensajes.length === 0 ? (
            <div className="grid h-full place-items-center text-center">
              <div>
                <Landmark size={22} className="mx-auto text-cyan-700" aria-hidden="true" />
                <p className="mt-1 text-xs font-bold text-slate-700">Pregúntale por tasas, vencimientos, caja o conciliación.</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Ejemplo: “¿Qué tengo por vencer y cómo está mi caja?”</p>
              </div>
            </div>
          ) : (
            mensajes.map((mensaje, indice) => (
              <div key={`${mensaje.rol}-${indice}`} className={`flex ${mensaje.rol === 'usuario' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[12px] leading-relaxed ${mensaje.rol === 'usuario' ? 'bg-cyan-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
                  {mensaje.texto}
                </div>
              </div>
            ))
          )}
          {enviando ? (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 px-3 py-2 text-[12px] font-semibold text-slate-500">Yvan está revisando tus datos…</div>
            </div>
          ) : null}
          {errorChat ? <p className="text-[11px] font-semibold text-rose-600">{errorChat}</p> : null}
          <div ref={finChat} />
        </div>

        <form onSubmit={enviar} className="flex items-end gap-2 border-t border-slate-100 p-2">
          <textarea
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            onKeyDown={(evento) => {
              if (evento.key === 'Enter' && !evento.shiftKey) {
                evento.preventDefault();
                enviar(evento);
              }
            }}
            rows={1}
            maxLength={600}
            placeholder="Escribe tu pregunta fiscal o financiera…"
            className="min-h-10 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-[12px] text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-100"
          />
          <button
            type="submit"
            disabled={enviando || !texto.trim()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-cyan-700 px-3 text-xs font-black text-white transition-colors hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={14} aria-hidden="true" /> Enviar
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 text-[10px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1"><Activity size={12} aria-hidden="true" /> Cálculos deterministas</span>
        <span className="inline-flex items-center gap-1"><BadgeCheck size={12} aria-hidden="true" /> Sin PII de estudiantes</span>
        <span className="inline-flex items-center gap-1"><Bot size={12} aria-hidden="true" /> No ejecuta pagos ni cambios</span>
        {cargando ? <span className="text-cyan-700">Cargando datos fiscales…</span> : null}
      </div>
    </div>
  );
};

export default FiscalYvan;
