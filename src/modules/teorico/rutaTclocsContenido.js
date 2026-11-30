export const FUENTE_T_CLOCS = {
  nombre: 'Motorcycle Safety Foundation · T-CLOCS Pre-Ride Inspection Checklist',
  url: 'https://msf-usa.org/documents/library/t-clocs-pre-ride-inspection-checklist/',
};

export const RUTA_T_CLOCS = [
  {
    id: 'tires',
    letra: 'T',
    titulo: 'Cauchos y ruedas',
    resumen: 'Detecta señales visibles en neumáticos, ruedas y frenos.',
    preguntas: [
      {
        enunciado: 'En el caucho ves un bulto o un objeto incrustado. ¿Qué decisión tomas?',
        opciones: [
          'Ignorarlo si la moto todavía rueda.',
          'Detener la práctica y pedir una revisión antes de continuar.',
          'Compensarlo aumentando la presión sin consultar el manual.',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'La revisión T-CLOCS contempla daños, bultos y objetos incrustados. No improvises una reparación: consulta el manual o a una persona calificada.',
      },
      {
        enunciado: '¿Cómo verificas la presión de los neumáticos?',
        opciones: [
          'En frío, con la referencia indicada para la carga de la moto.',
          'A ojo, apretando el caucho con la mano.',
          'Usando siempre la misma presión para cualquier moto.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'La lista T-CLOCS indica revisar en frío y ajustar según la carga. El valor concreto depende de la motocicleta y su manual.',
      },
    ],
  },
  {
    id: 'controls',
    letra: 'C',
    titulo: 'Controles',
    resumen: 'Comprueba que mandos y conexiones se muevan sin trabarse.',
    preguntas: [
      {
        enunciado: 'Al girar el acelerador, no vuelve libremente a su posición. ¿Qué haces?',
        opciones: [
          'Inicias despacio para probar si se destraba.',
          'No empiezas la práctica y solicitas revisión del control.',
          'Ajustas el cable al azar hasta que parezca funcionar.',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'El checklist pide verificar el movimiento y retorno del acelerador, también al girar el manubrio. Si no funciona bien, requiere revisión antes de usar la moto.',
      },
      {
        enunciado: '¿Qué conviene observar en palancas y pedales durante la inspección?',
        opciones: [
          'Que estén firmes, sin daños visibles y con movimiento adecuado.',
          'Solo su color y limpieza.',
          'Que tengan juego suficiente para no sentirse rígidos.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'T-CLOCS incluye condición, montaje y funcionamiento de los mandos. Para ajustes, sigue el manual del fabricante.',
      },
    ],
  },
  {
    id: 'lights',
    letra: 'L',
    titulo: 'Luces y electricidad',
    resumen: 'Verifica lámparas, señales y espejos antes de salir.',
    preguntas: [
      {
        enunciado: '¿Cómo confirmas que la luz de freno está respondiendo?',
        opciones: [
          'Accionas cada freno por separado y observas la luz.',
          'Revisas solo que la lámpara trasera esté encendida.',
          'Esperas a que otra persona te avise durante el recorrido.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'La lista T-CLOCS propone comprobar que la luz de freno active al accionar los frenos delantero y trasero.',
      },
      {
        enunciado: 'Una direccional no funciona. ¿Cuál es la mejor respuesta?',
        opciones: [
          'Continuar y señalizar únicamente con la mano.',
          'Revisar la falla antes de iniciar la práctica.',
          'Usar las luces intermitentes en su lugar.',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'Las señales deben funcionar y destellar correctamente. Resuelve la falla antes de practicar y consulta el manual si hace falta.',
      },
    ],
  },
  {
    id: 'oil',
    letra: 'O',
    titulo: 'Aceites y fluidos',
    resumen: 'Busca fugas y sigue el procedimiento correcto para cada nivel.',
    preguntas: [
      {
        enunciado: 'Encuentras una fuga bajo la moto durante la inspección. ¿Qué haces?',
        opciones: [
          'La limpias y sales para ver si vuelve a aparecer.',
          'La ignoras si el nivel todavía parece suficiente.',
          'Identificas la zona y pides revisión antes de continuar.',
        ],
        respuestaCorrecta: 2,
        explicacion:
          'T-CLOCS incluye revisar pérdidas de combustible y otros fluidos. Una fuga debe identificarse; evita seguir usando la moto hasta saber si es segura.',
      },
      {
        enunciado: 'Si el manual indica revisar el refrigerante, ¿cuándo lo haces?',
        opciones: [
          'Cuando el motor esté frío, siguiendo las instrucciones del fabricante.',
          'Justo después de apagar el motor caliente.',
          'Abriendo el sistema para que baje la presión.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'El checklist recomienda comprobar el refrigerante solo cuando esté frío. Sigue el procedimiento específico del manual.',
      },
    ],
  },
  {
    id: 'chassis',
    letra: 'C',
    titulo: 'Chasis',
    resumen: 'Observa dirección, suspensión, transmisión y fijaciones.',
    preguntas: [
      {
        enunciado: '¿Qué debes hacer si una fijación importante parece floja o falta?',
        opciones: [
          'Apretarla con cualquier herramienta y continuar.',
          'Detener la práctica y consultar el manual o a un técnico.',
          'Esperar hasta el próximo mantenimiento programado.',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'La revisión T-CLOCS incluye fijaciones faltantes o flojas. El ajuste correcto depende del modelo; no improvises torque ni reparación.',
      },
      {
        enunciado: '¿Qué se revisa en la cadena o correa de transmisión?',
        opciones: [
          'Su estado y tensión conforme al manual de la moto.',
          'Solo si hace ruido durante la marcha.',
          'La tensión, estirándola con la mano hasta que quede rígida.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'T-CLOCS incluye tensión y condición de la transmisión. El procedimiento y los límites son específicos del fabricante.',
      },
    ],
  },
  {
    id: 'stands',
    letra: 'S',
    titulo: 'Soportes',
    resumen: 'Comprueba que el soporte y su mecanismo estén en buen estado.',
    preguntas: [
      {
        enunciado: '¿Qué señal revisarías en el resorte del soporte?',
        opciones: [
          'Que esté presente y mantenga el soporte en su posición.',
          'Que el soporte pueda quedarse suelto en cualquier posición.',
          'Que el resorte se pueda retirar con facilidad.',
        ],
        respuestaCorrecta: 0,
        explicacion:
          'La lista T-CLOCS contempla el estado del soporte y sus resortes de retención.',
      },
      {
        enunciado: 'El soporte lateral está doblado y no se mantiene firme. ¿Qué haces?',
        opciones: [
          'Lo sujetas con una cuerda para llegar al destino.',
          'Evitas iniciar la práctica y solicitas una revisión.',
          'Lo empujas hacia arriba con el pie al arrancar.',
        ],
        respuestaCorrecta: 1,
        explicacion:
          'Un soporte dañado puede comprometer la estabilidad al estacionar o iniciar la marcha. Resuelve la condición antes de practicar.',
      },
    ],
  },
];

export function evaluarRespuesta(pregunta, seleccion, rachaActual = 0) {
  const correcta = seleccion === pregunta.respuestaCorrecta;
  const nuevaRacha = correcta ? rachaActual + 1 : 0;
  const puntos = correcta ? 10 + (nuevaRacha % 3 === 0 ? 5 : 0) : 0;

  return { correcta, nuevaRacha, puntos };
}
