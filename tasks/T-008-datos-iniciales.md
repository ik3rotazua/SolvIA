---
id: T-008
titulo: Datos iniciales y de ejemplo
estado: pendiente
area: bases
depende_de: [T-005]
rutas:
  - datos/**
rama: tarea/T-008-datos-iniciales
---

# T-008 · Datos iniciales y de ejemplo

## Objetivo

Llevar la configuración de Integra y los datos de ejemplo del MVP a un formato que carguen los servicios nuevos, para que la demo siga teniendo los mismos equipos, clientes, reglas, artículos y casos.

## Alcance

- Configuración: organización, catálogo, contratos, clientes, reglas y artículos, repartida por el servicio que es dueño de cada cosa.
- Datos de ejemplo: los casos históricos y abiertos que genera la semilla del MVP.
- Formato validado contra los contratos.
- `datos/README.md`: qué hay, de quién es cada fichero y cómo se carga.

Fuera de alcance:

- El código de carga dentro de cada servicio: lo hace la tarea de cada servicio.

## Referencia en el MVP

- `mvp/config/*.json`: organización, catálogo, clientes, reglas y artículos.
- `mvp/src/semilla.js`: 40 casos históricos y 7 abiertos.

## Hecho cuando

- [ ] Los datos se validan contra los contratos de T-005.
- [ ] Clientes, técnicos, teléfonos y correos siguen siendo de ejemplo y así consta.
- [ ] No se pierde ninguna regla ni ningún artículo respecto al MVP.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
