// FT-073 / FT-060 — identidad multirol de staff (tutor, proveedor, movilidad).
// Solo lectura: este módulo no otorga permisos ni escribe roles. La fuente de
// verdad son el claim admin y los documentos por UID que lee AuthProvider.
// Admin y estudiante quedan fuera: conservan su flujo actual.

export const STAFF_ROLES = Object.freeze(['instructor', 'proveedor', 'movilidad']);

// Orden de precedencia y de presentación del hub/menú.
export const STAFF_PANEL_ORDER = Object.freeze(['instructor', 'proveedor', 'movilidad']);

export const PANEL_META = Object.freeze({
  instructor: {
    label: 'Tutor',
    short: 'Tutor',
    ruta: '/instructor',
    descripcion: 'Tus sesiones, agenda y disponibilidad',
  },
  proveedor: {
    label: 'Proveedor',
    short: 'Proveedor',
    ruta: '/proveedor',
    descripcion: 'Tu flota, agenda y pagos',
  },
  movilidad: {
    label: 'Movilidad',
    short: 'Movilidad',
    ruta: '/movilidad',
    descripcion: 'Tus traslados asignados',
  },
});

export const PANEL_STORAGE_PREFIX = 'motoapp:panelActivo:';

export function esStaff(user) {
  if (!user) return false;
  if (Array.isArray(user.roles)) return user.roles.some((rol) => STAFF_ROLES.includes(rol));
  return STAFF_ROLES.includes(user.role);
}

// Compatibilidad: admin y estudiante no tienen roles[] y se resuelven por role.
export function tieneRol(user, rol) {
  if (!user) return false;
  if (Array.isArray(user.roles)) return user.roles.includes(rol);
  return user.role === rol;
}

// T-206 / F-18: acceso dedicado a la Oficina Virtual YVAN (claim `fiscal`).
// No sustituye a admin ni a staff; solo identifica el rol fiscal puro.
export function esFiscalOnly(user) {
  return tieneRol(user, 'fiscal');
}

export function panelesDisponibles(user) {
  if (!user) return [];
  if (Array.isArray(user.roles)) {
    return STAFF_PANEL_ORDER.filter((rol) => user.roles.includes(rol));
  }
  return STAFF_ROLES.includes(user.role) ? [user.role] : [];
}

export function normalizarPanel(user, panel) {
  if (!panel) return null;
  return panelesDisponibles(user).includes(panel) ? panel : null;
}

export function rutaPanel(panel) {
  return PANEL_META[panel]?.ruta || '/';
}

export function etiquetaPanel(panel) {
  return PANEL_META[panel]?.label || '';
}

// Aterrizaje después del login. Admin y estudiante mantienen su ruta actual.
export function rutaInicioStaff(user) {
  if (!user) return '/login';
  if (user.role === 'admin') return '/dashboard';
  if (user.role === 'fiscal') return '/admin/fiscal';
  if (!Array.isArray(user.roles)) {
    return user.role === 'estudiante' ? '/portal-reservas' : '/';
  }
  const paneles = panelesDisponibles(user);
  if (paneles.length > 1) return '/hub';
  if (paneles.length === 1) return rutaPanel(paneles[0]);
  return '/';
}

// Destino al que se redirige a un usuario sin permiso.
// Admin y estudiante conservan el comportamiento previo de ProtectedRoute (`/`).
export function destinoSinPermiso(user) {
  if (!user) return '/login';
  if (user.role === 'admin') return '/';
  if (user.role === 'fiscal') return '/admin/fiscal';
  if (!Array.isArray(user.roles)) return '/';
  const paneles = panelesDisponibles(user);
  return paneles.length > 1 ? '/hub' : '/';
}

export function puedeVerFinanzas(user) {
  return tieneRol(user, 'instructor') || tieneRol(user, 'proveedor');
}

export function rutaInicioFinanzas(user) {
  if (tieneRol(user, 'instructor')) return '/finanzas?rol=instructor';
  if (tieneRol(user, 'proveedor')) return '/finanzas?rol=proveedor';
  return rutaInicioStaff(user);
}

function almacen(storage) {
  if (storage) return storage;
  if (typeof window !== 'undefined') return window.localStorage;
  return null;
}

export function leerPanelActivo(uid, storage) {
  if (!uid) return null;
  const store = almacen(storage);
  if (!store) return null;
  try {
    return store.getItem(`${PANEL_STORAGE_PREFIX}${uid}`);
  } catch {
    return null;
  }
}

export function guardarPanelActivo(uid, panel, storage) {
  if (!uid || !STAFF_ROLES.includes(panel)) return;
  const store = almacen(storage);
  if (!store) return;
  try {
    store.setItem(`${PANEL_STORAGE_PREFIX}${uid}`, panel);
  } catch {
    // Preferencia de UI: si el navegador no deja escribir, se ignora.
  }
}

export function resolverPanelActivo(user, storage) {
  if (!user) return null;
  const preferido = leerPanelActivo(user.uid, storage);
  const paneles = panelesDisponibles(user);
  if (preferido && paneles.includes(preferido)) return preferido;
  return paneles[0] || user.role || null;
}

/**
 * Construye el perfil de staff a partir de los documentos por UID.
 * Los documentos son datos ya leídos (sin Timestamp conversion) o null.
 * - Si el rol de mayor precedencia existe y está inactivo, se deniega (como hoy).
 * - Los documentos inferiores inactivos no otorgan rol.
 * - `movilidad` se agrega por roster activo o por `capacidades.movilidad`.
 * No incluye estudiante ni admin: esos flujos se conservan fuera de este módulo.
 */
export function construirPerfilStaff({
  uid,
  instructor = null,
  proveedor = null,
  movilidad = null,
  panelActivoPreferido = null,
  storage = null,
} = {}) {
  if (!uid) return { denied: null, user: null };

  const perfiles = {};
  const roles = new Set();

  if (instructor) {
    if (!instructor.activo) return { denied: 'instructor', user: null };
    perfiles.instructor = instructor;
    roles.add('instructor');
  }

  if (proveedor) {
    if (!instructor && !proveedor.activo) return { denied: 'proveedor', user: null };
    if (proveedor.activo) {
      perfiles.proveedor = proveedor;
      roles.add('proveedor');
    }
  }

  if (movilidad) {
    if (!instructor && !proveedor && movilidad.activo === false) {
      return { denied: 'movilidad', user: null };
    }
    if (movilidad.activo !== false) {
      perfiles.movilidad = movilidad;
      roles.add('movilidad');
    }
  }

  const capacidadMovilidad =
    instructor?.capacidades?.movilidad === true ||
    proveedor?.capacidades?.movilidad === true ||
    Boolean(movilidad && movilidad.activo !== false);

  if (capacidadMovilidad) roles.add('movilidad');

  const rolesOrdenados = STAFF_PANEL_ORDER.filter((rol) => roles.has(rol));
  if (rolesOrdenados.length === 0) return { denied: null, user: null };

  const role = rolesOrdenados[0];
  const panelActivo =
    normalizarPanel({ roles: rolesOrdenados }, panelActivoPreferido) ||
    normalizarPanel({ roles: rolesOrdenados }, leerPanelActivo(uid, storage)) ||
    role;

  const capacidades = {
    ...(perfiles[role]?.capacidades || {}),
    ...(rolesOrdenados.includes('movilidad') ? { movilidad: true } : {}),
  };

  const data = perfiles[panelActivo] || perfiles[role] || {};

  return {
    denied: null,
    user: {
      uid,
      role,
      roles: rolesOrdenados,
      capacidades,
      perfiles,
      panelActivo,
      data,
    },
  };
}
