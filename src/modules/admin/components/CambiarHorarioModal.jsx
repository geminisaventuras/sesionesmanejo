// @build: 2026-09-28.20-45-00 | id: REPOSICION-D2 | backup: CambiarHorarioModal.jsx.backup-20260928-202258 | desc: Modal con modo "Cambiar todo" y modo "Reponer D2" (post-inicio)
import { useState, useMemo, useCallback, useEffect } from 'react';
import { Calendar, Clock, AlertTriangle, X, Repeat } from 'lucide-react';
import { obtenerLocksActivos } from '../utils/reservaHorarioHelpers';
import { detectarConflictosReprogramacion, mensajeConflictoReprogramacion } from '../utils/reprogramacionConflictos';
import { isPastBlock, getHoraIdOcupacion, getMotoIdOcupacion } from '../../shared/utils/reservaHelpers';
import { useBloqueosAdmin } from '../../../hooks/useBloqueosAdmin';
import { useBloqueosProveedor } from '../../../hooks/useBloqueosProveedor';
import { afectaFechaAdmin, afectaHorarioAdmin, afectaProveedor } from '../../shared/utils/bloqueosHelpers';
import { etiquetaMoto } from '../../shared/utils/motosHelpers';
import { analizarFechaReprogramacion, LIMITE_BUSQUEDA_DIAS, sumarDias } from '../utils/disponibilidadReprogramacion';
import { buscarProximaDisponibilidadFresca } from '../services/DisponibilidadReprogramacionService';

