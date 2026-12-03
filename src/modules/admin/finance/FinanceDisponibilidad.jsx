// @build: 2026-12-03 | id: FINANCE-DISPONIBILIDAD | desc: Dinero bloqueado vs libre con detalle por sesión (T-198 / FT-102)
import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Download, Lock, PiggyBank, Users, Wallet } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { formatearMonto, formatearNumero } from '../../shared/utils/currency';
import { FinBadge, FinEmpty, FinKpi, FinSection } from './components/FinanceUI';
import { calcularDisponibilidad, descargarCSV } from './financeUtils';

const ETIQUETAS_ESTADO = {
  asignada: 'Asignada',
  en_curso: 'En curso',
  ausente: 'Ausente',
  tiempo_pendiente: 'Tiempo pendiente',
  completado: 'Completada',
  cancelada: 'Cancelada',
  cancelado: 'Cancelada'
};

const TONO_SEVERIDAD = { alta: 'rose', media: 'amber', baja: 'slate' };
const ETIQUETA_SEVERIDAD = { alta: 'Alta', media: 'Media', baja: 'Baja' };

const formatearFecha = (valor) => {
  if (!valor) return '—';
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor));
  if (!coincidencia) return String(valor);
  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
};

const montoBs = (valor) => `Bs. ${formatearNumero(valor)}`;

