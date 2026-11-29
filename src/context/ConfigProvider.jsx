import { useState, useEffect } from 'react';
import { collection, doc, getDocs, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { normalizarConfigNumerica } from '../modules/shared/utils/configNumerica';
import { fusionarConfiguracion, separarConfiguracion } from '../modules/shared/utils/configuracionHelpers';
import { construirProyeccionesCursos } from '../modules/inscripcion/utils/preciosCurso';
import { MODOS_TASAS, consultarTasasFuente, decidirActualizacion, resolverFuenteTasas } from '../modules/shared/utils/tasasFuentes';

const APP_ID = 'motoescuela-pro-v1';

const INITIAL_CONFIG = {
  monedaPagoStaff: 'USD', tasaUSD: 600, tasaEUR: 700, precioBase: 35, recargoGuarenas: 5,
  recargoSinBici: 10, descuentoMotoPropia: 5, descuentoPromo: 0, pagoInstructor: 15, pagoProveedor: 10,
  modoTasas: 'auto_bcv', fuenteTasas: 'bcv_oficial', autoTasas: false, pagoMovilEscuela: { banco: 'Banesco', telefono: '04127185256', cedula: '19497344', codigo: '0134' }, monedaCobroClientes: 'EUR'
};

export function useConfigProvider(authReady, fbUser, isAdmin = false) {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  // ADR-009 fase 1: `main` es la base operativa para todos; `privada` solo se
  // lee para admin y se fusiona sin cambiar la API del contexto.
  const [configOperativa, setConfigOperativa] = useState(null);
  const [configPrivada, setConfigPrivada] = useState(null);

  useEffect(() => {
    setConfigOperativa(null);
    if (!db || !authReady || !fbUser) return;
    const docRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'configuraciones', 'main');
    const unsub = onSnapshot(
      docRef,
      (snap) => { if (snap.exists()) setConfigOperativa(snap.data()); },
      (err) => console.warn('[ConfigProvider] No se pudo leer configuración operativa:', err.code)
    );
    return () => unsub();
  }, [authReady, fbUser]);

  useEffect(() => {
    setConfigPrivada(null);
    // Sin señal fiable de admin no se hace ninguna lectura de `privada`.
    if (!db || !authReady || !fbUser || !isAdmin) return;
    const docRef = doc(db, 'artifacts', APP_ID, 'public', 'data', 'configuraciones', 'privada');
    const unsub = onSnapshot(
      docRef,
      (snap) => setConfigPrivada(snap.exists() ? snap.data() : null),
      (err) => {
        // Tolerante: si la lectura falla (permisos, red o documento ausente),
        // se conserva `main` y la UI sigue operando.
        console.warn('[ConfigProvider] No se pudo leer configuración privada; se usa main:', err.code);
        setConfigPrivada(null);
      }
    );
    return () => unsub();
  }, [authReady, fbUser, isAdmin]);

  useEffect(() => {
    if (!configOperativa) {
      setConfig(INITIAL_CONFIG);
      return;
    }
    setConfig(normalizarConfigNumerica(fusionarConfiguracion(configOperativa, isAdmin ? configPrivada : null)));
  }, [configOperativa, configPrivada, isAdmin]);

  const saveConfig = async (newCfg) => {
    const payload = normalizarConfigNumerica(newCfg);
    if (db && fbUser) {
      try {
        // ADR-009 fase 2: `main` solo recibe lo operativo; lo fiscal/interno va a `privada`.
        // `pagoProveedor` sigue en `main` como compatibilidad explícita.
        const { operativa, privada } = separarConfiguracion(payload);
        const ruta = ['artifacts', APP_ID, 'public', 'data'];
        const configRef = doc(db, ...ruta, 'configuraciones', 'main');
        const privadaRef = doc(db, ...ruta, 'configuraciones', 'privada');
        const cursosRef = collection(db, ...ruta, 'cursos');
        const sedesRef = collection(db, ...ruta, 'sedes');

        // ERR-098: `preciosCurso` es la fuente que validan las reglas. Si cambia
        // la tasa, la moneda o cualquier campo que afecte el precio, la proyección
        // debe escribirse en la misma transacción; si no, todos los registros
        // quedan en 403 hasta que alguien ejecute el backfill.
        // El Transaction.get del SDK web solo acepta DocumentReference: las
        // colecciones se leen con getDocs antes de abrir la transacción.
        const [cursosSnap, sedesSnap] = await Promise.all([
          getDocs(cursosRef),
          getDocs(sedesRef),
        ]);
        const cursos = cursosSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const sedes = sedesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        await runTransaction(db, async (tx) => {
          const configSnap = await tx.get(configRef);
          const baseConfig = configSnap.exists() ? configSnap.data() : (configOperativa || {});
          const nuevaConfig = normalizarConfigNumerica({ ...baseConfig, ...operativa });
          const proyecciones = construirProyeccionesCursos(cursos, nuevaConfig, sedes);

          tx.set(configRef, operativa, { merge: true });
          if (isAdmin && Object.keys(privada).length > 0) {
            tx.set(privadaRef, privada, { merge: true });
          }
          for (const { id, proyeccion } of proyecciones) {
            tx.set(doc(db, ...ruta, 'preciosCurso', id), {
              ...proyeccion,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (err) {
        console.warn('[ConfigProvider] Error al guardar configuración:', err.code);
        throw err;
      }
    } else {
      setConfig(payload);
    }
  };

  /**
   * T-169: cuando el admin vuelve a modo automático (o pulsa "Actualizar
   * ahora"), consulta la fuente y escribe tasa + `preciosCurso` con la misma
   * transacción de `saveConfig`. Así no hay que esperar al cron ni ejecutar el
   * script Node, y la matriz de precios nunca queda desfasada (ERR-098).
   */
  const actualizarTasasDesdeFuente = async ({
    modoTasas = MODOS_TASAS.AUTO_BCV,
    fuenteTasas,
    maxVariacionPct = 25,
    permitirVariacionAlta = false,
  } = {}) => {
    if (!isAdmin) throw new Error('Solo un administrador puede actualizar las tasas.');

    const fuenteResuelta = resolverFuenteTasas(fuenteTasas || config.fuenteTasas);

    // El BCV no permite CORS (y Cloudflare no valida su TLS): el navegador no
    // puede leerlo. En ese modo solo se persiste modo/fuente y el cron/script
    // hace la actualización real. DolarAPI sí se consulta desde el cliente.
    if (!fuenteResuelta.urls) {
      await saveConfig({
        ...config,
        modoTasas,
        fuenteTasas: fuenteResuelta.clave,
      });
      return {
        programado: true,
        fuente: fuenteResuelta.clave,
        decision: { tasaUSD: config.tasaUSD, tasaEUR: config.tasaEUR },
      };
    }

    const { fuente: fuenteUsada, usd, eur } = await consultarTasasFuente(fuenteResuelta);
    const decision = decidirActualizacion({
      config,
      usd,
      eur,
      maxVariacionPct,
      permitirVariacionAlta,
    });

    if (decision.bloqueado) {
      const error = new Error(`Variación fuera del límite: ${decision.fueraDeRango.join('; ')}`);
      error.codigo = 'variacion_alta';
      error.detalle = decision.fueraDeRango.join('; ');
      throw error;
    }

    await saveConfig({
      ...config,
      tasaUSD: decision.tasaUSD,
      tasaEUR: decision.tasaEUR,
      modoTasas,
      fuenteTasas: fuenteUsada,
    });

    return { decision, usd, eur, fuente: fuenteUsada };
  };

  return { config, saveConfig, actualizarTasasDesdeFuente, INITIAL_CONFIG };
}