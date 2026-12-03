---
id: T-002
titulo: Librería ui: tema y componentes sobre PrimeNG 21
estado: pendiente
area: bases
depende_de: [T-001]
rutas:
  - frontend/projects/ui/**
rama: tarea/T-002-libreria-ui
---

# T-002 · Librería `ui`: tema y componentes sobre PrimeNG 21

## Objetivo

Construir la capa propia de estilos y componentes sobre PrimeNG 21. Es lo único que las aplicaciones usarán para pintar interfaz.

## Alcance

- Tema: un preset de PrimeNG con los tokens de diseño de la marca (colores, tipografía, radios, espaciados), con los niveles N1, N2 y N3, los estados del caso y las prioridades.
- Componentes básicos que envuelven a los de PrimeNG con una API reducida: botón, campo de texto, área de texto, selector, casilla, interruptor, diálogo, tabla, pestañas, chip, aviso y avatar.
- Componentes de dominio: chip de estado, de prioridad, de nivel y de canal, miniatura y visor de evidencias, cuerpo de un artículo y valoración con estrellas.
- Iconos del producto.
- Regla de lint que impide importar `primeng` fuera de la librería.
- Una página de muestra dentro de la librería con todos los componentes y sus variantes.

Fuera de alcance:

- Pantallas de las aplicaciones.
- Componentes que solo usa una aplicación: se quedan en esa aplicación.

## Referencia en el MVP

- `mvp/public/comun/base.css`: paleta, niveles, estados, prioridades y componentes base.
- `mvp/public/comun/nucleo.js`: chips, avisos, diálogos, evidencias, artículo e iconos.
- `mockup/`: referencia visual anterior.

## Hecho cuando

- [ ] Cada componente tiene su prueba y aparece en la página de muestra.
- [ ] Los componentes se manejan con teclado y tienen sus etiquetas de accesibilidad.
- [ ] La regla de lint falla si una aplicación importa `primeng`.
- [ ] `frontend/projects/ui/README.md` lista los componentes y explica cómo añadir uno.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
