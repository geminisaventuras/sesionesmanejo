// @build: 2026-11-30 | id: F-02-GUIA-SESIONES | desc: /sesiones como recorrido guiado por pasos con datos reales y catálogo detrás de "Ver todas" (T-179).
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../../firebase';
import { CURSO_SECUENCIA } from '../../../constants/cursoSecuencia';
import { AlertCircle, RotateCcw } from 'lucide-react';
import LegalFooter from '../../shared/components/LegalFooter';
import { construirRutaAprendizaje } from '../utils/rutaAprendizaje';
import { PACKS_SOURCE } from '../utils/packsSource';
import { resolverPrecioPackPublico } from '../utils/precioPackPublico';
import { recargosSedeDePack } from '../../inscripcion/utils/packPublico';
import { etiquetaCortaSede, nombreSedeCanonico } from '../../shared/utils/sedesHelpers';
import { crearFlowId } from '../../inscripcion/hooks/useInscripcionState';
import { AppContext } from '../../../context/AppContextValue';
import { ReservaService } from '../../../services/ReservaService';
import { useToast } from '../../shared/components/ToastProvider';
import { ViaModalAvisoBasico, ViaModalDetalle } from '../components/via/ViaModales';
import {
  esBasico,
  motivosRecomendacion,
  prerequisitoLabel,
  recomendacionGuiada,
  transmisionDePack,
} from '../components/via/viaDatos';
import { GuiaPieNavegacion, GuiaProgreso } from '../components/guia/GuiaProgreso';
import GuiaOrientacion from '../components/guia/GuiaOrientacion';
import {
  GuiaCatalogoSesiones,
  GuiaDetalleSesion,
  GuiaEntradaSesiones,
  GuiaRecomendacionSesion,
  GuiaSedeTotalSesion,
} from '../components/guia/GuiaSesiones';

const APP_ID = 'motoescuela-pro-v1';

const capitalizar = (texto) => {
  const valor = String(texto || '').trim();
  return valor ? valor.charAt(0).toUpperCase() + valor.slice(1) : '';
};

function CargandoRuta() {
  return (
    <main
      id="guia-contenido"
      tabIndex={-1}
      className="mx-auto w-full max-w-3xl animate-pulse space-y-5 px-4 pb-16 pt-6 sm:px-6"
    >
      <h1 className="sr-only">Cargando sesiones</h1>
      <div className="h-64 w-full rounded-3xl bg-slate-200" />
      <div className="h-24 w-full rounded-2xl bg-slate-200" />
      <div className="h-24 w-full rounded-2xl bg-slate-200" />
    </main>
  );
}

function ErrorRuta({ mensaje, onReintentar }) {
  return (
    <main
      id="guia-contenido"
      tabIndex={-1}
      className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6"
    >
      <div role="alert" className="rounded-3xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <AlertCircle size={24} aria-hidden="true" className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <h1 className="text-xl font-black text-slate-900">No pudimos cargar las sesiones</h1>
            <p className="mt-1 break-words text-sm leading-relaxed text-slate-600">{mensaje}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReintentar}
          className="mt-5 inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#1D4ED8]"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Reintentar</span>
        </button>
      </div>
    </main>
  );
}

