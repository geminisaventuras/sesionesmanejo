// @build: 2026-12-03 | id: FINANCE-CONFIGURACION | desc: Configuración financiera, datos fiscales del IVA y corte operativo
import { useContext, useEffect, useState } from 'react';
import { Landmark, Save, Scissors, ShieldAlert } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { Button, Input } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import { FinBadge, FinSection } from './components/FinanceUI';
import { getCorteFinanzas, getFinanzasConfig } from './financeUtils';

const FinanceConfiguracion = () => {
  const { config, saveConfig } = useContext(AppContext);
  const { showToast } = useToast();
  const finanzas = getFinanzasConfig(config);
  const corteInicial = getCorteFinanzas(config);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    monedaPagoStaff: config?.monedaPagoStaff || 'USD',
    monedaCobroClientes: config?.monedaCobroClientes || 'USD',
    tasaUSD: config?.tasaUSD ?? '',
    tasaEUR: config?.tasaEUR ?? '',
    tasaUSDT: config?.tasaUSDT ?? '',
    pagoProveedor: config?.pagoProveedor ?? '',
    iva: { ...finanzas.iva },
    corte: {
      activo: corteInicial.activo,
      fecha: corteInicial.fecha || '2026-12-01',
      saldoInicial: corteInicial.saldoInicial
    }
  });

  useEffect(() => {
    const actual = getFinanzasConfig(config);
    const corteActual = getCorteFinanzas(config);
    setForm({
      monedaPagoStaff: config?.monedaPagoStaff || 'USD',
      monedaCobroClientes: config?.monedaCobroClientes || 'USD',
      tasaUSD: config?.tasaUSD ?? '',
      tasaEUR: config?.tasaEUR ?? '',
      tasaUSDT: config?.tasaUSDT ?? '',
      pagoProveedor: config?.pagoProveedor ?? '',
      iva: { ...actual.iva },
      corte: {
        activo: corteActual.activo,
        fecha: corteActual.fecha || '2026-12-01',
        saldoInicial: corteActual.saldoInicial
      }
    });
  }, [config]);

  const setIva = (campo, valor) => setForm((prev) => ({ ...prev, iva: { ...prev.iva, [campo]: valor } }));
  const setCorte = (campo, valor) => setForm((prev) => ({ ...prev, corte: { ...prev.corte, [campo]: valor } }));

  const guardar = async () => {
    setGuardando(true);
    try {
      await saveConfig({
        ...config,
        monedaPagoStaff: form.monedaPagoStaff,
        monedaCobroClientes: form.monedaCobroClientes,
        tasaUSD: form.tasaUSD,
        tasaEUR: form.tasaEUR,
        tasaUSDT: form.tasaUSDT,
        pagoProveedor: form.pagoProveedor,
        finanzas: {
          ...(config?.finanzas || {}),
          corte: {
            activo: Boolean(form.corte.activo),
            fecha: form.corte.fecha || '2026-12-01',
            saldoInicial: Number(form.corte.saldoInicial) || 0,
            moneda: form.monedaPagoStaff || 'USD'
          },
          iva: {
            ...form.iva,
            activo: Boolean(form.iva.rif && form.iva.razonSocial),
            cobrarEnCheckout: false
          }
        }
      });
      showToast('Configuración financiera guardada', 'success');
    } catch (error) {
      showToast('No se pudo guardar: ' + (error?.message || 'error'), 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-4 tab-transition">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
        <ShieldAlert size={20} className="text-amber-600 shrink-0" />
        <div>
          <p className="text-sm font-black text-amber-900">IVA no disponible para cobro</p>
          <p className="text-xs text-amber-800 mt-1">Completá el RIF y los datos fiscales. El cobro en checkout se habilitará cuando el negocio lo autorice; por ahora ningún precio cambia.</p>
        </div>
      </div>

      <FinSection title="Datos fiscales" icon={Landmark} subtitle="Preparación para cuando esté disponible el RIF.">
        <div className="grid sm:grid-cols-2 gap-x-3">
          <Input label="RIF" value={form.iva.rif} onChange={(e) => setIva('rif', e.target.value)} placeholder="J-XXXXXXXX-X" />
          <Input label="Razón social" value={form.iva.razonSocial} onChange={(e) => setIva('razonSocial', e.target.value)} />
          <Input label="Dirección fiscal" value={form.iva.direccionFiscal} onChange={(e) => setIva('direccionFiscal', e.target.value)} />
          <Input label="Teléfono" value={form.iva.telefono} onChange={(e) => setIva('telefono', e.target.value)} />
          <Input label="Correo fiscal" type="email" value={form.iva.correo} onChange={(e) => setIva('correo', e.target.value)} />
          <Input label="Numeración / serie" value={form.iva.numeracion} onChange={(e) => setIva('numeracion', e.target.value)} />
        </div>
        <div className="grid sm:grid-cols-2 gap-x-3">
          <Input label="Tasa IVA (%)" type="number" value={form.iva.tasa} onChange={(e) => setIva('tasa', e.target.value)} />
          <div className="pt-1">
            <p className="text-sm font-bold text-slate-700 mb-2">Estado</p>
            <FinBadge tone={form.iva.rif ? 'amber' : 'slate'}>{form.iva.rif ? 'RIF cargado · IVA en preparación' : 'RIF pendiente'}</FinBadge>
            <p className="text-[11px] text-slate-500 mt-2">Cobro en checkout: <strong>desactivado</strong>.</p>
          </div>
        </div>
      </FinSection>

      <FinSection title="Corte de cuenta" icon={Scissors} subtitle="El operativo arranca en la fecha de corte; lo anterior queda en Histórico.">
        <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <input
            type="checkbox"
            checked={Boolean(form.corte.activo)}
            onChange={(e) => setCorte('activo', e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-bold text-slate-700">
            Corte activo
            <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
              Si lo desactivas, Finanzas vuelve a mostrar todo el historial como operativo.
            </span>
          </span>
        </label>
        <div className="mt-3 grid sm:grid-cols-2 gap-x-3">
          <Input
            label="Fecha de corte"
            type="date"
            value={form.corte.fecha}
            onChange={(e) => setCorte('fecha', e.target.value)}
          />
          <Input
            label="Saldo inicial"
            type="number"
            value={form.corte.saldoInicial}
            onChange={(e) => setCorte('saldoInicial', e.target.value)}
            helperText="Se suma una sola vez a la caja operativa; no lo registres también como movimiento."
          />
        </div>
        <p className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
          Los movimientos y reservas anteriores al corte quedan en Histórico y no bloquean la caja operativa.
        </p>
      </FinSection>

      <FinSection title="Moneda y tasas" icon={Landmark} subtitle="Valores usados por caja y pagos a personal.">
        <div className="grid sm:grid-cols-2 gap-x-3">
          <label className="block mb-4">
            <span className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">Moneda de pago a staff</span>
            <select value={form.monedaPagoStaff} onChange={(e) => setForm((p) => ({ ...p, monedaPagoStaff: e.target.value }))} className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl py-3 px-4 text-sm">
              {['USD', 'EUR', 'VES', 'USDT'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <label className="block mb-4">
            <span className="block text-sm font-bold text-slate-700 mb-1.5 ml-1">Moneda de cobro</span>
            <select value={form.monedaCobroClientes} onChange={(e) => setForm((p) => ({ ...p, monedaCobroClientes: e.target.value }))} className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl py-3 px-4 text-sm">
              {['USD', 'EUR', 'VES', 'USDT'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
          <Input label="Tasa USD" type="number" value={form.tasaUSD} onChange={(e) => setForm((p) => ({ ...p, tasaUSD: e.target.value }))} />
          <Input label="Tasa EUR" type="number" value={form.tasaEUR} onChange={(e) => setForm((p) => ({ ...p, tasaEUR: e.target.value }))} />
          <Input label="Tasa USDT" type="number" value={form.tasaUSDT} onChange={(e) => setForm((p) => ({ ...p, tasaUSDT: e.target.value }))} />
          <Input label="Pago base proveedor" type="number" value={form.pagoProveedor} onChange={(e) => setForm((p) => ({ ...p, pagoProveedor: e.target.value }))} helperText="Solo fallback legacy; la reserva congelada manda." />
        </div>
      </FinSection>

      <Button type="button" onClick={guardar} disabled={guardando} className="!py-3">
        <Save size={16} /> {guardando ? 'Guardando...' : 'Guardar configuración'}
      </Button>
    </div>
  );
};

export default FinanceConfiguracion;
