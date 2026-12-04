// @build: 2026-12-04 | id: T-205-F18-UI | desc: Perfil fiscal editable (RNE, RIF, razón social, actividad y conversión a C.A.)
import { useContext, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AppContext } from '../../../context/AppContextValue';
import { Spinner } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import { guardarPerfilFiscal, mensajeErrorFiscal } from './FiscalService';
import {
  estadoRif,
  formatearFechaCorta,
  normalizarPerfilFiscal,
  plazoInscripcionRif,
  validarPerfil,
} from './fiscalHelpers';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import { EstadoBadge, FieldError, FiscalError, FiscalSection } from './components/FiscalUI';
import { BadgeCheck, Landmark, Save, ShieldAlert } from 'lucide-react';

const inputClase = (invalido) =>
  `w-full rounded-xl border-2 bg-gray-50 px-3 py-2.5 text-sm outline-none transition-colors focus:border-cyan-600 ${
    invalido ? 'border-rose-300' : 'border-gray-200'
  }`;

const Campo = ({ id, label, helper, error, children }) => (
  <div className="mb-3 min-w-0 text-left">
    <label htmlFor={id} className="mb-1 block text-sm font-bold text-slate-700">
      {label}
    </label>
    {children}
    {helper && !error && <p className="mt-1 text-[11px] text-slate-500">{helper}</p>}
    <FieldError id={`${id}-error`}>{error}</FieldError>
  </div>
);

