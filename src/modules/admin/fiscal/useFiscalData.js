// @build: 2026-12-04 | id: T-205-F18-UI | desc: Carga y recarga de la capa fiscal para las vistas YVAN
import { useCallback, useEffect, useState } from 'react';
import { leerTodoFiscal, mensajeErrorFiscal } from './FiscalService';

const VACIO = {
  perfil: null,
  tasas: [],
  obligaciones: [],
  auditoria: [],
};

export function useFiscalData(enabled) {
  const [datos, setDatos] = useState(VACIO);
  const [cargando, setCargando] = useState(Boolean(enabled));
  const [error, setError] = useState(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const resultado = await leerTodoFiscal();
      setDatos(resultado);
    } catch (err) {
      setError(mensajeErrorFiscal(err));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setCargando(false);
      return;
    }
    recargar();
  }, [enabled, recargar]);

  return { ...datos, cargando, error, recargar };
}
