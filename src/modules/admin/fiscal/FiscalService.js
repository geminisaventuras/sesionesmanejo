// @build: 2026-12-04 | id: T-205-F18-UI | desc: Acceso a Firestore de la capa fiscal privada (solo DEV, sin configuraciones/main)
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../shared/firebase/firebase';
import { normalizarPerfilFiscal, parseFechaDia } from './fiscalHelpers';

const APP_ID = 'motoescuela-pro-v1';
const RUTA = ['artifacts', APP_ID, 'public', 'data'];
const COL_TASAS = 'fiscalTasas';
const COL_OBLIGACIONES = 'fiscalObligaciones';
const COL_AUDITORIA = 'fiscalAuditoria';

// T-205 / F-18.1: las colecciones fiscales son top-level (`fiscalTasas`,
// `fiscalObligaciones`, `fiscalAuditoria`) según ADR-033 y `firestore.rules`.
// `configuraciones/privada` sí vive bajo `artifacts/<appId>/public/data`,
// igual que el resto de la configuración de la app.
const refColeccion = (nombre) => collection(db, nombre);

const aTimestamp = (fecha) => {
  const dia = parseFechaDia(fecha);
  return dia ? Timestamp.fromDate(dia) : null;
};

const texto = (valor) => String(valor ?? '').trim();

export function mensajeErrorFiscal(error) {
  const codigo = error?.code || '';
  if (codigo === 'permission-denied') {
    return 'No tienes permiso para ver o guardar datos fiscales. Pide el acceso fiscal o admin.';
  }
  if (codigo === 'unavailable') return 'Sin conexión con la base fiscal. Revisa tu red e inténtalo otra vez.';
  if (codigo === 'failed-precondition') return 'La consulta fiscal no está disponible todavía. Inténtalo más tarde.';
  return 'No se pudo completar la operación fiscal.';
}

async function crearRegistroAuditoria({ uid, rol, entidad, entidadId, campo, valorAnterior = null, valorNuevo = null, origen = 'fiscal-ui' }) {
  if (!uid || !entidad || !entidadId || !campo) return;
  await addDoc(refColeccion(COL_AUDITORIA), {
    actorUid: uid,
    actorRol: rol === 'fiscal' ? 'fiscal' : 'admin',
    entidad,
    entidadId: String(entidadId).slice(0, 120),
    campo: String(campo).slice(0, 80),
    valorAnterior: valorAnterior === undefined ? null : valorAnterior,
    valorNuevo: valorNuevo === undefined ? null : valorNuevo,
    origen,
    inmutable: true,
    createdAt: serverTimestamp(),
  });
}

export async function leerPerfilFiscal() {
  const snap = await getDoc(doc(db, ...RUTA, 'configuraciones', 'privada'));
  if (!snap.exists()) return null;
  const datos = snap.data() || {};
  return datos.fiscal ? normalizarPerfilFiscal(datos.fiscal) : null;
}

export async function leerTasasFiscales() {
  const snap = await getDocs(refColeccion(COL_TASAS));
  return snap.docs.map((registro) => ({ id: registro.id, ...registro.data() }));
}

export async function leerObligacionesFiscales() {
  const snap = await getDocs(refColeccion(COL_OBLIGACIONES));
  return snap.docs.map((registro) => ({ id: registro.id, ...registro.data() }));
}

export async function leerAuditoriaFiscal() {
  const snap = await getDocs(refColeccion(COL_AUDITORIA));
  return snap.docs.map((registro) => ({ id: registro.id, ...registro.data() }));
}

export async function leerTodoFiscal() {
  const [perfil, tasas, obligaciones, auditoria] = await Promise.all([
    leerPerfilFiscal(),
    leerTasasFiscales(),
    leerObligacionesFiscales(),
    leerAuditoriaFiscal(),
  ]);
  return { perfil, tasas, obligaciones, auditoria };
}

/**
 * Guarda SOLO la llave `fiscal` dentro de `configuraciones/privada`.
 * `configuraciones/main` nunca se toca (ERR-017).
 */
export async function guardarPerfilFiscal(perfil, { uid, rol } = {}) {
  if (!uid) throw new Error('Sesión no disponible.');
  const fiscal = normalizarPerfilFiscal(perfil);
  const refPrivada = doc(db, ...RUTA, 'configuraciones', 'privada');
  await setDoc(
    refPrivada,
    { fiscal, actualizadoEn: serverTimestamp() },
    { merge: true }
  );
  await crearRegistroAuditoria({
    uid,
    rol,
    entidad: 'configuraciones/privada',
    entidadId: 'fiscal',
    campo: 'perfil_fiscal',
    valorNuevo: 'actualizado',
  });
  return fiscal;
}

