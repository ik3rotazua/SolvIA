# Diseño · identidad visual de solvIA

Cómo se ve el producto y por qué, en todas sus pantallas: la app del cliente, la consola del técnico, el panel y cualquier otra que se añada. La fuente es la guía «solvIA · Storytelling y kit visual · El Vínculo» (dirección 03). Esa guía es material creativo de trabajo, no un manual corporativo definitivo: lo que aquí se marca como **derivado** no viene de ella, se ha deducido para poder aplicarla.

Los nombres de la columna «Variable» son los del sistema de diseño. Cada implementación los define en un único sitio y las pantallas nunca escriben un color de marca a mano: usan la variable. El apartado [Dónde está aplicado](#dónde-está-aplicado) dice dónde vive en cada una.

## Idea de marca

- **Promesa:** «Tú lo cuentas una vez. Nosotros seguimos el hilo.»
- **Cierre:** «Los equipos cambian. El contexto permanece.»
- **Personalidad:** cercana, ingeniosa y resolutiva; nunca infantil.
- **Nombre:** se escribe `solvIA`, con IA en mayúsculas.

## Color

### Paleta de la guía

| Nombre | Valor | Variable | Uso |
| --- | --- | --- | --- |
| Violeta | `#7047EB` | `--marca` | Acción principal, logo, foco, enlaces activos, color de tema de la app |
| Menta | `#70E3C0` | `--menta` | Acento: banda superior, detalles sobre fondo tinta. No sirve para texto sobre claro |
| Tinta | `#202036` | `--tinta` | Texto principal, barras superiores, marco del teléfono, fondo del icono |
| Blanco cálido | `#F7F5F0` | `--fondo` | Fondo de página |

### Tonos derivados

| Variable | Valor | De dónde sale | Uso |
| --- | --- | --- | --- |
| `--marca-osc` | `#5632C9` | Violeta oscurecido | Botón principal al pasar el ratón, enlaces |
| `--marca-suave` | `#ECE6FD` | Violeta muy claro | Fondos de selección y resaltado |
| `--menta-osc` | `#0E8468` | Menta oscurecida | Texto y marcas en menta sobre claro; color del nivel 1 |
| `--menta-suave` | `#DDF7EF` | Menta muy clara | Fondo de los chips de nivel 1 |
| `--tinta-2` | `#4B4B63` | Tinta aclarada | Texto secundario |
| `--tinta-3` | `#74748C` | Tinta aclarada | Texto tenue, pies y ayudas |
| `--papel` / `--papel-2` | `#FFFFFF` / `#FBFAF7` | — | Tarjetas y su estado al pasar el ratón |
| `--linea` / `--linea-2` | `#E5E2DA` / `#EFECE5` | Blanco cálido oscurecido | Bordes y separadores |

Sobre fondo tinta (barras superiores, visor, controles de vídeo) las superficies son `#2B2B47`, `#2E2E4B`, `#383859` y `#40405F`, y los textos `#ABABC4`, `#CBCBDC` y `#D6D6E4`.

### Colores con significado

No son de marca y no se cambian con ella: dicen algo al usuario.

| Variable | Valor | Significa |
| --- | --- | --- |
| `--n1` | `#0E8468` | Nivel 1 (CAU) |
| `--n2` | `#4C51D6` | Nivel 2 |
| `--n3` | `#C2410C` | Nivel 3 |
| `--ok` | `#17895A` | Resuelto, correcto |
| `--aviso` | `#A86A12` | Atención, plazo cercano |
| `--peligro` | `#C62828` | Error, plazo vencido |
| `--info` | `#2563A8` | Información |
| `--amarillo` | `#F2C200` | Estrellas de valoración |

Cada uno tiene su variante `-suave` para el fondo del chip.

### Contraste

La guía pide contraste accesible en textos y botones.

- Texto blanco sobre violeta: 5,5:1 aproximadamente. Válido para botones y texto normal.
- Tinta sobre blanco cálido y menta sobre tinta: muy por encima de 7:1.
- Menta sobre blanco o blanco cálido: en torno a 1,5:1. **Nunca para texto ni iconos con significado**; ahí se usa `--menta-osc`.
- El color nunca es la única señal: los estados y niveles llevan siempre texto.

## Símbolo

- Solo EL VÍNCULO: dos eslabones entrelazados que siguen reconociéndose como dos formas.
- Orientación vertical, de arriba abajo, evocando una S sin llegar a ser una cinta continua.
- Sin ojos ni rasgos faciales. La referencia original los tiene; no se reproducen.
- Icono de aplicación: el vínculo sobre fondo tinta.
- Versión monocroma para tamaños pequeños, una sola tinta o cuando no hay color.

El símbolo que hay hoy en el código es una interpretación hecha a partir de estas reglas, sin el arte final: dos eslabones verticales, el de arriba en violeta y desplazado a la izquierda, el de abajo en menta y desplazado a la derecha, entrelazados sobre fondo tinta. Cuando exista el arte aprobado, lo sustituye.

## Banda de marca

La línea de 4 px que corona las pantallas (`.banda`): violeta hasta el 55 %, menta hasta el 82 % y tinta hasta el final.

## Forma y tipografía

Derivado: la guía no lo define. Se toma lo que ya usaba el MVP.

- Radios: 12 px en tarjetas (`--radio`), 8 px en botones y campos (`--radio-s`), píldora completa en chips.
- Sombras suaves, en dos alturas (`--sombra`, `--sombra-alta`).
- Tipografía del sistema (`--fuente`), sin fuentes externas; monoespaciada (`--mono`) para identificadores de caso.

## Línea de progreso

Nodos conectados que comunican avance, con los estados reales del caso:

**recibido → en análisis → escalado (si aplica) → resuelto**

Siempre acompañada del equipo responsable y de la última actualización. El nodo actual va en violeta con un halo suave del mismo color.

## Del relato a la pantalla

| Momento | En el producto |
| --- | --- |
| «Te escucho» | Bienvenida breve y campo de descripción; adjuntar evidencias sin fricción |
| «Busquemos una solución» | Artículos de conocimiento antes de escalar, sin impedir contactar con soporte |
| «Yo sigo el hilo» | Un único ticket visible, historial de interacciones y adjuntos que persisten |
| «Ya está en buenas manos» | Estado, equipo responsable y motivo de derivación comprensible |
| «Seguimos contigo» | Avisos proactivos, línea de progreso y acceso a asistencia por vídeo |
| «Resuelto» | Confirmación real del cierre y opción de validar la solución |

## Voz

Textos sugeridos por la guía:

- «¡Hola! Soy solvIA. ¿Qué necesitas resolver hoy?»
- «¿Puedes adjuntar una captura? Nos ayudará a entenderlo mejor.»
- «He encontrado una posible solución. ¿Quieres probarla?»
- «Voy a derivar tu caso al equipo adecuado. La información va contigo.»
- «Tu caso sigue avanzando. Ahora lo revisa el equipo de Seguridad.»
- «¡Resuelto! ¿Todo funciona correctamente?»

## Reglas que no se negocian

- La marca se escribe `solvIA`.
- El símbolo es solo EL VÍNCULO, sin ojos.
- Cercana e ingeniosa, nunca infantil.
- No se afirma que un caso se ha enviado, escalado o resuelto sin confirmación del sistema.
- En la demo se distingue con claridad lo desarrollado, lo simulado y lo previsto.

## Lo que queda fuera

Lo que representa herramientas ajenas (los simuladores de ticketing, las capturas de ejemplo de errores de otros sistemas) conserva sus propios colores: no es solvIA y no debe parecerlo.

## Dónde está aplicado

| Implementación | Dónde se definen las variables | Estado |
| --- | --- | --- |
| MVP (`mvp/`) | `:root` en [mvp/public/comun/base.css](mvp/public/comun/base.css) | Color, nombre y símbolo aplicados. El nombre sale de `mvp/config/organizacion.json`; el símbolo, del icono `logo` de `mvp/public/comun/nucleo.js` y de `mvp/public/comun/icono.svg` |
| Maqueta (`mockup/`) | `:root` en [mockup/src/css/base.css](mockup/src/css/base.css), con nombres en inglés (`--brand`, `--mint`, `--ink`, `--bg`). `mockup/index.html` se genera con `node mockup/build.js` | Color, nombre y símbolo aplicados. El símbolo es el icono `solvia` de `mockup/src/js/icons.js` |
| Librería `ui` del producto | — | Por construir; debe partir de este documento |