const FiscalPerfil = () => {
  const { perfil, cargando, error: errorCarga, recargar, rol } = useOutletContext();
  const { user, fbUser } = useContext(AppContext);
  const { showToast } = useToast();
  const uid = fbUser?.uid || user?.uid;

  const [form, setForm] = useState(() => normalizarPerfilFiscal(perfil));
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState(null);

  useEffect(() => {
    setForm(normalizarPerfilFiscal(perfil));
    setErrores({});
  }, [perfil]);

  const rne = form.identificadores.rne;
  const rif = form.identificadores.rif;
  const actividad = form.perfil.actividad;
  const rifEstado = estadoRif(rif);
  const plazoRif = plazoInscripcionRif(rif, obtenerFechaVenezuela());

  const checklistItems = useMemo(() => ([
    ['documentacionSocietaria', 'Documentación societaria reunida'],
    ['actaConstitutiva', 'Acta constitutiva'],
    ['constanciaSeniat', 'Constancia SENIAT de la C.A.'],
    ['rifCA', 'RIF propio de la C.A.'],
    ['confirmacionAsesor', 'Confirmación del asesor'],
  ]), []);

  const setPerfil = (campo, valor) => setForm((prev) => ({ ...prev, perfil: { ...prev.perfil, [campo]: valor } }));
  const setRne = (campo, valor) => setForm((prev) => ({
    ...prev,
    identificadores: { ...prev.identificadores, rne: { ...prev.identificadores.rne, [campo]: valor } },
  }));
  const setRif = (campo, valor) => setForm((prev) => ({
    ...prev,
    identificadores: { ...prev.identificadores, rif: { ...prev.identificadores.rif, [campo]: valor } },
  }));
  const setActividad = (campo, valor) => setForm((prev) => ({
    ...prev,
    perfil: { ...prev.perfil, actividad: { ...prev.perfil.actividad, [campo]: valor } },
  }));
  const setChecklist = (campo, valor) => setForm((prev) => ({
    ...prev,
    conversionCA: {
      ...prev.conversionCA,
      checklist: { ...prev.conversionCA.checklist, [campo]: valor },
    },
  }));

  const guardar = async () => {
    const revision = validarPerfil(form);
    setErrores(revision.errores);
    setErrorGuardado(null);
    if (!revision.ok) {
      showToast('Revisa los campos marcados.', 'error');
      return;
    }
    setGuardando(true);
    try {
      await guardarPerfilFiscal(form, { uid, rol });
      showToast('Perfil fiscal guardado en configuraciones/privada.', 'success');
      await recargar();
    } catch (err) {
      setErrorGuardado(mensajeErrorFiscal(err));
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <Spinner message="Cargando perfil fiscal..." />
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <FiscalError>{errorCarga}</FiscalError>
        <button type="button" onClick={recargar} className="mt-3 min-h-10 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-2xl border border-cyan-200 bg-cyan-50 px-3 py-2.5">
        <ShieldAlert size={16} className="mt-0.5 shrink-0 text-cyan-700" aria-hidden="true" />
        <p className="text-[11px] font-bold leading-relaxed text-cyan-900">
          Se guarda únicamente la llave <code>fiscal</code> en <code>configuraciones/privada</code>.
          Nunca se escribe en <code>configuraciones/main</code>.
        </p>
      </div>

      {errorGuardado && <FiscalError>{errorGuardado}</FiscalError>}

      <FiscalSection title="RNE" icon={Landmark} subtitle="Registro Nacional de Emprendedor.">
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Campo id="rne-numero" label="Número de RNE" helper="Déjalo vacío si aún no lo tienes a mano.">
            <input
              id="rne-numero"
              className={inputClase(false)}
              value={rne.numero || ''}
              onChange={(e) => setRne('numero', e.target.value)}
              placeholder="Número de RNE"
              autoComplete="off"
            />
          </Campo>
          <Campo id="rne-estado" label="Estado">
            <select id="rne-estado" className={inputClase(false)} value={rne.estado || 'vigente'} onChange={(e) => setRne('estado', e.target.value)}>
              <option value="vigente">Vigente</option>
              <option value="por_vencer">Por vencer</option>
              <option value="vencido">Vencido</option>
            </select>
          </Campo>
          <Campo id="rne-emision" label="Emisión">
            <input id="rne-emision" type="date" className={inputClase(false)} value={rne.emision || ''} onChange={(e) => setRne('emision', e.target.value)} />
          </Campo>
          <Campo id="rne-vencimiento" label="Vencimiento" error={errores['identificadores.rne.vencimiento']}>
            <input
              id="rne-vencimiento"
              type="date"
              aria-invalid={Boolean(errores['identificadores.rne.vencimiento'])}
              aria-describedby={errores['identificadores.rne.vencimiento'] ? 'rne-vencimiento-error' : undefined}
              className={inputClase(errores['identificadores.rne.vencimiento'])}
              value={rne.vencimiento || ''}
              onChange={(e) => setRne('vencimiento', e.target.value)}
            />
          </Campo>
        </div>
      </FiscalSection>

      <FiscalSection
        title="RIF"
        icon={ShieldAlert}
        subtitle="Trámite independiente del RNE; no se hereda a la C.A."
        action={<EstadoBadge estado={rifEstado.clave} etiqueta={rifEstado.etiqueta} />}
      >
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Campo id="rif-numero" label="Número de RIF" helper="Formato J-12345678-9. Si está en trámite, déjalo vacío." error={errores['identificadores.rif.numero']}>
            <input
              id="rif-numero"
              className={inputClase(errores['identificadores.rif.numero'])}
              value={rif.numero || ''}
              onChange={(e) => setRif('numero', e.target.value)}
              placeholder="J-12345678-9"
              aria-invalid={Boolean(errores['identificadores.rif.numero'])}
              aria-describedby={errores['identificadores.rif.numero'] ? 'rif-numero-error' : undefined}
              autoComplete="off"
            />
          </Campo>
          <Campo id="rif-estado" label="Estado del RIF">
            <select id="rif-estado" className={inputClase(false)} value={rif.estado || 'pendiente'} onChange={(e) => setRif('estado', e.target.value)}>
              <option value="pendiente">Pendiente de validación</option>
              <option value="activo">Activo</option>
              <option value="baja">Baja</option>
            </select>
          </Campo>
          <Campo
            id="rif-fecha"
            label="Fecha de planilla / solicitud"
            helper={`${plazoRif.titulo}: ${plazoRif.vence ? `vence ${formatearFechaCorta(plazoRif.vence)}` : 'sin fecha de solicitud'}. El RIF es permanente.`}
          >
            <input id="rif-fecha" type="date" className={inputClase(false)} value={rif.fechaSolicitud || ''} onChange={(e) => setRif('fechaSolicitud', e.target.value)} />
          </Campo>
          <Campo id="rif-constancia" label="Constancia (referencia)" helper="Solo una referencia; no adjuntes PII ni imágenes aquí.">
            <input
              id="rif-constancia"
              className={inputClase(false)}
              value={rif.constancia || ''}
              onChange={(e) => setRif('constancia', e.target.value)}
              placeholder="Referencia de constancia"
              autoComplete="off"
            />
          </Campo>
        </div>
      </FiscalSection>

      <FiscalSection title="Datos del emprendimiento" icon={BadgeCheck} subtitle="Razón social, domicilio y actividad económica.">
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Campo id="razon-social" label="Razón social" error={errores['perfil.razonSocial']}>
            <input
              id="razon-social"
              className={inputClase(errores['perfil.razonSocial'])}
              value={form.perfil.razonSocial || ''}
              onChange={(e) => setPerfil('razonSocial', e.target.value)}
              aria-invalid={Boolean(errores['perfil.razonSocial'])}
              aria-describedby={errores['perfil.razonSocial'] ? 'razon-social-error' : undefined}
              autoComplete="organization"
            />
          </Campo>
          <Campo id="condicion" label="Condición" helper="Condición actual del emprendimiento.">
            <input id="condicion" className={inputClase(false)} value={form.perfil.condicion || ''} onChange={(e) => setPerfil('condicion', e.target.value)} />
          </Campo>
          <Campo id="domicilio" label="Domicilio fiscal">
            <input id="domicilio" className={inputClase(false)} value={form.perfil.domicilio || ''} onChange={(e) => setPerfil('domicilio', e.target.value)} />
          </Campo>
          <Campo id="regimen" label="Régimen">
            <input id="regimen" className={inputClase(false)} value={form.perfil.regimen || ''} onChange={(e) => setPerfil('regimen', e.target.value)} />
          </Campo>
          <Campo id="actividad-codigo" label="Código de actividad" helper="8549 es el valor inicial configurable." error={errores['perfil.actividad.codigo']}>
            <input
              id="actividad-codigo"
              className={inputClase(errores['perfil.actividad.codigo'])}
              value={actividad.codigo || ''}
              onChange={(e) => setActividad('codigo', e.target.value)}
              aria-invalid={Boolean(errores['perfil.actividad.codigo'])}
              aria-describedby={errores['perfil.actividad.codigo'] ? 'actividad-codigo-error' : undefined}
              inputMode="numeric"
            />
          </Campo>
          <Campo id="actividad-descripcion" label="Descripción de la actividad" helper="Pendiente de validación con tu asesor.">
            <input id="actividad-descripcion" className={inputClase(false)} value={actividad.descripcion || ''} onChange={(e) => setActividad('descripcion', e.target.value)} />
          </Campo>
        </div>
      </FiscalSection>

      <FiscalSection
        title="Conversión a C.A."
        icon={Landmark}
        subtitle="No es automática: el RIF del RNE no se hereda sin confirmación del SENIAT."
        action={<EstadoBadge estado="pendiente" etiqueta={form.conversionCA.estado === 'completada' ? 'Completada' : 'Pendiente'} />}
      >
        <ul className="space-y-2">
          {checklistItems.map(([clave, etiqueta]) => (
            <li key={clave}>
              <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <input
                  type="checkbox"
                  checked={Boolean(form.conversionCA.checklist[clave])}
                  onChange={(e) => setChecklist(clave, e.target.checked)}
                  className="h-4 w-4 shrink-0 rounded border-slate-300 text-cyan-700 focus:ring-cyan-500"
                />
                <span className="text-xs font-bold text-slate-700">{etiqueta}</span>
              </label>
            </li>
          ))}
        </ul>
        <label className="mt-3 flex min-h-10 items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
          <input
            type="checkbox"
            checked={Boolean(form.conversionCA.rifHeredado)}
            onChange={(e) => setForm((prev) => ({ ...prev, conversionCA: { ...prev.conversionCA, rifHeredado: e.target.checked } }))}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-amber-300 text-amber-700 focus:ring-amber-500"
          />
          <span className="text-[11px] font-bold leading-relaxed text-amber-900">
            Confirmo que el RIF de la C.A. ya fue emitido por el SENIAT (no se hereda automáticamente).
          </span>
        </label>
      </FiscalSection>

      <button
        type="button"
        onClick={guardar}
        disabled={guardando}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-cyan-800 disabled:opacity-60"
      >
        <Save size={16} aria-hidden="true" />
        {guardando ? 'Guardando...' : 'Guardar perfil fiscal'}
      </button>
    </div>
  );
};

export default FiscalPerfil;
