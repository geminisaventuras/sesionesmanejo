// FT-073: resumen de ocupación del proveedor para el hub y el centro financiero.
// Reutiliza el espejo público `ocupacionConfirmada`, igual que el panel.
import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../firebase';

export function useOcupacionProveedor(uid, { limite = 300 } = {}) {
  const [ocupacionConfirmada, setOcupacionConfirmada] = useState([]);
  const [ocupacionReposicion, setOcupacionReposicion] = useState([]);
  const [cargando, setCargando] = useState(Boolean(uid));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!uid) {
      setOcupacionConfirmada([]);
      setOcupacionReposicion([]);
      setCargando(false);
      setError(null);
      return undefined;
    }

    setCargando(true);
    setError(null);
    const base = collection(db, 'ocupacionConfirmada');
    const q1 = query(base, where('proveedorId', '==', uid), limit(limite));
    const q2 = query(base, where('proveedorReposicionId', '==', uid), limit(limite));
    let activo = true;
    let cargadas = 0;

    const marcarCargada = () => {
      cargadas += 1;
      if (activo && cargadas >= 2) setCargando(false);
    };

    const unsub1 = onSnapshot(
      q1,
      (snapshot) => {
        if (!activo) return;
        setOcupacionConfirmada(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        marcarCargada();
      },
      (err) => {
        if (!activo) return;
        console.warn('[useOcupacionProveedor] proveedorId:', err.code);
        setError('No se pudieron cargar las asignaciones.');
        setOcupacionConfirmada([]);
        marcarCargada();
      }
    );

    const unsub2 = onSnapshot(
      q2,
      (snapshot) => {
        if (!activo) return;
        setOcupacionReposicion(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
        marcarCargada();
      },
      (err) => {
        if (!activo) return;
        console.warn('[useOcupacionProveedor] proveedorReposicionId:', err.code);
        setError('No se pudieron cargar las asignaciones.');
        setOcupacionReposicion([]);
        marcarCargada();
      }
    );

    return () => {
      activo = false;
      unsub1();
      unsub2();
    };
  }, [uid, limite]);

  const reservas = useMemo(() => {
    if (!uid) return [];
    const id = String(uid);
    const mapa = new Map();
    [...ocupacionConfirmada, ...ocupacionReposicion].forEach((r) => {
      if (String(r.proveedorId) !== id && String(r.proveedorReposicionId) !== id) return;
      mapa.set(String(r.id), r);
    });
    return Array.from(mapa.values());
  }, [ocupacionConfirmada, ocupacionReposicion, uid]);

  return { reservas, cargando, error };
}
