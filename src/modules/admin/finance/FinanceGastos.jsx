// @build: 2026-12-04 | id: FINANCE-GASTOS | desc: Redirige Gastos a la vista unificada de Ingresos y egresos
import { Navigate } from 'react-router-dom';

const FinanceGastos = () => <Navigate to="/admin/finanzas/ingresos?tipo=egresos" replace />;

export default FinanceGastos;
