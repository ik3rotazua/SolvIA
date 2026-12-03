---
id: T-018
titulo: Servicio Identidad
estado: bloqueada
area: servicio
depende_de: [T-003, T-005]
rutas:
  - services/Identidad/**
rama: tarea/T-018-servicio-identidad
---

# T-018 · Servicio `Identidad`

> **Bloqueada.** Falta decidir cómo se inicia sesión: proveedor, y cómo entran los clientes y los técnicos. El equipo pide Microsoft 365 y usuario con contraseña para el cliente. Ver `docs/decisiones.md`.

## Objetivo

Saber quién entra y con qué permisos, para sustituir el «elige con quién entrar» de la demo.

## Alcance

- Inicio de sesión de clientes y de técnicos según lo que se decida.
- Identidad que entienden el `Gateway` y los servicios: quién es, si es cliente o técnico, y de qué cliente o equipo.
- Modo de demo: elegir persona, activable solo en desarrollo.

## Referencia en el MVP

- `mvp/src/dominio.js`: `actorDe` y los permisos.

## Hecho cuando

- [ ] Sin identidad válida no se entra a ningún servicio.
- [ ] El modo de demo no se puede activar fuera de desarrollo.
- [ ] Las pruebas del servicio pasan.
- [ ] El servicio arranca y responde a `/salud`.
- [ ] Su `README.md` explica qué hace, cómo se arranca, qué publica y qué consume.

## Necesita de otros

Nada por ahora.

## Notas

_Sin notas todavía._

## Resultado

_Se rellena al terminar._
