# Tareas

El trabajo del proyecto, dividido para que varias sesiones avancen a la vez sin pisarse. Cada tarea es un archivo de esta carpeta.

Tres ideas sostienen el sistema:

1. **Una tarea se toma creando su rama.** Git no deja crear dos ramas con el mismo nombre, así que dos sesiones no pueden tomar la misma tarea. Todos los worktrees de este repositorio comparten las ramas: lo que toma una sesión lo ven las demás al instante, sin subir nada.
2. **Cada tarea es dueña de unas rutas.** Dos tareas abiertas a la vez nunca tienen rutas en común, así que sus cambios no chocan al fusionarse.
3. **Cada sesión trabaja en su propio worktree.** Nadie cambia de rama ni edita archivos en la carpeta donde trabaja otra sesión.

## Antes de empezar: ¿qué tarea puedo tomar?

Una tarea está libre cuando se cumplen las tres cosas:

- En `main`, su archivo dice `estado: pendiente`.
- No existe ninguna rama `tarea/<id>-…`.
- Todas las tareas de `depende_de` están en `estado: hecha` **en `main`**.

Ramas de tareas tomadas ahora mismo:

```powershell
git branch --list "tarea/*"
```

Estado de todas las tareas en `main`:

```powershell
git grep -h -E "^(id|estado|depende_de):" main -- "tasks/T-*.md"
```

Si la persona te ha asignado una tarea concreta, es esa. Si no, toma la libre de número más bajo que encaje con lo que te han pedido.

## Tomar una tarea

El nombre de la rama está en el campo `rama` de la tarea.

**Si todavía no tienes un worktree propio** (estás en la carpeta principal del repositorio), este comando toma la tarea y crea el worktree de una vez:

```powershell
git worktree add ..\Hackaton-tareas\T-010 -b tarea/T-010-servicio-casos main
```

**Si ya estás en un worktree propio** (por ejemplo, el que crea la aplicación de escritorio para cada sesión), renombra tu rama:

```powershell
git branch -m tarea/T-010-servicio-casos
```

En los dos casos, **si el comando falla porque la rama ya existe, la tarea es de otra sesión**. No la fuerces ni uses otro nombre: elige otra tarea.

Si tu worktree no parte del último `main`, tráetelo antes de empezar con `git merge main`.

Nada más tomarla, en tu rama:

1. Cambia `estado: pendiente` por `estado: en-curso` en el archivo de la tarea.
2. Haz un primer commit: `T-010: tomada`.

Si el repositorio tiene remoto y la persona quiere que se suban las ramas, súbela en ese momento; si no, no subas nada.

## Mientras trabajas

- **Toca solo tus rutas.** Son las del campo `rutas`, más el archivo de tu propia tarea. Nada más: ni el `README.md` de la raíz, ni `docs/`, ni la configuración compartida, salvo que estén en tus rutas.
- **Si necesitas algo fuera de tus rutas**, no lo edites. Anótalo en la sección «Necesita de otros» de tu tarea y sigue con lo que no dependa de ello. Si te bloquea del todo, pon `estado: bloqueada`, explica por qué y avisa a la persona.
- **Si descubres trabajo nuevo**, crea una subtarea en tu rama con tu mismo número: `T-010.1-…`, `T-010.2-…`. Así dos sesiones nunca inventan el mismo identificador. Usa [PLANTILLA.md](PLANTILLA.md).
- **Si una decisión abierta te afecta** ([docs/decisiones.md](../docs/decisiones.md)), pregunta. No la tomes por tu cuenta.
- **Apunta lo que vas haciendo** en la sección «Notas» de tu tarea: es lo que leerá quien la continúe si tu sesión se corta.

## Terminar

1. Comprueba los criterios de «Hecho cuando» uno a uno, y que las pruebas pasan.
2. Rellena «Resultado»: qué se ha hecho, qué no, qué no se ha podido verificar y cómo se arranca o se prueba.
3. Cambia a `estado: hecha` y haz el último commit: `T-010: hecha`.
4. Díselo a la persona, con el nombre de la rama. **No fusiones en `main` por tu cuenta.**

La tarea cuenta como hecha para las que dependen de ella cuando su rama está fusionada en `main`. Después de fusionar se borran la rama y el worktree:

```powershell
git worktree remove ..\Hackaton-tareas\T-010
```

```powershell
git branch -d tarea/T-010-servicio-casos
```

## Soltar una tarea sin terminarla

Deja en «Notas» hasta dónde has llegado y haz commit. Después hay dos caminos:

- **Para que otra sesión la continúe desde donde está:** deja la rama y díselo a la persona. Quien la continúe trabaja sobre esa misma rama.
- **Para devolverla a la cola desde cero:** la persona borra la rama. La tarea vuelve a estar libre.

Una rama `tarea/…` sin commits recientes no está libre: pregunta a la persona antes de tocarla.

## Estados

| Estado | Significa | Dónde se ve |
| --- | --- | --- |
| `pendiente` | Nadie la ha tomado | En `main`, y no hay rama |
| `en-curso` | Una sesión trabaja en ella | Hay rama `tarea/<id>-…` |
| `bloqueada` | No puede avanzar; el archivo dice por qué | En el archivo, en `main` o en su rama |
| `hecha` | Terminada | En su rama: pendiente de fusionar. En `main`: cerrada |

