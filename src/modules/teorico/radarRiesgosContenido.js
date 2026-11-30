export const FUENTE_RIESGOS = {
  nombre: 'MSF · Manual del Operador de Motocicleta, estrategia SEE',
  url: 'https://msf-usa.org/improve-your-ride/',
};

export const ESCENAS_RIESGOS = [
  {
    id: 'interseccion',
    tipo: 'interseccion',
    titulo: 'Cruce con visibilidad parcial',
    contexto:
      'Te aproximas a una intersección urbana. Observa qué podría cambiar tu espacio o visibilidad.',
    descripcionAccesible:
      'Una motocicleta se aproxima a un cruce. Una camioneta tapa parte de la esquina; hay un vehículo entrando y una persona cerca del paso peatonal.',
    zonas: [
      { id: 'camioneta', x: 34, y: 48, nombre: 'Vehículo que tapa parte de la esquina', esRiesgo: true },
      { id: 'auto', x: 62, y: 55, nombre: 'Vehículo que entra al cruce', esRiesgo: true },
      { id: 'peaton', x: 47, y: 67, nombre: 'Persona junto al paso peatonal', esRiesgo: true },
      { id: 'letrero', x: 79, y: 24, nombre: 'Letrero en la fachada', esRiesgo: false },
      { id: 'edificio', x: 15, y: 29, nombre: 'Ventana del edificio', esRiesgo: false },
      { id: 'linea', x: 81, y: 82, nombre: 'Marca del pavimento', esRiesgo: false },
    ],
    opciones: [
      {
        id: 'ganar-vision',
        texto: 'Dejar margen, ajustar el ritmo y volver a evaluar antes de continuar.',
      },
      {
        id: 'acelerar',
        texto: 'Acelerar para atravesar el cruce antes que los demás vehículos.',
      },
      {
        id: 'desviar',
        texto: 'Cambiar de trayectoria de inmediato sin volver a observar el entorno.',
      },
    ],
    decisionRecomendadaId: 'ganar-vision',
    explicacion:
      'La camioneta limita lo que puedes ver y el cruce reúne varios movimientos. Busca información adicional y conserva espacio para decidir; no des por hecho que las otras personas te han visto.',
  },
  {
    id: 'borde',
    tipo: 'borde',
    titulo: 'Vehículos estacionados',
    contexto:
      'Circulas junto a autos estacionados. Toca las zonas que podrían requerir atención.',
    descripcionAccesible:
      'Una motocicleta pasa junto a varios autos estacionados. Una puerta está abierta, una persona aparece entre dos vehículos y hay un objeto en la calzada.',
    zonas: [
      { id: 'puerta', x: 76, y: 42, nombre: 'Puerta abierta hacia la calzada', esRiesgo: true },
      { id: 'persona', x: 82, y: 61, nombre: 'Persona entre vehículos estacionados', esRiesgo: true },
      { id: 'objeto', x: 47, y: 77, nombre: 'Objeto sobre la trayectoria', esRiesgo: true },
      { id: 'nube', x: 17, y: 23, nombre: 'Nube sobre la calle', esRiesgo: false },
      { id: 'ventana', x: 79, y: 27, nombre: 'Ventana de un edificio', esRiesgo: false },
      { id: 'poste', x: 26, y: 47, nombre: 'Poste de la acera', esRiesgo: false },
    ],
    opciones: [
      {
        id: 'dejar-espacio',
        texto: 'Mantener espacio lateral y esperar a tener una trayectoria despejada.',
      },
      {
        id: 'pasar-cerca',
        texto: 'Pasar muy cerca de los autos para salir rápido de la zona.',
      },
      {
        id: 'giro-rapido',
        texto: 'Desplazarte bruscamente hacia el lado contrario sin comprobarlo.',
      },
    ],
    decisionRecomendadaId: 'dejar-espacio',
    explicacion:
      'Una puerta, una persona u objetos en el camino pueden cambiar la situación rápidamente. Mantén margen y comprueba el espacio al que te moverías antes de cambiar de trayectoria.',
  },
  {
    id: 'trafico',
    tipo: 'trafico',
    titulo: 'Tráfico que reduce la marcha',
    contexto:
      'El tránsito delante de ti está cambiando. Identifica señales que conviene anticipar.',
    descripcionAccesible:
      'Una motocicleta se acerca a un autobús y a un automóvil que frenan. Hay una persona cerca de la calzada y una zona irregular en el pavimento.',
    zonas: [
      { id: 'frenos', x: 61, y: 47, nombre: 'Luces de freno del autobús', esRiesgo: true },
      { id: 'peaton', x: 82, y: 58, nombre: 'Persona cerca de la calzada', esRiesgo: true },
      { id: 'pavimento', x: 43, y: 78, nombre: 'Zona irregular sobre la calzada', esRiesgo: true },
      { id: 'aviso', x: 17, y: 23, nombre: 'Aviso en la acera', esRiesgo: false },
      { id: 'edificio', x: 80, y: 26, nombre: 'Fachada al fondo', esRiesgo: false },
      { id: 'linea', x: 24, y: 81, nombre: 'Marca de carril', esRiesgo: false },
    ],
    opciones: [
      {
        id: 'crear-margen',
        texto: 'Aumentar el margen, observar el entorno y ajustar la marcha con anticipación.',
      },
      {
        id: 'seguir-igual',
        texto: 'Mantener el mismo ritmo y acercarte al vehículo de adelante.',
      },
      {
        id: 'esquivar',
        texto: 'Esquivar la zona irregular de inmediato sin revisar el espacio contiguo.',
      },
    ],
    decisionRecomendadaId: 'crear-margen',
    explicacion:
      'Las luces de freno, la persona y la superficie son señales distintas que pueden coincidir. Obsérvalas por separado y elige una respuesta solo después de comprobar el espacio disponible.',
  },
];

export function calcularPuntajeEscena(escena, zonasMarcadas, decisionId) {
  const peligros = escena.zonas.filter((zona) => zona.esRiesgo);
  const detectados = peligros.filter((zona) => zonasMarcadas.includes(zona.id)).length;
  const decisionCorrecta = decisionId === escena.decisionRecomendadaId;

  return {
    detectados,
    totalPeligros: peligros.length,
    decisionCorrecta,
    puntos: detectados + (decisionCorrecta ? 1 : 0),
  };
}
