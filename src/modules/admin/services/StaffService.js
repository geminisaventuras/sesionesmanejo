import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, firebaseConfig } from '../../shared/firebase/firebase';
import { collection, doc, setDoc, getDocs, writeBatch, Timestamp } from 'firebase/firestore';
import { separarConfiguracion } from '../../shared/utils/configuracionHelpers.js';

const APP_ID = 'motoescuela-pro-v1';

const buildPath = (colName) => {
  if (colName === 'ocupacionConfirmada') return colName;
  if (colName === 'locks') return colName;
  if (colName === 'ocupacionTemporal') return colName;
  return `artifacts/${APP_ID}/public/data/${colName}`;
};

export const StaffService = {
  async crearStaff(email, password, role, data) {
    if (!email || !password || !role) {
      return { success: false, error: { code: 'missing-fields', message: 'Faltan datos del staff' } };
    }
    const coleccionPorRol = {
      instructor: 'instructores',
      proveedor: 'proveedores',
      movilidad: 'prestadoresMovilidad'
    };
    const collectionName = coleccionPorRol[role];
    if (!collectionName) {
      return { success: false, error: { code: 'rol-invalido', message: 'Rol de staff no válido.' } };
    }

    // Crear instancia secundaria de Firebase para no perder la sesión del admin
    const secondaryAppName = `staff_creator_${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const userCred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const uid = userCred.user.uid;

      // Cerrar sesión en la app secundaria
      await signOut(secondaryAuth);

      // Guardar documento con la sesión del admin intacta.
      // Nunca persistir la contraseña en Firestore: vive solo en Firebase Auth.
      const dataSinPassword = { ...(data || {}) };
      delete dataSinPassword.password;
      const ref = doc(db, buildPath(collectionName), uid);
      await setDoc(ref, { ...dataSinPassword, email, uid, createdAt: Timestamp.now() });

      return { success: true, data: { uid } };
    } catch (error) {
      return { success: false, error: { code: error.code || 'unknown', message: error.message } };
    } finally {
      // Destruir la app secundaria
      await deleteApp(secondaryApp);
    }
  },

  async seedDatabase() {
    try {
      const basePath = `artifacts/${APP_ID}/public/data`;

      const configSnap = await getDocs(collection(db, basePath, 'configuraciones'));
      if (!configSnap.empty) {
        return { success: false, error: { code: 'already-seeded', message: 'La base de datos ya tiene datos.' } };
      }

      const configSeed = {
        monedaPagoStaff: 'USD',
        tasaUSD: 600,
        tasaEUR: 700,
        precioBase: 35,
        recargoGuarenas: 5,
        recargoSinBici: 10,
        descuentoMotoPropia: 5,
        descuentoPromo: 0,
        pagoInstructor: 15,
        pagoProveedor: 10,
        modoTasas: 'auto_bcv',
        fuenteTasas: 'bcv_oficial',
        autoTasas: false,
        pagoMovilEscuela: {
          banco: 'Banesco',
          telefono: '04127185256',
          cedula: '19497344',
          codigo: '0134'
        },
        monedaCobroClientes: 'EUR'
      };
      // ADR-009 fase 2: separar lo operativo de lo fiscal/interno desde el seed.
      const { operativa, privada } = separarConfiguracion(configSeed);
      await setDoc(doc(db, basePath, 'configuraciones', 'main'), operativa);
      if (Object.keys(privada).length > 0) {
        await setDoc(doc(db, basePath, 'configuraciones', 'privada'), privada);
      }

      await setDoc(doc(db, basePath, 'sedes', 'sede1'), { id: 'sede1', nombre: 'Guarenas', direccion: 'Av. Principal', activo: true });
      await setDoc(doc(db, basePath, 'sedes', 'sede2'), { id: 'sede2', nombre: 'Caracas', direccion: 'Centro', activo: true });

      const horarios = [
        { id: 'h1', label: '08:00 AM - 10:00 AM', activo: true, isLunch: false },
        { id: 'h2', label: '10:00 AM - 12:00 PM', activo: true, isLunch: false },
        { id: 'h3', label: '12:00 PM - 02:00 PM', activo: true, isLunch: true },
        { id: 'h4', label: '02:00 PM - 04:00 PM', activo: true, isLunch: false },
        { id: 'h5', label: '04:00 PM - 06:00 PM', activo: true, isLunch: false }
      ];
      for (const h of horarios) {
        await setDoc(doc(db, basePath, 'horarios', h.id), h);
      }

      await setDoc(doc(db, basePath, 'cursos', 'c1'), { id: 'c1', nombre: 'Básico', modulos: ['Teoría', 'Práctica'], activo: true });
      await setDoc(doc(db, basePath, 'cursos', 'c2'), { id: 'c2', nombre: 'Intermedio', modulos: ['Teoría', 'Práctica', 'Carretera'], activo: true });

      await setDoc(doc(db, basePath, 'instructores', '095xu7THRRXnvRNfCVkm4xFy1vm1'), {
        id: '095xu7THRRXnvRNfCVkm4xFy1vm1', nombre: 'Armando', email: 'instructor@example.com', sedes: ['sede2', 'sede1'], activo: true, esPrincipal: true
      });
      await setDoc(doc(db, basePath, 'instructores', 'oImFwkGGjDRxxG2unUB7T762IuA2'), {
        id: 'oImFwkGGjDRxxG2unUB7T762IuA2', nombre: 'Leonardo', email: 'leonardo@example.com', sedes: ['sede2'], activo: true, esPrincipal: false
      });

      await setDoc(doc(db, basePath, 'motos', '1782055081899'), { id: '1782055081899', tipo: 'Automática', sedes: ['sede1', 'sede2'], activo: true });
      await setDoc(doc(db, basePath, 'motos', '1782055104779'), { id: '1782055104779', tipo: 'Sincrónica', sedes: ['sede2'], activo: true });

      // T-049: el admin se identifica por custom claim; el doc no guarda email.
      await setDoc(doc(db, basePath, 'admins', 'admin1'), { role: 'admin' });

      return { success: true };
    } catch (e) {
      return { success: false, error: { code: 'seed-error', message: e.message } };
    }
  },

  async cleanExpiredLocks() {
    const { LockService } = await import('../../inscripcion/services/LockService');
    // D7: la limpieza es global por expiresAt; filtrar por usuario/fecha dejaba
    // la operación inerte. LockService aplica el tope MAX_LIMPIEZA.
    return await LockService.limpiarLocksExpirados();
  }
};