const FinanceDisponibilidad = () => {
  const { reservas, cursos, instructores, proveedores, movimientos, config } = useContext(AppContext);
  const moneda = config?.monedaPagoStaff || 'USD';

  const disponibilidad = useMemo(
    () => calcularDisponibilidad({ reservas, instructores, proveedores, movimientos, config }),
    [reservas, instructores, proveedores, movimientos, config]
  );

  const reservaPorId = useMemo(
    () => new Map((reservas || []).map((reserva) => [String(reserva.id), reserva])),
    [reservas]
  );
  const cursoPorId = useMemo(
    () => new Map((cursos || []).map((curso) => [String(curso.id), curso])),
    [cursos]
  );
  const instructorPorId = useMemo(
    () => new Map((instructores || []).map((item) => [String(item.id), item])),
    [instructores]
  );
  const proveedorPorId = useMemo(
    () => new Map((proveedores || []).map((item) => [String(item.id), item])),
    [proveedores]
  );

  const pagoVESDe = (reservaId) => {
    if (reservaId == null) return null;
    const valor = Number(reservaPorId.get(String(reservaId))?.pagoTotalVES);
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  };

  const nombreCurso = (cursoId) => {
    if (cursoId == null || cursoId === '') return '—';
    return cursoPorId.get(String(cursoId))?.nombre || String(cursoId);
  };

  const nombreInstructor = (instructorId) => {
    if (instructorId == null || instructorId === '') return '—';
    const instructor = instructorPorId.get(String(instructorId));
    if (!instructor) return '—';
    return `${instructor.nombre || ''} ${instructor.apellido || ''}`.trim() || String(instructorId);
  };

  const nombreProveedor = (proveedorId) => {
    if (proveedorId == null || proveedorId === '') return '—';
    const proveedor = proveedorPorId.get(String(proveedorId));
    if (!proveedor) return '—';
    return `${proveedor.nombre || ''} ${proveedor.apellido || ''}`.trim() || String(proveedorId);
  };

  const estadoTexto = (sesion) => ETIQUETAS_ESTADO[sesion.estadoLogico] || sesion.motivo || sesion.estadoLogico || '—';

  const bloqueadas = useMemo(
    () => disponibilidad.sesiones
      .filter((sesion) => sesion.bloqueada)
      .sort((a, b) => String(a.fecha || a.fecha2 || '').localeCompare(String(b.fecha || b.fecha2 || ''))),
    [disponibilidad.sesiones]
  );

  const bloqueadoBs = useMemo(() => {
    let total = 0;
    let conMonto = 0;
    bloqueadas.forEach((sesion) => {
      const valor = pagoVESDe(sesion.reservaId);
      if (valor != null) {
        total += valor;
        conMonto += 1;
      }
    });
    return { total, conMonto };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloqueadas, reservaPorId]);

  const librePositivo = disponibilidad.libre >= 0;

  const exportarSesiones = () => {
    const filas = bloqueadas.map((sesion) => ({
      Fecha: formatearFecha(sesion.fecha || sesion.fecha2),
      Estudiante: sesion.estudiante || '—',
      Curso: nombreCurso(sesion.cursoId),
      Tutor: nombreInstructor(sesion.tutorId),
      'Proveedor/Moto': nombreProveedor(sesion.proveedorId),
      'Monto USD': sesion.monto,
      'Bs al cobrar': pagoVESDe(sesion.reservaId) != null ? pagoVESDe(sesion.reservaId) : '—',
      'Días para liberar': sesion.diasParaLiberar != null ? sesion.diasParaLiberar : '—',
      'Estado/Motivo': estadoTexto(sesion)
    }));
    descargarCSV('sesiones-bloqueadas', filas);
  };

  const exportarComisiones = () => {
    const filas = disponibilidad.comisiones.map((comision) => ({
      Nombre: comision.nombre || '—',
      Tipo: comision.tipo === 'instructor' ? 'Tutor' : 'Proveedor',
      'Monto USD': comision.monto,
      Reservas: (comision.reservaIds || []).length
    }));
    descargarCSV('por-pagar-actores', filas);
  };

  return (
    <div className="space-y-4 tab-transition">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <FinKpi
          label="Caja cobrada"
          value={formatearMonto(disponibilidad.cajaCobrada, moneda)}
          icon={Wallet}
          tone="blue"
          hint="Ingresos menos egresos"
        />
        <FinKpi
          label="Bloqueado por sesiones"
          value={formatearMonto(disponibilidad.bloqueadoSesiones, moneda)}
          icon={Lock}
          tone="amber"
          hint={bloqueadoBs.conMonto > 0 ? `≈ ${montoBs(bloqueadoBs.total)} al cobrar` : 'Bs. —'}
        />
        <FinKpi
          label="Por pagar a actores"
          value={formatearMonto(disponibilidad.porPagarActores, moneda)}
          icon={Users}
          tone="indigo"
          hint={`${disponibilidad.comisiones.length} actores`}
        />
        <FinKpi
          label="Libre para operar"
          value={formatearMonto(disponibilidad.libre, moneda)}
          icon={PiggyBank}
          tone={librePositivo ? 'emerald' : 'rose'}
          hint={librePositivo ? 'Disponible' : 'En déficit'}
        />
      </div>

      <FinSection
        title="Sesiones con dinero bloqueado"
        icon={Lock}
        subtitle="Cobros aprobados de sesiones que aún no se completan. Ordenadas por fecha."
        action={(
          <button
            type="button"
            onClick={exportarSesiones}
            disabled={bloqueadas.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} /> Exportar CSV
          </button>
        )}
      >
        {bloqueadas.length === 0 ? (
          <FinEmpty title="Sin dinero bloqueado" description="No hay sesiones aprobadas en curso que comprometan caja." />
        ) : (
          <div
            className="overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Tabla de sesiones bloqueadas, desplazamiento horizontal en pantallas pequeñas"
          >
            <table className="w-full min-w-[780px] text-left text-xs">
              <caption className="sr-only">Sesiones aprobadas con dinero bloqueado</caption>
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                  <th scope="col" className="py-2 pr-3 whitespace-nowrap">Fecha</th>
                  <th scope="col" className="py-2 pr-3">Estudiante</th>
                  <th scope="col" className="py-2 pr-3">Curso</th>
                  <th scope="col" className="py-2 pr-3">Tutor</th>
                  <th scope="col" className="py-2 pr-3 whitespace-nowrap">Proveedor/Moto</th>
                  <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Monto USD</th>
                  <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Bs al cobrar</th>
                  <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Días</th>
                  <th scope="col" className="py-2 whitespace-nowrap">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bloqueadas.map((sesion) => {
                  const fecha = sesion.fecha || sesion.fecha2;
                  const bs = pagoVESDe(sesion.reservaId);
                  return (
                    <tr key={sesion.reservaId ?? `${sesion.estudiante}-${fecha}`} className="align-top">
                      <td className="py-2.5 pr-3 text-slate-700 whitespace-nowrap">
                        {formatearFecha(fecha)}
                        {sesion.fecha2 && sesion.fecha2 !== sesion.fecha && (
                          <span className="block text-[10px] text-slate-400">+ {formatearFecha(sesion.fecha2)}</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-slate-800">{sesion.estudiante || '—'}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{nombreCurso(sesion.cursoId)}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{nombreInstructor(sesion.tutorId)}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{nombreProveedor(sesion.proveedorId)}</td>
                      <td className="py-2.5 pr-3 text-right font-black text-slate-900 tabular-nums whitespace-nowrap">
                        {formatearMonto(sesion.monto, moneda)}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {bs != null ? montoBs(bs) : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                        {sesion.diasParaLiberar != null ? `${sesion.diasParaLiberar} d` : '—'}
                      </td>
                      <td className="py-2.5 whitespace-nowrap">
                        <FinBadge tone="amber">{estadoTexto(sesion)}</FinBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </FinSection>

      <div className="grid md:grid-cols-2 gap-4">
        <FinSection
          title="Por pagar a actores"
          icon={Users}
          subtitle="Comisiones pendientes de tutores y proveedores."
          action={(
            <button
              type="button"
              onClick={exportarComisiones}
              disabled={disponibilidad.comisiones.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={14} /> CSV
            </button>
          )}
        >
          {disponibilidad.comisiones.length === 0 ? (
            <FinEmpty title="Nada por pagar" description="No hay comisiones pendientes de tutores ni proveedores." />
          ) : (
            <div className="divide-y divide-slate-100">
              {disponibilidad.comisiones.map((comision) => (
                <div key={`${comision.tipo}-${comision.staffId}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FinBadge tone={comision.tipo === 'instructor' ? 'blue' : 'indigo'}>
                        {comision.tipo === 'instructor' ? 'Tutor' : 'Proveedor'}
                      </FinBadge>
                      <p className="text-xs font-bold text-slate-800 truncate">{comision.nombre || '—'}</p>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">{(comision.reservaIds || []).length} reservas</p>
                  </div>
                  <p className="text-xs font-black text-amber-700 tabular-nums shrink-0">
                    {formatearMonto(comision.monto, moneda)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </FinSection>

        <FinSection title="Alertas" icon={AlertTriangle} subtitle="Situaciones que requieren revisión del Operador.">
          {disponibilidad.alertas.length === 0 ? (
            <p className="text-xs text-emerald-700 font-bold py-4 text-center">Sin alertas: la caja está en orden.</p>
          ) : (
            <div className="space-y-2">
              {disponibilidad.alertas.map((alerta, indice) => (
                <div
                  key={`${alerta.tipo}-${alerta.reservaId || indice}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                >
                  <div className="flex items-start gap-2">
                    <FinBadge tone={TONO_SEVERIDAD[alerta.severidad] || 'slate'}>
                      {ETIQUETA_SEVERIDAD[alerta.severidad] || 'Info'}
                    </FinBadge>
                    <p className="flex-1 text-xs text-slate-700 leading-snug">{alerta.mensaje}</p>
                  </div>
                  {alerta.reservaId && (
                    <Link
                      to={`/admin/reserva/${alerta.reservaId}`}
                      className="mt-1 inline-block text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Ver reserva →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </FinSection>
      </div>
    </div>
  );
};

export default FinanceDisponibilidad;
