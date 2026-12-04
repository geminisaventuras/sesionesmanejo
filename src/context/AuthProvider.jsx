// @build: 2026-11-22 | id: T-049-ADMIN-CLAIM | desc: Admin reconocido por custom claim (UID), sin email hardcodeado
import { useState, useEffect, useCallback } from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { AuthService } from '../services/AuthService';
import {
  construirPerfilStaff,
  guardarPanelActivo,
  normalizarPanel,
} from '../modules/shared/utils/rolesUsuario';

const APP_ID = 'motoescuela-pro-v1';
const BASE_PATH = ['artifacts', APP_ID, 'public', 'data'];

const TOAST_STAFF_INACTIVO =
  'Tu cuenta de instructor/proveedor/prestador de movilidad está inactiva';

// FT-073: el perfil de staff se construye con los tres documentos por UID.
// Una lectura sin permiso o un documento ausente equivale a "no existe".
async function leerDocStaff(basePath, coleccion, uid) {
  try {
    const snap = await getDoc(doc(db, basePath, coleccion, uid));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

export function useAuthProvider(showToast) {
  const [fbUser, setFbUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [autoLoginData, setAutoLoginData] = useState(null);

  const restoreUserRole = useCallback(async (currentUser) => {
    if (!currentUser) return;
    const basePath = `artifacts/${APP_ID}/public/data`;

    try {
      // T-049: el rol admin vive en el custom claim `admin` del token.
      // No se consulta ni compara email. Si el token en caché aún no trae el
      // claim (p. ej. se acaba de asignar), se fuerza un refresh una vez.
      let tokenResult = await currentUser.getIdTokenResult().catch(() => null);
      if (tokenResult?.claims?.admin !== true) {
        tokenResult = await currentUser.getIdTokenResult(true).catch(() => tokenResult);
      }
      if (tokenResult?.claims?.admin === true) {
        setUser({ role: 'admin', data: { nombre: 'Administrador' }, uid: currentUser.uid });
        return;
      }

      // T-206 / F-18: el rol fiscal es un acceso dedicado a la Oficina Virtual
      // YVAN. Precedencia: admin > fiscal > staff > estudiante. No asigna el
      // claim; solo lo interpreta. Sin claim, el flujo sigue igual.
      if (tokenResult?.claims?.fiscal === true) {
        setUser({ role: 'fiscal', data: { nombre: 'Asesor fiscal' }, uid: currentUser.uid });
        return;
      }

      // FT-073: identidad multirol solo para staff. Los tres documentos se leen
      // por UID en paralelo (sin list/query ni PII) y el helper resuelve
      // roles[], perfiles y panelActivo sin tocar admin ni estudiante.
      const [instructor, proveedor, movilidad] = await Promise.all([
        leerDocStaff(basePath, 'instructores', currentUser.uid),
        leerDocStaff(basePath, 'proveedores', currentUser.uid),
        leerDocStaff(basePath, 'prestadoresMovilidad', currentUser.uid),
      ]);

      if (instructor || proveedor || movilidad) {
        const result = construirPerfilStaff({
          uid: currentUser.uid,
          instructor,
          proveedor,
          movilidad,
        });
        if (result.denied) {
          showToast(TOAST_STAFF_INACTIVO, 'error');
          setUser(null);
          return;
        }
        // Con documentos de staff nunca se cae al flujo estudiante.
        setUser(result.user || null);
        return;
      }

      // SSOT: leer perfil completo de usuarios/{uid}
      let perfilData = {};
      try {
        const perfilSnap = await getDoc(doc(db, basePath, 'usuarios', currentUser.uid));
        if (perfilSnap.exists()) {
          perfilData = perfilSnap.data();
        }
      } catch (perfilErr) {
        console.warn('[AuthProvider] No se pudo leer usuarios/{uid}:', perfilErr.code);
      }
      setUser({ role: 'estudiante', data: perfilData, uid: currentUser.uid });

    } catch (e) {
      // Error restaurando rol
    }
  }, [showToast]);

  useEffect(() => {
    const unsubscribe = AuthService.onAuthChange((currentUser) => {
      setFbUser(currentUser);
      if (currentUser) {
        restoreUserRole(currentUser).finally(() => setAuthReady(true));
      } else {
        setUser(null);
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, [restoreUserRole]);

  // FIX-REALTIME-SSOT: escuchar cambios del perfil en tiempo real.
  // Cuando el admin aprueba un pack o cambia métricas, el estudiante se actualiza sin F5.
  useEffect(() => {
    if (!fbUser?.uid || user?.role !== 'estudiante') return;
    const unsub = onSnapshot(
      doc(db, ...BASE_PATH, 'usuarios', fbUser.uid),
      (snap) => {
        if (snap.exists()) {
          setUser(prev => prev ? { ...prev, data: snap.data() } : prev);
        }
      },
      (err) => console.warn('[AuthProvider] onSnapshot usuarios:', err.code)
    );
    return () => unsub();
  }, [fbUser?.uid, user?.role]);

  const loginWithGoogle = useCallback(async () => {
    const res = await AuthService.loginConGoogle();
    if (!res.success) showToast(res.error.message, 'error');
    return res;
  }, [showToast]);

  const loginWithEmail = useCallback(async (email, password) => {
    const res = await AuthService.loginConEmail(email, password);
    if (!res.success) showToast(res.error.message, 'error');
    return res;
  }, [showToast]);

  const loginEstudiante = useCallback(async (correo, pin) => {
    const res = await AuthService.loginEstudiante(correo, pin);
    if (!res.success) showToast(res.error.message, 'error');
    return res;
  }, [showToast]);

  const crearEstudiante = useCallback(async (cedula, correo) => {
    const res = await AuthService.crearEstudiante(cedula, correo);
    if (!res.success) showToast(res.error.message, 'error');
    return res;
  }, [showToast]);

  const logoutUser = useCallback(async () => {
    // El dispositivo deja de recibir push de esta cuenta al cerrar sesión.
    try {
      const { desactivarDispositivoActual } = await import('../modules/shared/services/NotificacionesPush');
      await desactivarDispositivoActual(fbUser?.uid);
    } catch {
      // Nunca bloquear el logout por push.
    }
    const res = await AuthService.logout();
    if (res.success) { setUser(null); }
    else showToast(res.error.message, 'error');
  }, [showToast, fbUser?.uid]);

  // FT-073: cambia el panel visible del staff sin cambiar `role` ni `roles`.
  // Admin y estudiante no tienen roles[], así que la llamada no hace nada.
  const cambiarPanel = useCallback((panel) => {
    setUser((prev) => {
      if (!prev || !Array.isArray(prev.roles)) return prev;
      const destino = normalizarPanel(prev, panel);
      if (!destino || destino === prev.panelActivo) return prev;
      guardarPanelActivo(prev.uid, destino);
      return {
        ...prev,
        panelActivo: destino,
        data: prev.perfiles?.[destino] || prev.perfiles?.[prev.role] || prev.data,
      };
    });
  }, []);

  return {
    fbUser, authReady, user, setUser, autoLoginData, setAutoLoginData,
    loginWithGoogle, loginWithEmail, loginEstudiante, crearEstudiante, logoutUser,
    cambiarPanel
  };
}