La rama manda sobre el archivo: mientras exista la rama, la tarea está tomada, diga lo que diga `main`.

## Formato de una tarea

Cada archivo empieza con estos campos:

| Campo | Qué es |
| --- | --- |
| `id` | Identificador: `T-010`. Las subtareas, `T-010.1` |
| `titulo` | Una línea |
| `estado` | `pendiente`, `en-curso`, `bloqueada` o `hecha` |
| `area` | `bases`, `servicio`, `aplicacion`, `calidad` o `ia` |
| `depende_de` | Tareas que tienen que estar hechas en `main` antes de empezar |
| `rutas` | Las únicas rutas que la tarea puede crear o modificar |
| `rama` | Nombre exacto de la rama con la que se toma |

## Tareas

El estado no se repite aquí para que este archivo no lo edite nadie más que quien añade tareas: se consulta con los comandos de arriba.

### Fase 0 · Bases

Dejan el terreno preparado para que el resto pueda repartirse. T-001 y T-003 registran todos los proyectos vacíos, de modo que después nadie tenga que tocar la configuración compartida.

| Tarea | Título | Depende de |
| --- | --- | --- |
| [T-001](T-001-workspace-angular.md) | Workspace de Angular 21 | — |
| [T-002](T-002-libreria-ui.md) | Librería `ui`: tema y componentes sobre PrimeNG 21 | T-001 |
| [T-003](T-003-solucion-dotnet.md) | Solución de .NET 10 y plantilla de servicio | — |
| [T-003.1](T-003.1-adaptador-bus.md) | Adaptador del bus de mensajes en `SolvIA.Shared` | T-003, T-004, T-005 |
| [T-004](T-004-entorno-local.md) | Entorno local | T-003 |
| [T-005](T-005-contratos.md) | Contratos de las API y de los eventos | — |
| [T-006](T-006-herramientas-tareas.md) | Herramientas para el tablero de tareas | — |
| [T-007](T-007-integracion-continua.md) | Integración continua | T-001, T-003 |
| [T-008](T-008-datos-iniciales.md) | Datos iniciales y de ejemplo | T-005 |
| [T-009](T-009-codigo-en-ingles.md) | Código en inglés y limpio: renombrado de lo que queda en `frontend/` y repaso de `services/` | T-002, T-003 |
| [T-009.1](T-009.1-nombres-en-docs.md) | Nombres en inglés en la documentación y en las tareas | — |

### Fase 1 · Servicios

Independientes entre sí: cada uno trabaja en su carpeta, contra los contratos.

| Tarea | Título | Depende de |
| --- | --- | --- |
| [T-010](T-010-servicio-casos.md) | Servicio `Cases` | T-003, T-005 |
| [T-011](T-011-servicio-escalado.md) | Servicio `Escalation` | T-003, T-005 |
| [T-012](T-012-servicio-conocimiento.md) | Servicio `Knowledge` | T-003, T-005 |
| [T-013](T-013-servicio-ticketing.md) | Servicio `Ticketing` | T-003, T-005 |
| [T-014](T-014-simulador-itsm.md) | Simulador de herramientas de ticketing | T-003, T-005 |
| [T-015](T-015-servicio-canales.md) | Servicio `Channels` | T-003, T-005 |
| [T-016](T-016-servicio-tiempo-real.md) | Servicio `Realtime` | T-003, T-005 |
| [T-017](T-017-servicio-evidencias.md) | Servicio `Evidence` | T-003, T-005 |
| [T-018](T-018-servicio-identidad.md) | Servicio `Identity` | T-003, T-005 |
| [T-019](T-019-servicio-analitica.md) | Servicio `Analytics` | T-003, T-005 |
| [T-020](T-020-gateway.md) | `Gateway` | T-003, T-005 |

### Fase 2 · Aplicaciones

Independientes entre sí. Trabajan contra los contratos, con respuestas simuladas mientras no esté el servicio real.

| Tarea | Título | Depende de |
| --- | --- | --- |
| [T-030](T-030-app-cliente.md) | App del cliente | T-002, T-005, T-009 |
| [T-031](T-031-consola-tecnico.md) | Consola del técnico | T-002, T-005, T-009 |
| [T-032](T-032-panel.md) | Panel | T-002, T-005, T-009 |
| [T-034](T-034-cliente-movil.md) | App del cliente en móvil, con Capacitor | T-030 |
| [T-035](T-035-cliente-escritorio.md) | App del cliente en escritorio, con Electron | T-030 |

### Fase 3 · Todo junto

| Tarea | Título | Depende de |
| --- | --- | --- |
| [T-033](T-033-pruebas-extremo-a-extremo.md) | Los cuatro flujos de extremo a extremo | T-004, T-008, servicios y aplicaciones |
| [T-040](T-040-asistente-ia.md) | Asistente de IA | Bloqueada: falta el prompt |

## Añadir tareas nuevas

- **Subtarea de una tarea en curso:** la crea su sesión, en su rama, como `T-0NN.1`.
- **Tarea nueva de primer nivel:** la añade la persona, o una sesión a la que se lo pida, directamente en `main`, con el siguiente número libre de su fase y una línea en la tabla de arriba.

Antes de añadirla, comprueba que sus `rutas` no coinciden con las de ninguna tarea que no esté hecha. Si coinciden, o las tareas se ordenan con `depende_de`, o se reparte de otra manera.
