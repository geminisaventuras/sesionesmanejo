// FT-073: tarjeta resumen por rol del hub. Solo números operativos y
// movimientos sin PII (sin nombres, teléfonos ni direcciones).
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bike, ChevronRight, GraduationCap, Truck } from 'lucide-react';
import { AppContext } from '../../../../context/AppContextValue';
import { useReservasInstructor } from '../../../instructor/hooks/useReservasInstructor';
import { useOcupacionProveedor } from '../../../proveedor/hooks/useOcupacionProveedor';
import { MovilidadService } from '../../../inscripcion/services/MovilidadService';
import { MOVILIDAD_ETIQUETAS } from '../../../inscripcion/utils/movilidadHelpers';
import { reservaTieneDiaProximo } from '../../../proveedor/utils/agendaProveedor';
import { fechaVetHoy } from '../../utils/reservaHelpers';
import { PANEL_META } from '../../utils/rolesUsuario';

const ICONOS = {
  instructor: GraduationCap,
  proveedor: Truck,
  movilidad: Bike,
};

const ACCESOS = {
  instructor: [
    { to: '/instructor', label: 'Agenda' },
    { to: '/finanzas?rol=instructor', label: 'Finanzas' },
  ],
  proveedor: [
    { to: '/proveedor', label: 'Agenda' },
    { to: '/finanzas?rol=proveedor', label: 'Finanzas' },
  ],
  movilidad: [{ to: '/movilidad', label: 'Traslados' }],
};

const fechaCorta = (fecha) => {
  const texto = String(fecha || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return 'Sin fecha';
  const [, mes, dia] = texto.split('-');
  return `${dia}/${mes}`;
};

const estadoVisible = (reserva) => reserva?.estadoCurso || reserva?.estadoPago || 'Sin estado';

const nombreSesion = (reserva, cursos) => {
  if (reserva?.cursoNombre) return reserva.cursoNombre;
  const curso = (cursos || []).find((c) => String(c.id) === String(reserva?.cursoId));
  return curso?.nombre || 'Sesión';
};

const Kpi = ({ valor, etiqueta }) => (
  <div className="rounded-xl bg-gray-50 px-2.5 py-2">
    <p className="text-xl font-black leading-none text-gray-900">{valor}</p>
    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">{etiqueta}</p>
  </div>
);

const Cargando = () => (
  <div className="grid grid-cols-2 gap-2" aria-hidden="true">
    <div className="h-14 animate-pulse rounded-xl bg-gray-100" />
    <div className="h-14 animate-pulse rounded-xl bg-gray-100" />
  </div>
);

const NoDisponible = () => (
  <p className="text-[11px] font-bold text-amber-600">No disponible por ahora.</p>
);

const Movimientos = ({ items }) => {
  if (!items.length) {
    return <p className="text-[11px] text-gray-400">Sin movimientos recientes.</p>;
  }
  return (
    <ul className="space-y-1.5">
      {items.map((item, indice) => (
        <li key={item.id || indice} className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate text-gray-700">{item.titulo}</span>
          <span className="shrink-0 font-bold text-gray-400">{item.detalle}</span>
        </li>
      ))}
    </ul>
  );
};

function ResumenTutor({ uid, cursos }) {
  const { reservas, cargando, error } = useReservasInstructor(uid);
  const hoy = fechaVetHoy();

  const hoyCount = (reservas || []).filter(
    (r) => (r.fecha === hoy || r.fecha2 === hoy) && r.estadoPago !== 'Cancelado' && r.estadoPago !== 'Rechazado'
  ).length;

  const activas = (reservas || []).filter(
    (r) =>
      r.estadoPago !== 'Cancelado' &&
      r.estadoPago !== 'Rechazado' &&
      String(r.fecha || '') >= hoy
  ).length;

  const ultimos = useMemo(
    () =>
      [...(reservas || [])]
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))
        .slice(0, 2)
        .map((r) => ({
          id: r.id,
          titulo: nombreSesion(r, cursos),
          detalle: `${fechaCorta(r.fecha)} · ${estadoVisible(r)}`,
        })),
    [reservas, cursos]
  );

  if (cargando) return <Cargando />;
  if (error) return <NoDisponible />;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <Kpi valor={hoyCount} etiqueta="Sesiones hoy" />
        <Kpi valor={activas} etiqueta="Activas" />
      </div>
      <Movimientos items={ultimos} />
    </div>
  );
}

