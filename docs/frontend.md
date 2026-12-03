# Frontend

Angular 21 con PrimeNG 21, en un único workspace con varias aplicaciones y una librería de componentes propia.

## Estructura

```
frontend/
  angular.json, package.json…   configuración del workspace (tarea T-001)
  projects/
    ui/        librería: capa de estilos y componentes sobre PrimeNG (T-002)
    cliente/   app del cliente (T-030)
    tecnico/   consola del técnico (T-031)
    panel/     panel (T-032)
```

La tarea T-001 crea el workspace **con los cuatro proyectos ya registrados**, aunque vacíos. Así las tareas de cada aplicación trabajan solo dentro de su carpeta y nadie más toca `angular.json` ni `package.json`.

## La librería `ui`

Es la carpeta de componentes basados en PrimeNG. Tiene dos partes:

1. **Tema propio.** Un preset de PrimeNG con los tokens de diseño de la marca (colores, tipografía, radios, espaciados), más los estilos globales. Punto de partida: `mvp/public/comun/base.css`, que ya define la paleta, los niveles (N1, N2, N3), los estados y las prioridades.
2. **Componentes propios.** Envuelven a los de PrimeNG y fijan cómo se usan aquí. Dos tipos:
   - **Básicos:** botón, campo, selector, diálogo, tabla, aviso, chip… Una API más pequeña que la de PrimeNG, con las variantes que usa el producto y ninguna más.
   - **De dominio:** los que el MVP ya tiene en `mvp/public/comun/nucleo.js`: chip de estado, de prioridad, de nivel y de canal, miniatura y visor de evidencias, cuerpo de un artículo, valoración con estrellas.

### Reglas

- **Las aplicaciones no importan nada de `primeng`.** Solo de la librería `ui`. Si falta un componente, se añade a `ui`. Una regla de lint lo comprueba (parte de T-002).
- **Los estilos de marca viven en `ui`.** Una aplicación no redefine colores ni tipografías; como mucho, la maquetación de sus propias pantallas.
- **Sin estilos sobre las clases internas de PrimeNG** fuera de `ui`. Si hay que ajustar un componente, se hace en el tema o en el envoltorio.
- **Accesibilidad:** cada componente se entrega navegable con teclado y con sus etiquetas. El MVP ya lo cuida (`aria-label`, `role`, foco al abrir un diálogo).

## Convenciones de Angular

- Componentes independientes (*standalone*), señales para el estado y detección de cambios `OnPush`.
- Sintaxis de control de flujo de las plantillas (`@if`, `@for`).
- Rutas con carga diferida por pantalla.
- Acceso a datos en servicios por recurso (`CasosApi`, `ConocimientoApi`…), generados o escritos a partir de `contracts/`.
- Prefijo de los selectores: propuesto `ig-` (ver [decisiones.md](decisiones.md)).

Las opciones exactas del andamiaje (ejecutor de pruebas, constructor, modo sin zonas) se fijan en T-001 con la documentación de Angular 21 delante, y se anotan aquí.

## Cómo trabaja cada aplicación sin esperar al backend

Cada aplicación se desarrolla contra los contratos de `contracts/`, con respuestas simuladas mientras el servicio real no exista. Cuando el `Gateway` esté disponible, se cambia la dirección y nada más.

## Qué tiene que hacer cada pantalla

La referencia es el MVP: la pantalla nueva hace lo mismo que la antigua. Cada tarea de aplicación enlaza los archivos concretos. El texto de la interfaz se escribe en frases normales, sin mayúsculas de título y sin jerga.
