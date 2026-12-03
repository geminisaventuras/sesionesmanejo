// @build: 2026-12-03 | id: FINANCE-CORTE-HOOK | desc: Estado del corte operativo compartido por las vistas de Finanzas
import { useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';

const CORTE_INACTIVO = Object.freeze({
  activo: false,
  fecha: null,
  saldoInicial: 0,
  moneda: 'USD'
});

export const formatearFechaCorte = (fecha) => {
  if (!fecha) return '—';
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(fecha));
  if (!coincidencia) return String(fecha);
  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
};

/**
 * Lee el contexto del layout de Finanzas. Si la vista se monta fuera del
 * layout (sin Outlet context), devuelve un fallback seguro sin corte activo
 * y en modo histórico para no ocultar datos.
 */
export const useFinanceCorte = () => {
  const contexto = useOutletContext();
  const financeCorte = contexto?.financeCorte;

  const setVerHistorico = useCallback((valor) => {
    if (typeof financeCorte?.setVerHistorico === 'function') {
      financeCorte.setVerHistorico(valor);
    }
  }, [financeCorte]);

  return useMemo(() => {
    if (!financeCorte) {
      return {
        corte: CORTE_INACTIVO,
        verHistorico: true,
        setVerHistorico,
        desdeCorte: null,
        hasta: null
      };
    }

    const verHistorico = Boolean(financeCorte.verHistorico);
    const corte = financeCorte.corte || CORTE_INACTIVO;

    return {
      corte,
      verHistorico,
      setVerHistorico,
      desdeCorte: verHistorico
        ? null
        : financeCorte.desdeCorte ?? corte.fecha ?? null,
      hasta: financeCorte.hasta ?? null
    };
  }, [financeCorte, setVerHistorico]);
};

export default useFinanceCorte;
