// FT-060: al entrar por deep link a un panel, el panel activo se sincroniza
// para que el perfil (user.data) corresponda a ese rol. No otorga permisos.
import { useContext, useEffect } from 'react';
import { AppContext } from '../../../context/AppContextValue';
import { panelesDisponibles } from '../utils/rolesUsuario';

export function useSincronizarPanel(panel) {
  const { user, cambiarPanel } = useContext(AppContext);

  useEffect(() => {
    if (!user || !Array.isArray(user.roles)) return;
    if (!panelesDisponibles(user).includes(panel)) return;
    if (user.panelActivo !== panel) cambiarPanel?.(panel);
  }, [user?.uid, user?.panelActivo, user?.roles, panel, cambiarPanel]);
}
