// @build: 2026-12-04 | id: T-205-F18-UI | desc: Verificación de acceso fiscal/admin basada en claims (solo lectura)
import { useContext, useEffect, useState } from 'react';
import { AppContext } from '../../../context/AppContextValue';

/**
 * Lee los custom claims `admin` y `fiscal` del token actual.
 * No modifica Auth ni asigna roles: solo decide si la UI fiscal se muestra.
 */
export function useFiscalAccess() {
  const { authReady, fbUser } = useContext(AppContext);
  const [estado, setEstado] = useState({
    cargando: true,
    permitido: false,
    rol: null,
    sinSesion: false,
    error: null,
  });

  useEffect(() => {
    let activo = true;
    if (!authReady) return undefined;

    if (!fbUser) {
      setEstado({ cargando: false, permitido: false, rol: null, sinSesion: true, error: null });
      return undefined;
    }

    setEstado((prev) => ({ ...prev, cargando: true, error: null }));

    (async () => {
      try {
        let token = await fbUser.getIdTokenResult().catch(() => null);
        if (token?.claims?.admin !== true && token?.claims?.fiscal !== true) {
          token = await fbUser.getIdTokenResult(true).catch(() => token);
        }
        const admin = token?.claims?.admin === true;
        const fiscal = token?.claims?.fiscal === true;
        if (!activo) return;
        setEstado({
          cargando: false,
          permitido: admin || fiscal,
          rol: admin ? 'admin' : fiscal ? 'fiscal' : null,
          sinSesion: false,
          error: null,
        });
      } catch {
        if (!activo) return;
        setEstado({
          cargando: false,
          permitido: false,
          rol: null,
          sinSesion: false,
          error: 'No se pudo verificar tu acceso fiscal.',
        });
      }
    })();

    return () => {
      activo = false;
    };
  }, [authReady, fbUser]);

  return estado;
}
