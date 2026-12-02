import React, { useState, useCallback, useMemo } from 'react';
import { AppContext } from './AppContextValue';
import { useAuthProvider } from './AuthProvider';
import { useConfigProvider } from './ConfigProvider';
import { useFirestoreProvider } from './FirestoreProvider';
import { useNotificationsProvider } from './NotificationsProvider';
import { useAlertasProvider } from './AlertasProvider';

export const AppProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const auth = useAuthProvider(showToast);
  // T-049: `role === 'admin'` viene del custom claim validado en AuthProvider.
  const isAdmin = auth.user?.role === 'admin';
  const cfg = useConfigProvider(auth.authReady, auth.fbUser, isAdmin);
  const firestore = useFirestoreProvider(auth.fbUser, auth.authReady, isAdmin, showToast, auth.user);

  useNotificationsProvider(
    firestore.reservas,
    isAdmin,
    auth.fbUser,
    firestore.prevReservasRef
  );

  const alertas = useAlertasProvider({
    notifications: firestore.notifications,
    user: auth.user,
    fbUser: auth.fbUser,
    showToast,
  });

   const calcularBaseUSD = useCallback((sedeId, sabeBici, traeMoto, curso) => {
    const precioBaseCurso = Number(curso?.precioBase) || 0;
    let total = precioBaseCurso > 0 ? precioBaseCurso : (Number(cfg.config.precioBase) || 0);
    const s = firestore.sedes.find(x => String(x.id) === String(sedeId));
    if (s) total += Number(s.recargo) || 0;
    if (sabeBici === 'No') total += Number(cfg.config.recargoSinBici) || 0;
        if (traeMoto === 'Sí') total -= Number(cfg.config.descuentoMotoPropia) || 0;
    // A2.2-bis: suma el alquiler de moto si la escuela la provee y el alumno no la trae
    if (traeMoto !== 'Sí' && curso?.motoIncluida !== false) {
      total += Number(curso?.precioAlquilerMoto) || 0;
    }
    total -= Number(cfg.config.descuentoPromo) || 0;
    return total > 0 ? total : 0;
  }, [cfg.config, firestore.sedes]); 

  const contextValue = useMemo(() => ({
    config: cfg.config,
    saveConfig: cfg.saveConfig,
    actualizarTasasDesdeFuente: cfg.actualizarTasasDesdeFuente,
    sedes: firestore.sedes,
    saveSede: firestore.saveSede,
    estados: firestore.estados,
    municipios: firestore.municipios,
    ciudades: firestore.ciudades,
    saveGeografia: firestore.saveGeografia,
    horarios: firestore.horarios,
    saveHorario: firestore.saveHorario,
    cursos: firestore.cursos,
    saveCurso: firestore.saveCurso,
    cursosTeoricos: firestore.cursosTeoricos,
    saveCursoTeorico: firestore.saveCursoTeorico,
    recursos: firestore.recursos,
    saveRecurso: firestore.saveRecurso,
    instructores: firestore.instructores,
    saveInstructor: firestore.saveInstructor,
    handleSaveInstructorSeguro: firestore.handleSaveInstructorSeguro,
    proveedores: firestore.proveedores,
    proveedoresPublicos: firestore.proveedoresPublicos,
    saveProveedorSeguro: firestore.saveProveedorSeguro,    
    motos: firestore.motos,
    saveMoto: firestore.saveMoto,
    metodosPago: firestore.metodosPago,
    packs: firestore.packs,
    savePack: firestore.savePack,    saveMetodoPago: firestore.saveMetodoPago,
    reservas: firestore.reservas,
    saveReserva: firestore.saveReserva,
   
    movimientos: firestore.movimientos,
    saveMovimiento: firestore.saveMovimiento,
    admins: firestore.admins,
    saveAdmin: firestore.saveAdmin,
    notifications: firestore.notifications,
    markNotificationRead: firestore.markNotificationRead,
    markAllNotificationsRead: firestore.markAllNotificationsRead,
    refreshNotificaciones: firestore.refreshNotificaciones,
    prefsAlertas: alertas.prefs,
    guardarPreferenciasAlertas: alertas.guardarPreferencias,
    activarPush: alertas.activarPush,
    desactivarPush: alertas.desactivarPush,
    probarSonido: alertas.probarSonido,
    probarPush: alertas.probarPush,
    pushEstado: alertas.pushEstado,
    pushDiag: alertas.pushDiag,
    refrescarPush: alertas.refrescarDiagnostico,
    noLeidas: alertas.noLeidas,
    user: auth.user,
    setUser: auth.setUser,
    panelActivo: auth.user?.panelActivo,
    cambiarPanel: auth.cambiarPanel,
    toast,
    showToast,
    autoLoginData: auth.autoLoginData,
    setAutoLoginData: auth.setAutoLoginData,
    fbUser: auth.fbUser,
    authReady: auth.authReady,
    loginWithGoogle: auth.loginWithGoogle,
    loginWithEmail: auth.loginWithEmail,
    loginEstudiante: auth.loginEstudiante,
    crearEstudiante: auth.crearEstudiante,
    logoutUser: auth.logoutUser,
    activeLocks: firestore.activeLocks,
    suscribirLocks: firestore.suscribirLocks,
    getTodayStr: firestore.getTodayStr,
    isReservaActiva: firestore.isReservaActiva,
    isReservationConflict: firestore.isReservationConflict,
    findAvailableResources: firestore.findAvailableResources,
    calcularBaseUSD,
    createStaffUser: firestore.createStaffUser,
    seedDatabase: firestore.seedDatabase,
        cleanExpiredLocks: firestore.cleanExpiredLocks,
    refreshCatalogos: firestore.refreshCatalogos
  }), [cfg, firestore, auth, alertas, toast, showToast, calcularBaseUSD]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};