---
id: T-012
titulo: Servicio Conocimiento
estado: pendiente
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Conocimiento/**
rama: tarea/T-012-servicio-conocimiento
---

# T-012 · Servicio `Conocimiento`

## Objetivo

Un único buscador para los artículos de la base de conocimiento, que hoy están repartidos en cuatro sitios.

## Alcance

- Búsqueda por texto, servicio y tipo, con explicación de por qué sale cada artículo.
- Audiencia: un cliente solo ve los artículos aptos para clientes.
- Fuente de cada artículo.
- Votos de utilidad y registro de los casos que un artículo ha evitado.

Fuera de alcance:

- Conectar con Confluence, SharePoint o la wiki reales: los artículos se cargan de `datos/`.

## Referencia en el MVP

- `mvp/src/inteligencia.js`: `buscarKb`.
- `mvp/config/kb.json`: los 21 artículos.
- `mvp/server.js`: rutas `/api/kb`.

## Hecho cuando

- [ ] Con los artículos del MVP, propone los mismos que el MVP en los cuatro flujos.
- [ ] Un cliente no puede leer un artículo interno; hay prueba.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