const formatearFechaCorta = (iso) => (
  typeof iso === 'string' ? iso.split('-').reverse().join('/') : ''
);
export default function CambiarHorarioModal({
  reserva,
  ctx,
  onConfirmar,
  onCancelar,
  onConflicto
}) {
  const { horarios, ocupacionConfirmada, cursos, instructores, motos } = ctx;

  // ── Detectar si se puede activar el modo "Reponer D2" ────────
  const curso = cursos.find(c => String(c.id) === String(reserva.cursoId));
  const esCursoDosDias = (curso?.duracionTotal || 240) > 120;

  const modulosEstadoArr = reserva.modulosEstado ? Object.values(reserva.modulosEstado) : [];
  const hayModulosCompletados = modulosEstadoArr.some(m => m?.fecha);
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
  const d1YaPaso = reserva.fecha && reserva.fecha < hoy;
  const puedeReponerD2 = esCursoDosDias && (d1YaPaso || hayModulosCompletados);

  // ── Estado del modal ─────────────────────────────────────────
  const [modo, setModo] = useState(puedeReponerD2 ? 'reponer_d2' : 'cambio_total');

  // Modo cambio_total (comportamiento actual)
  const [nuevaFecha, setNuevaFecha] = useState(reserva.fecha || '');
  // FT-097: se precarga el bloque original para que "Próxima pareja" quede
  // activo sin obligar a elegir la hora de nuevo.
  const [nuevoHoraId, setNuevoHoraId] = useState(reserva.horaId || '');
  // FT-097: D2 editable. Vacío = automático D1 + 1 (comportamiento actual).
  const [nuevaFecha2Manual, setNuevaFecha2Manual] = useState('');

  // Modo reponer_d2 (nuevo)
  const [nuevaFecha2, setNuevaFecha2] = useState('');
  const [horaIdReposicion, setHoraIdReposicion] = useState('h3');
  const [motoReposicionId, setMotoReposicionId] = useState(reserva.motoAsignadaId || '');

  // Comunes
  const [motivo, setMotivo] = useState('');
  const [categoriaMotivo, setCategoriaMotivo] = useState('personal');
  const [notasAdmin, setNotasAdmin] = useState('');
  const [advertencias, setAdvertencias] = useState([]);
  const [conflictos, setConflictos] = useState([]);
  const [validando, setValidando] = useState(false);
  const [buscandoDisponibilidad, setBuscandoDisponibilidad] = useState(false);
  const [sugerenciaDisponibilidad, setSugerenciaDisponibilidad] = useState(null);

  // ── Fecha2 automática para modo cambio_total ────────────────
  const nuevaFecha2Calculada = useMemo(() => {
    if (modo !== 'cambio_total' || !nuevaFecha || !esCursoDosDias) return null;
    const fechaObj = new Date(nuevaFecha + 'T12:00:00');
    fechaObj.setDate(fechaObj.getDate() + 1);
    return fechaObj.toISOString().split('T')[0];
  }, [nuevaFecha, esCursoDosDias, modo]);

  // FT-097: D2 efectiva = manual si existe; si no, D1 + 1. Sin edición manual,
  // el comportamiento es idéntico al actual.
  const nuevaFecha2Efectiva = modo === 'cambio_total'
    ? (nuevaFecha2Manual || nuevaFecha2Calculada)
    : null;

  // SSOT-BLOQUEOS: carga bloqueos admin + proveedor para las 2 fechas del curso.
  // Modo cambio_total: valida nuevaFecha + nuevaFecha2Calculada.
  // Modo reponer_d2: valida solo nuevaFecha2.
  const { bloqueos: bloqueosAdmin } = useBloqueosAdmin(true);
  const bloqueosProvF1 = useBloqueosProveedor(nuevaFecha);
  const bloqueosProvF2 = useBloqueosProveedor(nuevaFecha2Efectiva || nuevaFecha2);

  const fechaEfectiva1 = modo === 'reponer_d2' ? nuevaFecha2 : nuevaFecha;
  const fechaEfectiva2 = modo === 'reponer_d2' ? null : nuevaFecha2Efectiva;

  // Los bloqueos "Todas mis motos" del proveedor solo aplican a sus motos.
  const obtenerProveedorMoto = (motoId) =>
    (motos || []).find(m => String(m.id) === String(motoId))?.proveedorId;

  const horaLabel = useMemo(
    () => (horarios || []).find(h => String(h.id) === String(nuevoHoraId))?.label || '',
    [horarios, nuevoHoraId]
  );

  const motoEfectiva = reserva.traeMoto === 'Sí' ? null : (reserva.motoAsignadaId || null);
  const motoProveedorId = obtenerProveedorMoto(motoEfectiva);

  const bloqueosProveedor = useMemo(() => {
    const mapa = new Map();
    [...(bloqueosProvF1 || []), ...(bloqueosProvF2 || [])].forEach((bloqueo) => {
      mapa.set(bloqueo.id || `${bloqueo.motoId}|${bloqueo.fecha}|${bloqueo.horaInicio}`, bloqueo);
    });
    return [...mapa.values()];
  }, [bloqueosProvF1, bloqueosProvF2]);

  // FT-097: causas concretas por fecha para el panel informativo del modal.
  const causasDisponibilidad = useMemo(() => {
    if (modo !== 'cambio_total' || !nuevoHoraId) return [];
    const base = {
      horaId: nuevoHoraId,
      horaLabel,
      reserva,
      motoId: motoEfectiva,
      motoProveedorId,
      ocupacionConfirmada,
      bloqueosAdmin,
      bloqueosProveedor,
      hoy,
      excluirReservaId: reserva.id
    };
    const fechas = esCursoDosDias
      ? [nuevaFecha, nuevaFecha2Efectiva].filter(Boolean)
      : [nuevaFecha].filter(Boolean);
    return fechas.flatMap((fecha) => analizarFechaReprogramacion({ ...base, fecha }).causas);
  }, [modo, nuevoHoraId, horaLabel, reserva, motoEfectiva, motoProveedorId, ocupacionConfirmada, bloqueosAdmin, bloqueosProveedor, hoy, esCursoDosDias, nuevaFecha, nuevaFecha2Efectiva]);

  // ── Horarios disponibles para la fecha según el modo ────────
  const horariosDisponibles = useMemo(() => {
    const fechaParaFiltrar = modo === 'reponer_d2' ? nuevaFecha2 : nuevaFecha;
    if (!fechaParaFiltrar) return [];

      const otraOcupaSlot = (r, horaId) => {
      if (r.estadoPago !== 'Aprobado' && r.estadoPago !== 'Pendiente') return false;

      const horaOcupada = getHoraIdOcupacion(r, fechaParaFiltrar);
      if (horaOcupada === null || String(horaOcupada) !== String(horaId)) return false;

      // La propia reserva ocupa el slot actual (para no ofrecer el mismo bloque).
      if (String(r.id) === String(reserva.id)) return true;

      // Solo bloquea si comparte instructor o moto con la reserva actual.
      // D2: la moto de `r` se resuelve por fecha (motoReposicionId en fecha2).
      const motoActual = modo === 'reponer_d2' ? (motoReposicionId || reserva.motoAsignadaId) : reserva.motoAsignadaId;
      const motoR = getMotoIdOcupacion(r, fechaParaFiltrar);
      const mismaInstructor = String(r.instructorId) === String(reserva.instructorId);
      const mismaMoto = motoActual && motoR && String(motoR) === String(motoActual);
      return mismaInstructor || mismaMoto;
    };

       const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });

    return horarios.filter(h => {
      if (!h.activo) return false;
      if (modo === 'cambio_total' && h.isLunch) return false;
      // En modo reponer_d2 SÍ permitimos h3 (almuerzo)

      // Filtrar bloques cuyo horario de inicio ya pasó (solo aplica si la fecha es hoy)
      if (isPastBlock(fechaParaFiltrar, h.label, hoy)) return false;

      // SSOT-BLOQUEOS: validar contra AMBAS fechas (cursos 2 dias).
      const bloqueadoAdmin = (bloqueosAdmin || []).some(b => {
        if (!afectaHorarioAdmin(b, h.id)) return false;
        if (afectaFechaAdmin(b, fechaEfectiva1, reserva.sedeId)) return true;
        if (fechaEfectiva2 && afectaFechaAdmin(b, fechaEfectiva2, reserva.sedeId)) return true;
        return false;
      });
      if (bloqueadoAdmin) return false;

      const motoValidar = modo === 'reponer_d2'
        ? (motoReposicionId || reserva.motoAsignadaId)
        : reserva.motoAsignadaId;
      if (motoValidar) {
        const bloqueadoProvF1 = (bloqueosProvF1 || []).some(b =>
          afectaProveedor(b, motoValidar, fechaEfectiva1, h.label, obtenerProveedorMoto(motoValidar)));
        if (bloqueadoProvF1) return false;
        if (fechaEfectiva2) {
          const bloqueadoProvF2 = (bloqueosProvF2 || []).some(b =>
            afectaProveedor(b, motoValidar, fechaEfectiva2, h.label, obtenerProveedorMoto(motoValidar)));
          if (bloqueadoProvF2) return false;
        }
      }

      return !(ocupacionConfirmada || []).some(r => otraOcupaSlot(r, h.id));
    });
  }, [nuevaFecha, nuevaFecha2, modo, horarios, ocupacionConfirmada, reserva.id, reserva.sedeId, motoReposicionId, reserva.motoAsignadaId, bloqueosAdmin, bloqueosProvF1, bloqueosProvF2, fechaEfectiva1, fechaEfectiva2, motos]);

  // FT-097: si el bloque original deja de estar disponible al cambiar la fecha,
  // se limpia para no arrastrar un horario inválido. Si aún no hay horarios
  // cargados (fecha pasada o datos en vuelo), se conserva la precarga.
  useEffect(() => {
    if (!nuevoHoraId) return;
    // No limpiar la precarga mientras D1 siga siendo la fecha histórica.
    if (nuevaFecha && nuevaFecha < hoy) return;
    const disponibles = horariosDisponibles || [];
    if (disponibles.length === 0) return;
    const sigueDisponible = disponibles.some(h => String(h.id) === String(nuevoHoraId));
    if (!sigueDisponible) setNuevoHoraId('');
  }, [nuevoHoraId, horariosDisponibles, nuevaFecha, hoy]);

  // ── Validaciones al seleccionar ─────────────────────────────
  const validarSeleccion = useCallback(async (override = {}) => {
    const fechaValidar = modo === 'reponer_d2' ? nuevaFecha2 : nuevaFecha;
    const horaValidar = override.horaId ?? (modo === 'reponer_d2' ? horaIdReposicion : nuevoHoraId);
    if (!fechaValidar || !horaValidar) return;

    setValidando(true);
    const advertenciasTemp = [];

    const locks = await obtenerLocksActivos(fechaValidar, horaValidar);
    if (locks.length > 0) {
      advertenciasTemp.push({
        tipo: 'lock',
        mensaje: `Hay ${locks.length} usuario(s) seleccionando este horario actualmente.`
      });
    }

    // SSOT-BLOQUEOS: validar bloqueosAdmin + bloqueosProveedor sobre ambas fechas.
    const labelValidar = (horarios || []).find(h => String(h.id) === String(horaValidar))?.label;
    const bloqueadoAdmin = (bloqueosAdmin || []).some(b => {
      if (!afectaHorarioAdmin(b, horaValidar)) return false;
      if (afectaFechaAdmin(b, fechaEfectiva1, reserva.sedeId)) return true;
      if (fechaEfectiva2 && afectaFechaAdmin(b, fechaEfectiva2, reserva.sedeId)) return true;
      return false;
    });
    if (bloqueadoAdmin) {
      advertenciasTemp.push({
        tipo: 'bloqueo_admin',
        mensaje: 'Este horario está bloqueado por la administración.'
      });
    }

    const motoEfectiva = override.motoId === undefined ? motoReposicionId : override.motoId;
    const motoValidarB = modo === 'reponer_d2'
      ? (motoEfectiva || reserva.motoAsignadaId)
      : reserva.motoAsignadaId;
    if (motoValidarB && labelValidar) {
      const bloqueadoProv = (bloqueosProvF1 || []).some(b =>
        afectaProveedor(b, motoValidarB, fechaEfectiva1, labelValidar, obtenerProveedorMoto(motoValidarB)));
      const bloqueadoProv2 = fechaEfectiva2 && (bloqueosProvF2 || []).some(b =>
        afectaProveedor(b, motoValidarB, fechaEfectiva2, labelValidar, obtenerProveedorMoto(motoValidarB)));
      if (bloqueadoProv || bloqueadoProv2) {
        advertenciasTemp.push({
          tipo: 'bloqueo_proveedor',
          mensaje: 'La moto está bloqueada por el proveedor en este horario.'
        });
      }
    }

    // D9: los conflictos de tutor/moto BLOQUEAN el guardado (no son advertencia).
    // En reponer_d2 solo se evalúa el bloque/fecha de reposición; en cambio
    // total se evalúan D1 y D2. Se excluye la propia reserva y las canceladas.
    const fechasValidar = modo === 'reponer_d2'
      ? [nuevaFecha2].filter(Boolean)
      : [nuevaFecha, nuevaFecha2Efectiva].filter(Boolean);
    const motoValidar = reserva.traeMoto === 'Sí'
      ? null
      : (modo === 'reponer_d2'
        ? (motoEfectiva || reserva.motoAsignadaId)
        : reserva.motoAsignadaId);

    const resultadoConflictos = detectarConflictosReprogramacion({
      reserva,
      ocupacionConfirmada,
      fechas: fechasValidar,
      horaId: horaValidar,
      instructorId: reserva.instructorId,
      motoId: motoValidar,
      excluirReservaId: reserva.id
    });

    setConflictos(resultadoConflictos.conflictos);
    setAdvertencias(advertenciasTemp);
    setValidando(false);
  }, [nuevaFecha, nuevaFecha2, nuevaFecha2Efectiva, modo, horaIdReposicion, nuevoHoraId, motoReposicionId, reserva, ocupacionConfirmada, horarios, bloqueosAdmin, bloqueosProvF1, bloqueosProvF2, fechaEfectiva1, fechaEfectiva2, motos]);

  // ── Guardia de cancelada ─────────────────────────────────────
  // Una reserva cancelada no puede reprogramarse: no se escribe reserva,
  // espejo, locks ni auditoría.
  const reservaCancelada = reserva?.estadoPago === 'Cancelado';

  // ── Confirmar ────────────────────────────────────────────────
  const handleConfirmar = () => {
    if (reservaCancelada) return;

    // FT-097: en cursos de 2 días, D2 debe existir y ser posterior a D1.
    // Sin edición manual sigue siendo D1 + 1 (comportamiento actual).
    if (modo === 'cambio_total' && esCursoDosDias) {
      if (!nuevaFecha2Efectiva || nuevaFecha2Efectiva <= nuevaFecha) {
        setAdvertencias([{
          tipo: 'fecha_d2',
          mensaje: 'El Día 2 debe ser una fecha posterior al Día 1.'
        }]);
        return;
      }
    }

    // SSOT-BLOQUEOS: freno táctico. Si el usuario seleccionó un horario bloqueado
    // (por race condition o porque no revalidó), no dejamos confirmar.
    const horaFinal = modo === 'reponer_d2' ? horaIdReposicion : nuevoHoraId;
    const labelFinal = (horarios || []).find(h => String(h.id) === String(horaFinal))?.label;

    const bloqueadoAdmin = (bloqueosAdmin || []).some(b => {
      if (!afectaHorarioAdmin(b, horaFinal)) return false;
      if (afectaFechaAdmin(b, fechaEfectiva1, reserva.sedeId)) return true;
      if (fechaEfectiva2 && afectaFechaAdmin(b, fechaEfectiva2, reserva.sedeId)) return true;
      return false;
    });
    if (bloqueadoAdmin) {
      setAdvertencias([{ tipo: 'bloqueo_admin', mensaje: 'Este horario está bloqueado por la administración. Elige otro.' }]);
      return;
    }

    const motoFinal = reserva.traeMoto === 'Sí'
      ? null
      : (modo === 'reponer_d2'
        ? (motoReposicionId || reserva.motoAsignadaId)
        : reserva.motoAsignadaId);
    if (motoFinal && labelFinal) {
      const bloqueadoProv = (bloqueosProvF1 || []).some(b =>
        afectaProveedor(b, motoFinal, fechaEfectiva1, labelFinal, obtenerProveedorMoto(motoFinal)));
      const bloqueadoProv2 = fechaEfectiva2 && (bloqueosProvF2 || []).some(b =>
        afectaProveedor(b, motoFinal, fechaEfectiva2, labelFinal, obtenerProveedorMoto(motoFinal)));
      if (bloqueadoProv || bloqueadoProv2) {
        setAdvertencias([{ tipo: 'bloqueo_proveedor', mensaje: 'La moto está bloqueada por el proveedor en este horario. Elige otro.' }]);
        return;
      }
    }

    // D9: revalidación en el click. Si aparece un conflicto entre la validación
    // y la confirmación (race con otra reserva), se bloquea y se audita como
    // intento bloqueado. No existe override silencioso.
    const fechasFinal = modo === 'reponer_d2'
      ? [nuevaFecha2].filter(Boolean)
      : [nuevaFecha, nuevaFecha2Efectiva].filter(Boolean);
    const conflictoFinal = detectarConflictosReprogramacion({
      reserva,
      ocupacionConfirmada,
      fechas: fechasFinal,
      horaId: horaFinal,
      instructorId: reserva.instructorId,
      motoId: motoFinal,
      excluirReservaId: reserva.id
    });
    if (conflictoFinal.bloqueado) {
      setConflictos(conflictoFinal.conflictos);
      onConflicto?.({
        modo,
        motivo,
        categoriaMotivo,
        notasAdmin,
        conflictos: conflictoFinal.conflictos,
        antes: { fecha: reserva.fecha, fecha2: reserva.fecha2, horaId: reserva.horaId },
        despues: modo === 'reponer_d2'
          ? { fecha: reserva.fecha, fecha2: nuevaFecha2, horaId: reserva.horaId, horaIdReposicion }
          : { fecha: nuevaFecha, fecha2: nuevaFecha2Efectiva, horaId: nuevoHoraId }
      });
      return;
    }
    setConflictos([]);

    if (modo === 'reponer_d2') {
      onConfirmar({
        modo: 'reponer_d2',
        nuevaFecha2,
        horaIdReposicion,
        motoReposicionId: motoReposicionId || reserva.motoAsignadaId || null,
        motivo,
        categoriaMotivo,
        notasAdmin
      });
    } else {
      onConfirmar({
        modo: 'cambio_total',
        nuevaFecha,
        nuevaFecha2: nuevaFecha2Efectiva,
        nuevoHoraId,
        motivo,
        categoriaMotivo,
        notasAdmin
      });
    }
  };

  // FT-097: búsqueda de próxima disponibilidad. Solo sugiere; el admin aplica.
  const buscarProxima = async (modoBusqueda) => {
    const horaBusqueda = modo === 'reponer_d2' ? horaIdReposicion : nuevoHoraId;
    const horaLabelBusqueda = (horarios || [])
      .find(h => String(h.id) === String(horaBusqueda))?.label || '';
    const motoBusqueda = modo === 'reponer_d2'
      ? (motoReposicionId || reserva.motoAsignadaId || null)
      : motoEfectiva;
    if (!horaBusqueda || !horaLabelBusqueda) return;

    setBuscandoDisponibilidad(true);
    setSugerenciaDisponibilidad(null);
    try {
      const basePareja = nuevaFecha2Efectiva || nuevaFecha || hoy;
      const baseD2 = modo === 'reponer_d2'
        ? (nuevaFecha2 || sumarDias(reserva.fecha || hoy, 1))
        : (nuevaFecha2Efectiva || sumarDias(nuevaFecha || hoy, 1));
      // "Próxima" significa posterior a la fecha actual mostrada, no la misma.
      const desde = sumarDias(modoBusqueda === 'pareja' ? basePareja : baseD2, 1);
      const resultado = await buscarProximaDisponibilidadFresca({
        modo: modoBusqueda,
        desde,
        limiteDias: LIMITE_BUSQUEDA_DIAS,
        horaId: horaBusqueda,
        horaLabel: horaLabelBusqueda,
        reserva,
        motoId: motoBusqueda,
        motoProveedorId: obtenerProveedorMoto(motoBusqueda),
        bloqueosAdmin,
        hoy,
        excluirReservaId: reserva.id
      });
      setSugerenciaDisponibilidad(
        resultado ? { ...resultado, modo: modoBusqueda } : { modo: modoBusqueda, vacio: true }
      );
    } catch (error) {
      console.error('[CambiarHorarioModal] Error buscando disponibilidad:', error);
      setSugerenciaDisponibilidad({ modo: modoBusqueda, vacio: true });
    } finally {
      setBuscandoDisponibilidad(false);
    }
  };

  const aplicarSugerencia = () => {
    if (!sugerenciaDisponibilidad || sugerenciaDisponibilidad.vacio) return;
    if (sugerenciaDisponibilidad.modo === 'pareja') {
      setNuevaFecha(sugerenciaDisponibilidad.fecha);
      setNuevaFecha2Manual(sugerenciaDisponibilidad.fecha2);
    } else if (modo === 'reponer_d2') {
      setNuevaFecha2(sugerenciaDisponibilidad.fecha2);
    } else {
      setNuevaFecha2Manual(sugerenciaDisponibilidad.fecha2);
    }
    setSugerenciaDisponibilidad(null);
    setAdvertencias([]);
    setConflictos([]);
  };

  const d2Valida = !esCursoDosDias || (!!nuevaFecha2Efectiva && nuevaFecha2Efectiva > nuevaFecha);
  const puedeConfirmar = !reservaCancelada
    && conflictos.length === 0
    && causasDisponibilidad.length === 0
    && (modo === 'reponer_d2'
      ? (!!nuevaFecha2 && !!horaIdReposicion && !!motivo && !validando)
      : (!!nuevaFecha && !!nuevoHoraId && d2Valida && !!motivo && !validando));

  const motosDisponibles = (motos || []).filter(m => m.activo !== false);
  const motoOriginal = (motos || []).find(m => String(m.id) === String(reserva.motoAsignadaId));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <Calendar size={20} className="text-blue-600" />
            {modo === 'reponer_d2' ? 'Reponer D2' : 'Cambiar Horario de Reserva'}
          </h2>
          <button onClick={onCancelar} className="p-1.5 bg-gray-100 rounded-full">
            <X size={18} className="text-gray-600" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {reservaCancelada && (
            <div className="bg-gray-100 border-2 border-gray-300 rounded-xl p-3">
              <p className="text-xs font-black text-gray-800">
                🚫 Esta reserva está cancelada. No se puede reprogramar.
              </p>
            </div>
          )}

          {/* Selector de modo (solo si aplica) */}
          {puedeReponerD2 && (
            <div className="bg-blue-50 border border-blue-200 p-2 rounded-xl">
              <p className="text-[11px] text-blue-900 mb-2 font-bold">Modo de reprogramación</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setModo('reponer_d2'); setAdvertencias([]); setConflictos([]); }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    modo === 'reponer_d2'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200'
                  }`}
                >
                  Reponer D2 (post-inicio)
                </button>
                <button
                  type="button"
                  onClick={() => { setModo('cambio_total'); setAdvertencias([]); setConflictos([]); }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    modo === 'cambio_total'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200'
                  }`}
                >
                  Cambiar todo
                </button>
              </div>
            </div>
          )}

          {/* Horario actual */}
          <div className="bg-gray-50 p-3 rounded-xl">
            <h3 className="font-bold text-gray-700 text-xs mb-2">
              {modo === 'reponer_d2' ? 'Horario Original (D1 - inmutable)' : 'Horario Actual'}
            </h3>
            <p className="text-xs text-gray-600">
              📅 {reserva.fecha} {reserva.fecha2 && `- ${reserva.fecha2}`}
            </p>
            <p className="text-xs text-gray-600">🕐 {reserva.horaId}</p>
            {modo === 'reponer_d2' && (
              <p className="text-[10px] text-gray-500 mt-1 italic">
                La fecha del D1 y el bloque original quedan como registro histórico.
              </p>
            )}
          </div>

          {/* ── MODO REPONER D2 ──────────────────────────────── */}
          {modo === 'reponer_d2' && (
            <>
              {/* D1 en gris (referencia inmutable) */}
              <div className="bg-gray-100 p-3 rounded-xl border border-gray-200">
                <label className="block font-bold text-gray-500 text-xs mb-1">Fecha D1 (inmutable)</label>
                <input
                  type="date"
                  value={reserva.fecha || ''}
                  disabled
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>

              {/* Nueva fecha D2 */}
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">Nueva Fecha D2 *</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={nuevaFecha2}
                    onChange={(e) => {
                      setNuevaFecha2(e.target.value);
                      setHoraIdReposicion('');
                      setSugerenciaDisponibilidad(null);
                      setAdvertencias([]);
                      setConflictos([]);
                    }}
                    min={hoy}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => buscarProxima('d2')}
                    disabled={!horaIdReposicion || buscandoDisponibilidad}
                    className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    title="Busca la próxima fecha con cupo para este bloque"
                  >
                    {buscandoDisponibilidad ? 'Buscando...' : 'Próxima fecha'}
                  </button>
                </div>
                {sugerenciaDisponibilidad?.modo === 'd2' && (
                  <div className={`mt-2 text-[11px] rounded-lg border p-2 ${sugerenciaDisponibilidad.vacio ? 'bg-orange-50 border-orange-200 text-orange-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
                    {sugerenciaDisponibilidad.vacio
                      ? `Sin cupo en los próximos ${LIMITE_BUSQUEDA_DIAS} días.`
                      : (
                        <span>
                          Sugerencia: <b>{formatearFechaCorta(sugerenciaDisponibilidad.fecha2)}</b>.{' '}
                          <button type="button" onClick={aplicarSugerencia} className="font-bold underline">
                            Usar
                          </button>
                        </span>
                      )}
                  </div>
                )}
              </div>

              {/* Bloque de reposición */}
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">
                  Bloque de Reposición * <span className="text-gray-400 font-normal">(h3 = almuerzo por defecto)</span>
                </label>
                <select
                  value={horaIdReposicion}
                  onChange={(e) => {
                    setHoraIdReposicion(e.target.value);
                    validarSeleccion({ horaId: e.target.value });
                  }}
                  disabled={!nuevaFecha2}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                >
                  <option value="">Seleccionar bloque</option>
                  {horariosDisponibles.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.label || `${h.horaInicio} - ${h.horaFin}`}{h.isLunch ? ' (Almuerzo)' : ''}
                    </option>
                  ))}
                </select>
                {horariosDisponibles.length === 0 && nuevaFecha2 && (
                  <p className="text-xs font-bold text-orange-600 mt-1">
                    No hay bloques disponibles para esta fecha.
                  </p>
                )}
              </div>

              {/* Moto de reposición (opcional) */}
              {reserva.motoAsignadaId && (
                <div>
                  <label className="block font-bold text-gray-700 text-xs mb-1">
                    Moto de Reposición <span className="text-gray-400 font-normal">(opcional)</span>
                  </label>
                  <select
                    value={motoReposicionId}
                    onChange={(e) => {
                      setMotoReposicionId(e.target.value);
                      setAdvertencias([]);
                      setConflictos([]);
                      validarSeleccion({ motoId: e.target.value });
                    }}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Misma moto original ({motoOriginal ? etiquetaMoto(motoOriginal) : `#${String(reserva.motoAsignadaId).slice(-6)}`})</option>
                    {motosDisponibles
                      .filter(m => String(m.id) !== String(reserva.motoAsignadaId))
                      .map(m => (
                        <option key={m.id} value={m.id}>
                          {etiquetaMoto(m)}
                        </option>
                      ))}
                  </select>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Si la moto original está ocupada en el bloque de reposición, seleccioná otra.
                  </p>
                </div>
              )}
            </>
          )}

          {/* ── MODO CAMBIO TOTAL ────────────────────────────── */}
          {modo === 'cambio_total' && (
            <>
              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">Nueva Fecha *</label>
                <input
                  type="date"
                  value={nuevaFecha}
                  onChange={(e) => {
                    setNuevaFecha(e.target.value);
                    setSugerenciaDisponibilidad(null);
                    setAdvertencias([]);
                    setConflictos([]);
                  }}
                  min={hoy}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
                />
                {!esCursoDosDias && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    Curso de un día: solo se mueve D1.
                  </p>
                )}
              </div>

              {esCursoDosDias && (
                <div>
                  <label className="block font-bold text-gray-700 text-xs mb-1">
                    Fecha D2 *
                    {!nuevaFecha2Manual ? (
                      <span className="text-gray-400 font-normal"> (por defecto D1 + 1)</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setNuevaFecha2Manual(''); setSugerenciaDisponibilidad(null); }}
                        className="ml-2 text-[10px] font-bold text-blue-600 underline"
                      >
                        Volver a D1 + 1
                      </button>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={nuevaFecha2Efectiva || ''}
                      onChange={(e) => {
                        setNuevaFecha2Manual(e.target.value);
                        setSugerenciaDisponibilidad(null);
                        setAdvertencias([]);
                        setConflictos([]);
                      }}
                      min={nuevaFecha || hoy}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => buscarProxima('pareja')}
                      disabled={!nuevoHoraId || buscandoDisponibilidad}
                      className="shrink-0 px-3 py-2 rounded-lg text-xs font-bold border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      title="Busca la próxima pareja de días consecutivos con cupo en este bloque"
                    >
                      {buscandoDisponibilidad ? 'Buscando...' : 'Próxima pareja'}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Por defecto se buscan las dos fechas juntas y consecutivas. Puedes ajustar D2 si esa fecha no tiene cupo.
                  </p>
                  {sugerenciaDisponibilidad?.modo === 'pareja' && (
                    <div className={`mt-2 text-[11px] rounded-lg border p-2 ${sugerenciaDisponibilidad.vacio ? 'bg-orange-50 border-orange-200 text-orange-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
                      {sugerenciaDisponibilidad.vacio
                        ? `Sin cupo para dos días consecutivos en los próximos ${LIMITE_BUSQUEDA_DIAS} días.`
                        : (
                          <span>
                            Sugerencia: <b>{formatearFechaCorta(sugerenciaDisponibilidad.fecha)}</b> y <b>{formatearFechaCorta(sugerenciaDisponibilidad.fecha2)}</b>.{' '}
                            <button type="button" onClick={aplicarSugerencia} className="font-bold underline">
                              Usar
                            </button>
                          </span>
                        )}
                    </div>
                  )}
                </div>
              )}

              {modo === 'cambio_total' && esCursoDosDias && nuevaFecha && nuevaFecha2Efectiva && nuevaFecha2Efectiva <= nuevaFecha && (
                <div
                  data-testid="aviso-d2-invalida"
                  className="bg-yellow-50 border border-yellow-200 rounded-lg p-2 text-[11px] text-yellow-900"
                >
                  La Fecha D2 debe ser posterior a la Nueva Fecha (D1). Elige otra fecha para continuar.
                </div>
              )}

              {causasDisponibilidad.length > 0 && (
                <div
                  data-testid="causas-disponibilidad"
                  className="bg-red-50 border-2 border-red-300 rounded-xl p-3"
                >
                  <h4 className="font-bold text-red-900 text-xs mb-1 flex items-center gap-1">
                    <AlertTriangle size={14} />
                    Fechas no disponibles
                  </h4>
                  <ul className="space-y-1">
                    {causasDisponibilidad.map((causa, i) => (
                      <li key={`${causa.tipo}-${causa.fecha}-${i}`} className="text-[11px] text-red-800">
                        • <b>{formatearFechaCorta(causa.fecha)}</b> — {causa.detalle}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <label className="block font-bold text-gray-700 text-xs mb-1">Nuevo Horario *</label>
                <select
                  value={nuevoHoraId}
                  onChange={(e) => {
                    setNuevoHoraId(e.target.value);
                    validarSeleccion({ horaId: e.target.value });
                  }}
                  disabled={!nuevaFecha}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 disabled:opacity-50"
                >
                  <option value="">Seleccionar horario</option>
                  {horariosDisponibles.map(h => (
                    <option key={h.id} value={h.id}>
                      {h.label || `${h.horaInicio} - ${h.horaFin}`}
                    </option>
                  ))}
                </select>
                {horariosDisponibles.length === 0 && nuevaFecha && (
                  <p className="text-xs font-bold text-orange-600 mt-1">
                    No hay horarios disponibles para esta fecha.
                  </p>
                )}
              </div>
            </>
          )}

          {/* ── CAMPOS COMUNES ───────────────────────────────── */}
          <div>
            <label className="block font-bold text-gray-700 text-xs mb-1">
              Motivo * <span className="text-gray-400 font-normal">(visible en la reserva)</span>
            </label>
            <select
              value={categoriaMotivo}
              onChange={(e) => setCategoriaMotivo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 mb-2"
            >
              <option value="personal">Personal</option>
              <option value="salud">Salud</option>
              <option value="clima">Clima</option>
              <option value="admin">Decisión administrativa</option>
              <option value="otro">Otro</option>
            </select>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Descripción breve del motivo..."
              rows={2}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div>
            <label className="block font-bold text-gray-700 text-xs mb-1">
              Notas Adicionales <span className="text-gray-400 font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={notasAdmin}
              onChange={(e) => setNotasAdmin(e.target.value)}
              placeholder="Notas internas..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* ── Conflictos bloqueantes (D9) ───────────────────── */}
          {conflictos.length > 0 && (
            <div
              data-testid="conflictos-reprogramacion"
              className="bg-red-50 border-2 border-red-300 p-3 rounded-xl"
            >
              <h4 className="font-bold text-red-900 text-xs mb-1 flex items-center gap-1">
                <AlertTriangle size={14} />
                No se puede reprogramar: tutor o moto ocupados
              </h4>
              <p className="text-[11px] text-red-800">
                {mensajeConflictoReprogramacion(conflictos)}
              </p>
            </div>
          )}

          {/* ── Advertencias ─────────────────────────────────── */}
          {advertencias.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-xl">
              <h4 className="font-bold text-yellow-900 text-xs mb-1 flex items-center gap-1">
                <AlertTriangle size={14} />
                Advertencias
              </h4>
              <ul className="space-y-1">
                {advertencias.map((adv, i) => (
                  <li key={i} className="text-[11px] text-yellow-800">
                    • {adv.mensaje}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="p-4 border-t flex gap-2 justify-end">
          <button
            onClick={onCancelar}
            className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-50"
          >
            Cancelar
          </button>

          <button
            onClick={handleConfirmar}
            disabled={!puedeConfirmar}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {validando
              ? 'Validando...'
              : (modo === 'reponer_d2' ? 'Confirmar Reposición' : 'Confirmar Cambio')}
          </button>
        </div>
      </div>
    </div>
  );
}