export async function crearTasaFiscal(tasa, { uid, rol } = {}) {
  if (!uid) throw new Error('Sesión no disponible.');
  const fechaVigencia = aTimestamp(tasa?.fechaVigencia);
  if (!fechaVigencia) throw new Error('La fecha de vigencia es obligatoria.');
  const valor = Number(tasa?.valor);
  if (!Number.isFinite(valor) || valor < 0) throw new Error('El valor de la tasa no es válido.');

  const datos = {
    tipo: texto(tasa?.tipo).slice(0, 60),
    valor,
    fuente: texto(tasa?.fuente).slice(0, 300),
    fechaVigencia,
    vigente: tasa?.vigente !== false,
    creadoPor: uid,
    createdAt: serverTimestamp(),
  };
  const moneda = texto(tasa?.moneda);
  if (moneda) datos.moneda = moneda.slice(0, 10);
  const notas = texto(tasa?.notas);
  if (notas) datos.notas = notas.slice(0, 500);

  const ref = await addDoc(refColeccion(COL_TASAS), datos);
  await crearRegistroAuditoria({
    uid,
    rol,
    entidad: COL_TASAS,
    entidadId: ref.id,
    campo: 'nueva_version',
    valorNuevo: `${datos.tipo} ${datos.valor}${datos.moneda ? ` ${datos.moneda}` : ''}`,
  });
  return ref.id;
}

/** Cierra la vigencia de una tasa existente. El valor nunca se reescribe. */
export async function cerrarVigenciaTasa(tasaId, { fechaFin, notas, uid, rol } = {}) {
  if (!uid) throw new Error('Sesión no disponible.');
  if (!tasaId) throw new Error('Tasa no válida.');
  const fin = aTimestamp(fechaFin) || Timestamp.now();
  const cambios = {
    vigente: false,
    fechaFin: fin,
    actualizadoEn: serverTimestamp(),
    actualizadoPor: uid,
  };
  const nota = texto(notas);
  if (nota) cambios.notas = nota.slice(0, 500);

  await updateDoc(doc(db, COL_TASAS, tasaId), cambios);
  await crearRegistroAuditoria({
    uid,
    rol,
    entidad: COL_TASAS,
    entidadId: tasaId,
    campo: 'vigente',
    valorAnterior: true,
    valorNuevo: false,
  });
}

export async function crearObligacionFiscal(obligacion, { uid, rol } = {}) {
  if (!uid) throw new Error('Sesión no disponible.');
  const vencimiento = aTimestamp(obligacion?.vencimiento);
  if (!vencimiento) throw new Error('La fecha de vencimiento es obligatoria.');

  const datos = {
    tipo: texto(obligacion?.tipo).slice(0, 80),
    periodo: texto(obligacion?.periodo).slice(0, 40),
    vencimiento,
    estado: 'pendiente',
    creadoPor: uid,
    createdAt: serverTimestamp(),
  };
  const comprobante = texto(obligacion?.comprobante);
  if (comprobante) datos.comprobante = comprobante.slice(0, 300);
  const notas = texto(obligacion?.notas);
  if (notas) datos.notas = notas.slice(0, 500);
  const referenciaLedger = texto(obligacion?.referenciaLedger);
  if (referenciaLedger) datos.referenciaLedger = referenciaLedger.slice(0, 120);

  const ref = await addDoc(refColeccion(COL_OBLIGACIONES), datos);
  await crearRegistroAuditoria({
    uid,
    rol,
    entidad: COL_OBLIGACIONES,
    entidadId: ref.id,
    campo: 'alta_obligacion',
    valorNuevo: `${datos.tipo} ${datos.periodo}`,
  });
  return ref.id;
}

/** Cambia el estado de una obligación (pendiente → presentada/vencida; vencida → presentada). */
export async function actualizarEstadoObligacion(obligacion, nuevoEstado, { comprobante, notas, uid, rol } = {}) {
  if (!uid) throw new Error('Sesión no disponible.');
  if (!obligacion?.id) throw new Error('Obligación no válida.');
  const permitidos = ['pendiente', 'presentada', 'vencida'];
  if (!permitidos.includes(nuevoEstado)) throw new Error('Estado no permitido.');

  const cambios = {
    estado: nuevoEstado,
    actualizadoEn: serverTimestamp(),
    actualizadoPor: uid,
  };
  if (comprobante !== undefined) cambios.comprobante = texto(comprobante).slice(0, 300);
  if (notas !== undefined) cambios.notas = texto(notas).slice(0, 500);

  await updateDoc(doc(db, COL_OBLIGACIONES, obligacion.id), cambios);
  await crearRegistroAuditoria({
    uid,
    rol,
    entidad: COL_OBLIGACIONES,
    entidadId: obligacion.id,
    campo: 'estado',
    valorAnterior: obligacion.estado || 'pendiente',
    valorNuevo: nuevoEstado,
  });
}