function ResumenProveedor({ uid, cursos }) {
  const { isReservaActiva } = useContext(AppContext);
  const { reservas, cargando, error } = useOcupacionProveedor(uid);
  const hoy = fechaVetHoy();

  const activas = (reservas || []).filter(
    (r) =>
      isReservaActiva?.(r) &&
      r.estadoCurso !== 'Aprobado' &&
      r.estadoCurso !== 'Cancelado' &&
      reservaTieneDiaProximo(r, hoy, uid)
  ).length;

  const completadas = (reservas || []).filter(
    (r) => r.estadoCurso === 'Aprobado' && r.estadoPago !== 'Cancelado'
  ).length;

  const ultimos = useMemo(
    () =>
      [...(reservas || [])]
        .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')))
        .slice(0, 2)
        .map((r) => ({
          id: r.id,
          titulo: nombreSesion(r, cursos),
          detalle: `${fechaCorta(r.fecha)} · ${estadoVisible(r)}`,
        })),
    [reservas, cursos]
  );

  if (cargando) return <Cargando />;
  if (error) return <NoDisponible />;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <Kpi valor={activas} etiqueta="Asignaciones" />
        <Kpi valor={completadas} etiqueta="Completadas" />
      </div>
      <Movimientos items={ultimos} />
    </div>
  );
}

function ResumenMovilidad({ uid }) {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(Boolean(uid));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!uid) {
      setSolicitudes([]);
      setCargando(false);
      return undefined;
    }
    let activo = true;
    setCargando(true);
    setError(null);
    MovilidadService.listarPorPrestador(uid)
      .then((data) => {
        if (!activo) return;
        setSolicitudes(data || []);
        setCargando(false);
      })
      .catch(() => {
        if (!activo) return;
        setError('No disponible');
        setSolicitudes([]);
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [uid]);

  const hoy = fechaVetHoy();
  const activos = solicitudes.filter((s) =>
    ['asignada', 'en_camino', 'recogido', 'en_sesion', 'retorno'].includes(s.estado)
  ).length;
  const hoyCount = solicitudes.filter(
    (s) => s.fecha === hoy || s.fecha2 === hoy
  ).length;

  const ultimos = solicitudes.slice(0, 2).map((s) => ({
    id: s.id,
    titulo: `Traslado · ${MOVILIDAD_ETIQUETAS[s.estado] || s.estado || 'Sin estado'}`,
    detalle: `${fechaCorta(s.fecha)}${s.horaRecogida || s.horaInicio ? ` · ${s.horaRecogida || s.horaInicio}` : ''}`,
  }));

  if (cargando) return <Cargando />;
  if (error) return <NoDisponible />;

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <Kpi valor={activos} etiqueta="Activos" />
        <Kpi valor={hoyCount} etiqueta="Hoy" />
      </div>
      <Movimientos items={ultimos} />
    </div>
  );
}

export default function RoleSummaryCard({ panel, user }) {
  const { cursos } = useContext(AppContext);
  const meta = PANEL_META[panel];
  const Icono = ICONOS[panel];
  const esActivo = user?.panelActivo === panel;

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm ${
        esActivo ? 'border-blue-200' : 'border-gray-100'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="rounded-xl bg-slate-900 p-2 text-white">
            <Icono size={18} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-gray-900">{meta.label}</h3>
            <p className="truncate text-[11px] text-gray-500">{meta.descripcion}</p>
          </div>
        </div>
        {esActivo && (
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" title="Último panel activo">
            <span className="sr-only">Último panel activo</span>
          </span>
        )}
      </div>

      <div className="min-h-[92px]">
        {panel === 'instructor' && <ResumenTutor uid={user?.uid} cursos={cursos} />}
        {panel === 'proveedor' && <ResumenProveedor uid={user?.uid} cursos={cursos} />}
        {panel === 'movilidad' && <ResumenMovilidad uid={user?.uid} />}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ACCESOS[panel].map((acceso) => (
          <Link
            key={acceso.to}
            to={acceso.to}
            className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[10px] font-black text-gray-700 hover:bg-gray-50"
          >
            {acceso.label}
          </Link>
        ))}
      </div>

      <Link
        to={meta.ruta}
        className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-black text-white hover:bg-slate-800"
      >
        Entrar al panel
        <ChevronRight size={14} />
      </Link>
    </article>
  );
}