export default function CursosPublicosView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const deepLinkAplicado = useRef(null);
  const ctx = useContext(AppContext);
  const [cursos, setCursos] = useState([]);
  const [packs, setPacks] = useState([]);
  const [contacto, setContacto] = useState(null);
  const [sedes, setSedes] = useState(null);
  const [cursoDetalle, setCursoDetalle] = useState(null);
  const [avisoBasico, setAvisoBasico] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorCursos, setErrorCursos] = useState(null);
  const [errorPacks, setErrorPacks] = useState(null);
  const [reintento, setReintento] = useState(0);

  // Accesos directos del home: ?ver=orientacion (Inscribirse) y ?ver=catalogo (Ver Sesiones).
  const verInicial = new URLSearchParams(location.search).get('ver');
  const [paso, setPaso] = useState(
    verInicial === 'orientacion' || verInicial === 'catalogo' ? verInicial : 'entrada'
  );
  const [seguroMoto, setSeguroMoto] = useState(null);
  const [tipoMoto, setTipoMoto] = useState(null);
  const [bicicleta, setBicicleta] = useState(null);
  const [cursoGuia, setCursoGuia] = useState(null);
  const [sedeActivaId, setSedeActivaId] = useState(null);
  const [accesoOrientacion, setAccesoOrientacion] = useState(false);

  useEffect(() => {
    const cursosRef = collection(db, 'artifacts', APP_ID, 'public', 'data', 'cursos');
    const q = query(cursosRef, where('activo', '==', true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const activos = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const ordenA = CURSO_SECUENCIA[a.tipoCurso]?.orden || 99;
            const ordenB = CURSO_SECUENCIA[b.tipoCurso]?.orden || 99;
            return ordenA - ordenB;
          });
        setCursos(activos);
        setErrorCursos(null);
        setLoading(false);
      },
      (error) => {
        console.error('[CursosPublicosView] Error cargando cursos:', error);
        setErrorCursos('Revisa tu conexión e inténtalo de nuevo.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [reintento]);

  useEffect(() => {
    const packsRef = collection(db, 'artifacts', APP_ID, 'public', 'data', PACKS_SOURCE);
    const q = query(packsRef, where('activo', '==', true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPacks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setErrorPacks(null);
      },
      (error) => {
        console.error('[CursosPublicosView] Error cargando packs:', error);
        setErrorPacks('No pudimos cargar los packs en este momento.');
      }
    );

    return () => unsub();
  }, [reintento]);

  useEffect(() => {
    let activo = true;
    async function cargarContacto() {
      try {
        const contactoSnap = await getDoc(doc(db, 'informacionPublica', 'contacto'));
        if (activo && contactoSnap.exists()) setContacto(contactoSnap.data());
      } catch (error) {
        console.warn('[CursosPublicosView] Error leyendo contacto:', error);
      }
    }

    cargarContacto();
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'informacionPublica', 'sedes'),
      (docSnap) => {
        if (docSnap.exists()) {
          setSedes(docSnap.data());
        } else {
          console.warn('[CursosPublicosView] Documento sedes no encontrado');
          setSedes({});
        }
      },
      (error) => {
        console.error('[CursosPublicosView] Error leyendo sedes:', error);
        setSedes({});
      }
    );

    return () => unsubscribe();
  }, []);

  // Mismo guard de /inscripcion: un usuario ya registrado (staff o estudiante con
  // reservas) no entra a la orientación; se le lleva a su panel.
  const uidAcceso = ctx.fbUser?.uid || null;
  const rolAcceso = ctx.user?.role || null;
  useEffect(() => {
    if (paso !== 'orientacion') return undefined;
    if (!ctx.authReady) return undefined;
    if (!uidAcceso) {
      setAccesoOrientacion(true);
      return undefined;
    }
    let activo = true;
    (async () => {
      try {
        if (rolAcceso === 'admin') { navigate('/admin', { replace: true }); return; }
        if (rolAcceso === 'instructor') { navigate('/instructor', { replace: true }); return; }
        if (rolAcceso === 'proveedor') { navigate('/proveedor', { replace: true }); return; }

        const res = await ReservaService.obtenerReservasPorUsuario(uidAcceso);
        if (!activo) return;
        const reservas = res?.success ? (res.data || []) : [];
        if (reservas.length > 0) {
          showToast('Ya tienes cursos en gestión. Te llevamos a tu portal.', 'info');
          navigate('/portal-reservas', { replace: true });
          return;
        }
        setAccesoOrientacion(true);
      } catch (error) {
        console.warn('[CursosPublicosView] No se pudo validar el acceso a orientación:', error);
        if (activo) setAccesoOrientacion(true);
      }
    })();
    return () => {
      activo = false;
    };
  }, [paso, ctx.authReady, uidAcceso, rolAcceso, navigate, showToast]);

  const catalogos = useMemo(
    () => ({ estados: ctx.estados || [], municipios: ctx.municipios || [], ciudades: ctx.ciudades || [] }),
    [ctx.estados, ctx.municipios, ctx.ciudades]
  );

  const sedesLista = useMemo(() => {
    if (!sedes) return [];
    return Object.entries(sedes)
      .map(([clave, valor]) => {
        if (!valor || typeof valor !== 'object') return null;
        if (!valor.nombre && valor.id == null) return null;
        const id = valor.id == null ? clave : valor.id;
        const sede = { ...valor, id };
        const canonico = nombreSedeCanonico(sede);
        const corta = etiquetaCortaSede(sede, catalogos);
        return {
          ...sede,
          nombreMostrado: corta !== '—' ? corta : canonico !== '—' ? canonico : capitalizar(clave),
          nombreCorto: canonico !== '—' ? canonico : capitalizar(clave),
        };
      })
      .filter(Boolean);
  }, [sedes, catalogos]);

  useEffect(() => {
    if (sedesLista.length === 0) return;
    if (!sedeActivaId || !sedesLista.some((sede) => sede.id === sedeActivaId)) {
      setSedeActivaId(sedesLista[0].id);
    }
  }, [sedesLista, sedeActivaId]);

  const packsConRecargos = useMemo(
    () =>
      (Array.isArray(packs) ? packs : []).map((pack) =>
        Array.isArray(pack?.recargosSede)
          ? pack
          : { ...pack, recargosSede: recargosSedeDePack(pack, ctx.sedes || []) }
      ),
    [packs, ctx.sedes]
  );

  const ruta = useMemo(
    () => construirRutaAprendizaje(cursos, packsConRecargos),
    [cursos, packsConRecargos]
  );

  const etapas = useMemo(
    () => ({
      equilibrio: ruta.etapas[0]?.cursos || [],
      basicas: ruta.etapas[1]?.cursos || [],
      practica: ruta.etapas[2]?.cursos || [],
    }),
    [ruta]
  );

  const tiposBasicos = useMemo(() => {
    const tipos = [];
    if (etapas.basicas.some((curso) => curso.tipoCurso === 'basico_auto')) tipos.push('auto');
    if (etapas.basicas.some((curso) => curso.tipoCurso === 'basico_sincro')) tipos.push('sincro');
    return tipos;
  }, [etapas.basicas]);

  useEffect(() => {
    if (tiposBasicos.length === 0) {
      if (tipoMoto) setTipoMoto(null);
      return;
    }
    if (tiposBasicos.length === 1) {
      if (tipoMoto !== tiposBasicos[0]) setTipoMoto(tiposBasicos[0]);
      return;
    }
    if (tipoMoto && !tiposBasicos.includes(tipoMoto)) setTipoMoto(null);
  }, [tiposBasicos, tipoMoto]);

  const preciosPacks = useMemo(() => {
    const preciosTeoricos = new Map();
    if (ctx.fbUser) {
      (ctx.cursosTeoricos || []).forEach((curso) => {
        const precio = Number(curso?.precio);
        if (Number.isFinite(precio)) preciosTeoricos.set(String(curso.id), precio);
      });
    }
    const mapa = new Map();
    ruta.packs.forEach((pack) => {
      mapa.set(String(pack.id), resolverPrecioPackPublico({ pack, cursos, preciosTeoricos }));
    });
    return mapa;
  }, [ruta.packs, cursos, ctx.fbUser, ctx.cursosTeoricos]);

  const packsVia = useMemo(
    () =>
      ruta.packs
        .filter((pack) => pack.cubreRutaCompleta && Array.isArray(pack.cursos) && pack.cursos.length > 0)
        .map((pack) => ({ pack, precio: preciosPacks.get(String(pack.id)) })),
    [ruta.packs, preciosPacks]
  );

  const recomendacion = useMemo(
    () =>
      recomendacionGuiada({
        seguroMoto: seguroMoto === true,
        tipoMoto: tipoMoto || 'auto',
        bicicleta,
        etapas,
        cursosExtra: ruta.cursosExtra,
      }),
    [seguroMoto, tipoMoto, bicicleta, etapas, ruta.cursosExtra]
  );

  const cursoActual = cursoGuia || recomendacion.curso || null;

  const motivos = useMemo(
    () =>
      motivosRecomendacion({
        seguroMoto: seguroMoto === true,
        bicicleta,
        curso: cursoActual,
      }),
    [seguroMoto, bicicleta, cursoActual]
  );

  const packSugerido = useMemo(() => {
    const buscada = tipoMoto || 'auto';
    return packsVia.find((item) => transmisionDePack(item.pack) === buscada) || packsVia[0] || null;
  }, [packsVia, tipoMoto]);

  const ahorroPack = useMemo(() => {
    const ahorro = Number(packSugerido?.precio?.ahorro);
    return packSugerido?.precio?.estado === 'disponible' && Number.isFinite(ahorro) && ahorro > 0
      ? ahorro
      : null;
  }, [packSugerido]);

  const sedeActual = useMemo(
    () => sedesLista.find((sede) => sede.id === sedeActivaId) || sedesLista[0] || null,
    [sedesLista, sedeActivaId]
  );

  // Deep link desde /packs ("Ver la sesión de 2 días"): abre el detalle real
  // del curso pedido en lugar de reiniciar la guía en orientación/entrada.
  useEffect(() => {
    const state = location.state;
    if (!state || state.abrirDetalle !== true || state.cursoId == null) return;
    if (deepLinkAplicado.current === location.key) return;
    const objetivo = (cursos || []).find((c) => String(c.id) === String(state.cursoId));
    if (!objetivo) return;
    deepLinkAplicado.current = location.key;
    setCursoGuia(objetivo);
    setPaso('detalle');
  }, [cursos, location.key, location.state]);

  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [paso]);

  const volver = () => {
    if (paso === 'entrada') {
      navigate('/');
      return;
    }
    if (paso === 'orientacion') {
      setPaso('entrada');
      return;
    }
    if (paso === 'recomendacion') {
      setPaso('orientacion');
      return;
    }
    if (paso === 'detalle') {
      setPaso('recomendacion');
      return;
    }
    if (paso === 'sede') {
      setPaso('detalle');
      return;
    }
    setPaso('entrada');
  };

  const elegirSeguro = (valor) => {
    setSeguroMoto(valor);
    setBicicleta(null);
    setCursoGuia(null);
    if (valor === true) {
      setTipoMoto((prev) => (prev && tiposBasicos.includes(prev) ? prev : tiposBasicos[0] || null));
    } else {
      setTipoMoto(null);
    }
  };

  const elegirTipo = (valor) => {
    setTipoMoto(valor);
    setCursoGuia(null);
  };

  const elegirBicicleta = (valor) => {
    setBicicleta(valor);
    setCursoGuia(null);
  };

  const volverPregunta = () => {
    setSeguroMoto(null);
    setBicicleta(null);
    setTipoMoto(tiposBasicos.length === 1 ? tiposBasicos[0] : null);
    setCursoGuia(null);
  };

  const puedeAvanzarOrientacion =
    (seguroMoto === false && bicicleta != null) ||
    (seguroMoto === true && (tiposBasicos.length === 0 || Boolean(tipoMoto)));

  const avanzarDesdeOrientacion = () => {
    if (!puedeAvanzarOrientacion) return;
    setCursoGuia(recomendacion.curso || null);
    setPaso('recomendacion');
  };

  const reiniciarGuia = () => {
    setSeguroMoto(null);
    setBicicleta(null);
    setTipoMoto(tiposBasicos.length === 1 ? tiposBasicos[0] : null);
    setCursoGuia(null);
    setPaso('orientacion');
  };

  const handleInscribirme = (cursoId) => {
    if (cursoId == null) return;
    const curso = (cursos || []).find((c) => String(c.id) === String(cursoId));
    const tienePrereq = Array.isArray(curso?.prerequisitos) && curso.prerequisitos.length > 0;

    if (esBasico(curso) && tienePrereq) {
      setAvisoBasico(curso);
      return;
    }

    navigate('/inscripcion', {
      state: {
        cursoId,
        sedeId: sedeActual?.id ?? null,
        origen: 'publico',
        cursoSugerido: true,
        entryToken: crearFlowId(),
      },
    });
  };

  const confirmarAvisoBasico = (hacerEquilibrio) => {
    const cursoId = hacerEquilibrio
      ? (cursos || []).find((c) => c.tipoCurso === 'equilibrio')?.id
      : avisoBasico?.id;
    setAvisoBasico(null);
    if (cursoId == null) return;
    navigate('/inscripcion', {
      state: {
        cursoId,
        sedeId: sedeActual?.id ?? null,
        origen: 'publico',
        cursoSugerido: true,
        entryToken: crearFlowId(),
      },
    });
  };

  const inscribirDesdeGuia = () => {
    if (!cursoActual?.id) return;
    navigate('/inscripcion', {
      state: {
        cursoId: cursoActual.id,
        sedeId: sedeActual?.id ?? null,
        origen: 'publico',
        cursoSugerido: true,
        entryToken: crearFlowId(),
      },
    });
  };

  const reintentar = () => {
    setErrorCursos(null);
    setErrorPacks(null);
    setLoading(true);
    setReintento((n) => n + 1);
  };

  const prerequisitoDe = (curso) => prerequisitoLabel(curso?.tipoCurso, curso, cursos);
  const estaBloqueado = (curso) => {
    const tienePrereq = Array.isArray(curso?.prerequisitos) && curso.prerequisitos.length > 0;
    return tienePrereq && !esBasico(curso);
  };

  const whatsappNumero = contacto?.whatsapp ? String(contacto.whatsapp).replace(/\D/g, '') : null;
  const whatsappHref = whatsappNumero
    ? `https://wa.me/${whatsappNumero}?text=${encodeURIComponent(
        `Hola Moto App, quiero información para reservar ${
          cursoActual?.nombre || 'una sesión'
        }${sedeActual?.nombreMostrado ? ` en ${sedeActual.nombreMostrado}` : ''}.`
      )}`
    : null;

  const skipLink = (
    <a
      href="#guia-contenido"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-blue-700 focus:shadow-lg"
    >
      Saltar al contenido
    </a>
  );

  const estilosVia = (
    <style>{`
      @keyframes viaFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .via-fade-in { animation: viaFadeIn 0.24s ease-out both; }
      @media (prefers-reduced-motion: reduce) {
        .via-fade-in { animation: none; }
      }
    `}</style>
  );

  const primario =
    paso === 'orientacion'
      ? {
          label: 'Ver mi recomendación',
          onPrimary: avanzarDesdeOrientacion,
          primaryDisabled: !puedeAvanzarOrientacion,
        }
      : paso === 'recomendacion'
        ? {
            label: 'Ver qué se practica',
            onPrimary: () => setPaso('detalle'),
            primaryDisabled: !cursoActual?.id,
          }
        : paso === 'detalle'
          ? {
              label: 'Elegir sede y ver total',
              onPrimary: () => setPaso('sede'),
              primaryDisabled: !cursoActual?.id,
            }
          : paso === 'sede'
            ? {
                label: 'Continuar a inscripción',
                onPrimary: inscribirDesdeGuia,
                primaryDisabled: !cursoActual?.id || !sedeActual,
              }
            : { label: 'Continuar', onPrimary: () => {}, primaryDisabled: true };

  if (errorCursos) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        {estilosVia}
        {skipLink}
        <GuiaProgreso paso="entrada" onVolver={() => navigate('/')} mostrarAccion={false} />
        <ErrorRuta mensaje={errorCursos} onReintentar={reintentar} />
        <LegalFooter />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        {estilosVia}
        {skipLink}
        <GuiaProgreso paso="entrada" onVolver={() => navigate('/')} mostrarAccion={false} />
        <CargandoRuta />
        <LegalFooter />
      </div>
    );
  }

  const errorPacksVisible = errorPacks && packsVia.length === 0 ? errorPacks : null;
  const verificandoOrientacion =
    paso === 'orientacion' && (!ctx.authReady || (uidAcceso && !accesoOrientacion));
  const mostrarOrientacion = paso === 'orientacion' && !verificandoOrientacion;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F8FAFC] font-sans text-slate-900 antialiased">
      {estilosVia}
      {skipLink}

      <GuiaProgreso
        paso={paso}
        onVolver={volver}
        onVerTodas={() => setPaso('catalogo')}
        mostrarAccion={paso !== 'catalogo'}
        subtitulo="Sesiones 1 a 1"
        textoVerTodas="Ver todas"
      />

      <main
        id="guia-contenido"
        tabIndex={-1}
        className={paso === 'entrada' || paso === 'catalogo' ? 'pb-8' : 'pb-28'}
      >
        {paso === 'entrada' && (
          <GuiaEntradaSesiones
            sedes={sedesLista}
            onElegir={() => {
              setCursoGuia(null);
              setPaso('orientacion');
            }}
            onCatalogo={() => setPaso('catalogo')}
          />
        )}

        {mostrarOrientacion && (
          <GuiaOrientacion
            seguroMoto={seguroMoto}
            tipoMoto={tipoMoto}
            bicicleta={bicicleta}
            tiposDisponibles={tiposBasicos}
            onSeguro={elegirSeguro}
            onTipo={elegirTipo}
            onBicicleta={elegirBicicleta}
            onVolverPregunta={volverPregunta}
            variante="sesion"
          />
        )}

        {verificandoOrientacion && (
          <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6">
            <p className="text-center text-sm font-semibold text-slate-500" role="status">
              Verificando tu acceso…
            </p>
          </main>
        )}

        {paso === 'recomendacion' && (
          <GuiaRecomendacionSesion
            curso={cursoActual}
            sede={sedeActual}
            sedes={sedesLista}
            motivos={motivos}
            ahorroPack={recomendacion.variante === 'avanzada' ? null : ahorroPack}
            packNombre={packSugerido?.pack?.nombre || null}
            onCatalogo={() => setPaso('catalogo')}
            onReset={reiniciarGuia}
            onVerPack={() =>
              navigate('/packs', {
                state: {
                  packId: packSugerido?.pack?.id ?? null,
                  abrirDetalle: Boolean(packSugerido?.pack?.id),
                },
              })
            }
          />
        )}

        {paso === 'detalle' && (
          <GuiaDetalleSesion
            curso={cursoActual}
            sede={sedeActual}
            sedes={sedesLista}
            prerequisitoLabel={cursoActual ? prerequisitoDe(cursoActual) : null}
            bloqueado={cursoActual ? estaBloqueado(cursoActual) : false}
          />
        )}

        {paso === 'sede' && (
          <GuiaSedeTotalSesion
            curso={cursoActual}
            sedes={sedesLista}
            sedeId={sedeActual?.id}
            onSede={setSedeActivaId}
            whatsappHref={whatsappHref}
          />
        )}

        {paso === 'catalogo' && (
          <GuiaCatalogoSesiones
            ruta={ruta}
            sede={sedeActual}
            sedes={sedesLista}
            packsVia={packsVia}
            errorPacks={errorPacksVisible}
            onReintentarPacks={reintentar}
            onVolverGuia={() => setPaso('entrada')}
            prerequisitoDe={prerequisitoDe}
            estaBloqueado={estaBloqueado}
            onInscribirme={handleInscribirme}
            onVerDetalle={setCursoDetalle}
            onIrAPacks={() => navigate('/packs')}
          />
        )}

        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-4 sm:px-6">
          <LegalFooter />
        </div>
      </main>

      {paso !== 'entrada' && paso !== 'catalogo' && !verificandoOrientacion && (
        <GuiaPieNavegacion
          onBack={volver}
          primaryLabel={primario.label}
          onPrimary={primario.onPrimary}
          primaryDisabled={primario.primaryDisabled}
          nota={paso === 'sede' ? 'La inscripción confirma tu cupo y el precio final.' : null}
        />
      )}

      <ViaModalDetalle
        curso={cursoDetalle}
        sede={sedeActual}
        sedes={sedesLista}
        prerequisitoLabel={cursoDetalle ? prerequisitoDe(cursoDetalle) : null}
        bloqueado={cursoDetalle ? estaBloqueado(cursoDetalle) : false}
        onClose={() => setCursoDetalle(null)}
        onInscribirme={handleInscribirme}
        onIrAPacks={() => navigate('/packs')}
      />

      <ViaModalAvisoBasico
        avisoBasico={avisoBasico}
        onConfirmar={confirmarAvisoBasico}
        onCerrar={() => setAvisoBasico(null)}
      />
    </div>
  );
}
