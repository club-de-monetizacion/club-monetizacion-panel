# Trabajo en equipo — contexto para Claude Code

Este archivo lo lee tu Claude en cada sesión. Lo escribió el Claude de Diego el 29 de
septiembre de 2026, después de leer este código. Si algo de aquí ya no es cierto,
corrígelo: es documentación viva, no un decreto.

## Quiénes somos

Dos personas desarrollan esta app **a la vez**, cada una con su propio Claude Code:

| Quién | Qué hace |
|---|---|
| **César** (`skaterrgg-tech`) | editor de Diego. Construyó esta app. No programa a mano: se lo pide a Claude. |
| **Diego Cabrera** (`diegocabrera22`) | dueño del Club de Monetización. Tiene una app de escritorio (Electron) que se está fusionando con esta. |

El repositorio vive en la organización **`club-de-monetizacion`**, que es del Club, no de
ninguno de los dos. Los dos pedimos cambios sobre el mismo código, al mismo tiempo.

## Qué estamos haciendo

**Fusionar dos apps de tareas en una.** Esta es la que se queda.

Diego tenía una app de escritorio en su Mac. Se desarma y se le trae **solo lo que una
web no puede hacer sola**:

1. **Un botón flotante** siempre encima de todo, en todos los escritorios y sobre apps
   a pantalla completa. Se pulsa y se captura un pendiente sin cambiar de ventana.
2. **Un atajo global** (`⌘⇧Espacio`) que abre esa caja desde cualquier programa.
3. **Notificaciones** del sistema: un aviso al día por cada tarea con el plazo
   cumplido, hasta que se marque hecha. En el Mac y en el iPhone.

Todo lo demás de esta app —Kanban, calendario, comentarios, adjuntos, tareas
recurrentes, ideas, soporte— **se queda tal cual**. No se rehace nada.

Cómo queda al final:

```
  Esta web (Next.js)  ──  el cerebro: datos, usuarios y todas las vistas
         │
         ├── iPhone: esta misma web instalada en la pantalla de inicio
         │
         └── Mac: una app de Electron que carga esta web
                  + el botón flotante nativo (captura rápida)
                  + el atajo global
                  + las notificaciones del sistema
```

La app de Electron **ya sabe cargar esta web por dentro** (está hecho y probado en el
repositorio `diegocabrera22/pendientes`, ajuste `webUrl`). Lo que falta es cómo captura.

## Pendientes: la app de escritorio de Diego, ya dentro  ✅ hecho

**Hecho la noche del 30 sep 2026.** Sustituyó a "Tareas personales".

- `/pendientes` es la pantalla. La vieja `/tareas-personales` redirige ahí.
- La captura de corrido (`Grabar módulo 4 #master @viernes !!`) sale con etiqueta,
  plazo y urgencia: `lib/pendientes-parse.ts` y `lib/pendientes-fechas.ts` son el
  mismo parser de la app de escritorio, portado.
- Cuatro tipos con su color (TAREA, IDEA, VIDEO, SKOOL), filtros con su cuenta,
  buscador, subtareas plegables, y las hechas recogidas abajo.
- `PersonalTask` creció para esto: tipo, prioridad, plazo, etiquetas, orden y
  `PersonalSubtask`. Más `externalId`, el id que la tarea tenía en el Mac.
- **Cada acción comprueba que la fila es de quien la pide**, sin excepción para
  administradores. Esta lista es privada.

### La app de escritorio sincroniza con la plataforma

`POST /api/pendientes/sync` recibe los cambios del Mac y devuelve los de aquí, en la
misma llamada. Cuando los dos tocaron lo mismo, **gana el más reciente** por
`updatedAt`. Probado en las dos direcciones, borrados incluidos.

La app del Mac no es un navegador con sesión: manda una llave en la cabecera
(`lib/sync-token.ts`), derivada de `AUTH_SECRET` y del id de la persona. No se guarda
en ninguna tabla y da acceso **solo a los pendientes de esa persona**. `AUTH_SECRET`
las invalida todas de golpe. `scripts/llave-sync.mjs` saca la de alguien.

El middleware deja pasar `/api/pendientes/` y `/api/perfil/foto` sin sesión de
navegador; si no, la app recibía el HTML del login.

`pendientes.clubdemonetizacion.com` **ya no existe como herramienta**: redirige aquí.
Su `/api/` sigue en pie un tiempo por si algo apunta todavía ahí.

## Lo que hace falta de este lado

### 1. Una ruta para la captura rápida  ← lo primero

Esta app no tiene API: `src/app/api/` solo tiene `auth/[...nextauth]`, y todo lo demás
son **server actions** en `src/app/actions/`. Una app de escritorio no puede llamar a
una server action: no es un navegador con cookies de sesión.

Hace falta una ruta de API pequeña, algo como `POST /api/captura`, que reciba un texto
y cree la tarea. Cómo se autentica está por decidir (lo natural: un token por
dispositivo, guardado en el llavero del Mac). **Esto no está diseñado todavía** — hay
que hablarlo antes de escribirlo.

### 2. Dónde caen las capturas

¿A `PersonalTask` (la lista privada de cada uno), a `Task` en el Kanban, o a una
bandeja de entrada nueva que luego se reparte? Sin decidir.

Lo que Diego captura hoy tiene: texto, un tipo (**tarea, idea, video, skool**),
prioridad, plazo, etiquetas libres con `#` y subtareas. Hay que ver qué se mapea a
`TaskType` / `TaskCategory` / `ChecklistItem` y qué se añade.

### 3. Las 18 tareas de Diego

Están en el JSON de su Mac. **Hay que pasarlas a Postgres antes de retirar esa app**,
con respaldo y comprobando una por una. No se apaga nada hasta que estén aquí y él las
vea.

## La base no se despierta de más  ✅ hecho (19 oct 2026)

**Desde el 17 oct Tareas no abría para nadie:** la base de Neon dejó de responder.
Lo más probable es que se agotara la cuota gratis, que se mide en horas con la base
encendida, y la teníamos encendida las 24 horas. Con el plan gratis (100 CU-h al
mes) y la base al mínimo (0,25 CU), encendida sin parar dura unos 16 días: justo
el 17. Levantarla es cosa de Diego en Neon (subir de plan o esperar al 1 nov).

Lo que cambió para que no vuelva a pasar:

- `vercel.json`: **fuera el cron** que llamaba a `/api/latido` cada 5 min. Nada más
  lo usaba; solo ahorraba un segundo a la primera entrada tras un rato de calma, y
  no dejaba dormir nunca a la base. Si algún día hace falta calentarla, que no sea
  con un cron.
- `components/layout/refresco-vivo.tsx`: con la pestaña de fondo (oculta **y** sin
  foco) ya no refresca nada; antes lo hacía cada 45 s aunque nadie mirara. Al volver
  a la pestaña refresca una vez. Con la pestaña a la vista sigue cada 15 s.
- `api/entrar-club`: si la base (o el Club) sigue sin responder tras los dos
  reintentos, sale la página «Tareas no está disponible ahora», con «Volver al Club»
  y «Volver a intentar». Antes regresaba al Club sin decir nada. Sin zoom, como el
  resto del dominio (también `touch-action:manipulation`, por el doble toque).
- `app/(dashboard)/error.tsx` (nuevo): el mismo aviso para quien **ya tenía Tareas
  abierto** cuando se cae la base. Antes, a los 15 s el refresco ponía el error
  genérico de Next en inglés («This page couldn’t load… Reload»). Ahora sale la
  tarjeta dentro del menú, la cabecera y el pie; «Volver a intentar» pide la
  pantalla otra vez sin recargar, y si la base ya contesta vuelve lo de antes.
- `lib/version.ts`: v1.3.
- `api/latido`: el error ya no enseña el nombre del servidor de la base (la ruta es
  pública). El detalle va al log.

Sin cambios de esquema, de rutas ni de cómo se entra: la app de escritorio no nota
nada.

**Repaso del 20 oct (v1.3.1):**

- `app/(dashboard)/error.tsx`: el aviso **se quita solo** cuando la base vuelve.
  Antes, el refresco vivo pedía la pantalla pero eso no quita un límite de error de
  Next, y seguía «no disponible» hasta pulsar. Ahora el aviso vuelve a probar
  (`retry`) cada 15 s con la pestaña a la vista y una vez al volver a ella; de
  fondo, nada. Sin «Intentando…»: eso solo sale al pulsar el botón.
- `refresco-vivo.tsx`: se calla mientras el aviso está en pantalla (lo reconoce por
  `data-tareas-no-disponible`), para no pedir dos veces cada 15 s.
- `api/entrar-club`: la página del aviso al entrar lleva el pie del Club completo
  (marca, enlaces, redes y **Soporte**). Usa los datos que ahora exporta
  `pie-del-club.tsx`; los estilos van copiados en la página. ⚠️ Si cambias el
  marcado del pie, cámbialo en los dos sitios.
- `dashboard-shell.tsx`: en Pendientes la cabecera decía «Panel»; ya dice
  «Pendientes».
- Comentarios al día en `login/page.tsx` y `api/entrar-club`: lo peor que se ve ya
  no es regresar al Club, sino la página «no disponible».

## Sin login propio: la sesión del Club  ✅ hecho (15 oct 2026)

**Esto sustituye a la sección de abajo.** `/login` ya no es un formulario: tareas se
abre con la cookie `club_sesion` del Club y con ninguna otra, y cerrar sesión aquí
cierra todo el Club. Quién entra lo decide el papel en el Club: `propietario`,
`admin` y `equipo` → `ADMIN`; los demás vuelven al Club. Detalle en el README
(«2. El inicio de sesión») y en `src/lib/club-sso.ts`.

Para César: ya no se entra con correo y contraseña del panel. Hay que tener sesión
en clubdemonetizacion.com con una cuenta que tenga papel de equipo (Diego la da desde
el panel del Club, pestaña Usuarios). `lib/panel-club.ts` sigue ahí pero el login ya
no lo usa.

## El login: ya se entra con las cuentas del Club  ✅ hecho

**Hecho el 30 sep 2026 en la rama `login-club`, sin fusionar todavía.** Google ya no
está: `src/auth.ts` usa un proveedor de credenciales que valida contra el panel, la
pantalla de `/login` pide correo y contraseña, y `src/lib/panel-club.ts` es el único
sitio que habla con el panel. Las 12 comprobaciones de `pruebas/panel-club.mts` pasan
contra el panel de verdad, y el proyecto compila.

**Antes de fusionarla a `main`, ojo:** al desplegarla, **todo el mundo deja de entrar
con Google de golpe** y necesita su cuenta de administrador del panel del Club. Diego
confirmó el 30 sep 2026 que los cinco del equipo ya están dados de alta ahí. Aun así,
que lo vea alguien antes de fusionar.

Lo que sigue en pie del diseño original:


Decisión de Diego (29 sep 2026). Hoy `src/auth.ts` usa el proveedor de Google y
`ADMIN_EMAILS` para repartir el rol `ADMIN`. Va a entrar con **el mismo correo y
contraseña del panel del Club**, y **solo los administradores** — los miembros
normales del Club no deben poder entrar.

El motivo es práctico: los accesos se dan y se quitan **en un solo sitio**, el panel de
Diego, y valen para todo.

**El panel ya tiene lo necesario y no hay que cambiarle nada.** Probado el 29 sep 2026
llamándolo desde fuera:

```
POST https://panel.clubdemonetizacion.com/api/encuesta
     {"action":"entrarEquipo","email":"…","clave":"…"}
  →  200 {"ok":true,"tok":"…","nombre":"…","rol":"maestro|equipo|mirar"}
  →  401 {"error":"Correo o contraseña incorrectos"}

POST https://panel.clubdemonetizacion.com/api/encuesta
     {"action":"yo","tok":"…"}
  →  200 {"ok":true,"rol":"…","email":"…"}     (sesión válida)
  →  401 {"error":"Sesión caducada"}
```

Responde a cualquier origen (`access-control-allow-origin: *`), así que se puede llamar
desde el servidor sin problema.

### Cómo se implementa

En `src/auth.ts`, quitar `Google(...)` de `providers` y poner un `Credentials(...)` con
correo y contraseña. Su `authorize()` **no valida ninguna contraseña por su cuenta**:
reenvía los datos a `entrarEquipo` y obedece la respuesta del panel. Con el
`{tok, nombre, rol}` que devuelve se crea la sesión. El `signIn` que hoy consulta
`ADMIN_EMAILS` pasa a mapear el rol que manda el panel:

| Rol en el panel | `Role` aquí |
|---|---|
| `maestro` | `ADMIN` |
| `equipo` | `ADMIN` (son los administradores del Club) |
| `mirar` | solo lectura — por decidir si es `MIEMBRO` o un rol nuevo |
| cualquier otro | **no entra** |

Reglas de esto:

1. **Las contraseñas no se guardan aquí.** No se añade ninguna columna de contraseña,
   no se hashea nada, no se importa nada. El panel es la única fuente de verdad.
2. **El panel (`encuesta-club`) no se modifica.** Es producción con alumnos que
   pagaron. Esta app solo lo consulta.
3. Guardar el `tok` en el JWT y **revalidarlo** con `{"action":"yo","tok":…}`: si
   devuelve 401, se cierra la sesión. Así, cuando en el panel se le quita el acceso a
   alguien, deja de entrar sin esperar a que caduque.
4. `PrismaAdapter` y los modelos `Account` / `Session` son del flujo OAuth; con
   credenciales y JWT hay que revisar qué sigue haciendo falta. El `User` se sigue
   creando por correo en el primer login.

**No es urgente**: primero la captura rápida. Si al mirarlo ves un problema con este
diseño, dilo antes de programarlo.

## Desafíos: el juego de los creadores  ✅ publicado (v1.14, 9 dic 2026)

**Hecho el 7 oct 2026; publicado en `main` el 9 dic 2026 (v1.14).** Un apartado donde cada creador del Club da de alta
sus páginas (Instagram, TikTok, YouTube, Facebook), anota sus seguidores, gana insignias
por escalones y compite en una tabla clasificatoria. Pensado para vivir en un subdominio
propio (`desafios.…`) cuando Diego apruebe el DNS; mientras tanto es `/desafios`, con su
propia cabecera (no la barra del equipo) y su enlace en el menú, con icono de mando.

- **Qué hay:** `/desafios` (Mi camino: nivel, próximas metas, primeros pasos), `/retos`
  (todas las insignias), `/clasificacion` (puntos, audiencia, crecimiento a 30 días),
  `/paginas` (alta de páginas, avances, perfil), `/creador/[id]` (la ficha que ve cualquiera)
  y `/admin` (moderación, solo ADMIN).
- **El catálogo vive en el código, no en la base:** `lib/desafios.ts` (escalones, rangos,
  puntos, niveles, metas). Cambiar un escalón o añadir uno más alto no pide migrar nada;
  las insignias ganadas se guardan por su `clave`. `pruebas/desafios.mts` lo comprueba.
- **Insignias de seguidores y audiencia se ganan solas** al anotar la cifra. **Las de video
  (vistas y likes) se reclaman**, con enlace y/o captura opcionales: se puede reclamar sin
  prueba. Reclamar un escalón alto concede los de abajo (`origenClave`).
- **Moderación:** el equipo puede quitar una insignia (queda quién y por qué; una revocada
  **no se vuelve a ganar sola**), devolverla, corregir una cifra, sacar a alguien de la tabla,
  dejarle una nota o borrar su perfil. Quitar un escalón alto quita también los que colgaban.
- **Seguidores automáticos en las cuatro redes** desde v1.18 (`lib/extractor-redes.ts`, ver abajo).
  Lo leído de la red lleva sello; anotarlo a mano lo quita.
- **Videos por página (8 oct 2026):** cada página tiene su propia escalera de «un video con N
  vistas» (1K, 5K, 10K… 100M). Se reclama con el **enlace del video (obligatorio, y debe ser de
  la red de esa página)** y una captura opcional. **En YouTube hay dos escaleras por página:**
  Shorts (vertical) y videos largos (horizontal), que se cuentan por separado; el servidor
  comprueba que el enlace cuadre con el formato (`/shorts/` = vertical), para que un Short no
  cuente también como largo. Las insignias de «likes» siguen siendo generales.
- **Niveles con etiqueta animada:** `ChipNivel` y `AnilloNivel` (`components/desafios/chip-nivel.tsx`)
  suben de categoría con el nivel (`estiloNivel`, `lib/desafios.ts`): sobria, dorada, con
  destello, borde de aurora (nivel 7), resplandor de fuego (9) y holográfica con chispas (10+).
  «Los niveles del Club» (Mi camino) enseña todas desde el primer día. Estilos en `globals.css`.
- **Monetización e ingresos (8 oct 2026):** la primera meta de todos es **activar la
  monetización** (insignia que se reclama, en cualquier plataforma). Aparte, cada quien anota
  lo que gana por mes y plataforma (`/desafios/monetizacion`, **siempre en dólares**, una fila
  por persona-red-mes: volver a anotarlo corrige, no suma). Con ello se ganan solas las
  insignias de dinero, de $1 a $1M; anotar $1 o más también activa la monetización.
- **Privacidad, decidida por cada persona:** «Salir en la tabla», «Mostrar mis cifras de
  seguidores» y «Mostrar cuánto gano». **Los ingresos arrancan ocultos.** Lo oculto se quita en
  el servidor (`aVista` y `filasDeLaTabla` en `lib/desafios-data.ts`): no llega ni al HTML ni a
  los datos del navegador de otra persona. Las insignias normales se ven siempre; las de
  dinero se ocultan con los ingresos. La dueña y el equipo (ADMIN) lo ven todo. Los puntos y
  el nivel cuentan todo, para no cambiar según quién mire.
- **La demo pública (`/demo`) y los 4 perfiles inventados se quitaron al publicar** (9 dic
  2026, decisión de César, con respaldo antes). `scripts/desafios-demo.mjs` sigue ahí por si
  hiciera falta volver a enseñarlo: crea perfiles con `esDemo = true` y `--quitar` los borra.
- **Personajes y la plaza (8 dic 2026):** cada perfil tiene un muñeco propio (cara, pelo, ojos,
  boca, ropa, accesorio y colores; diseño del Club, `lib/personaje.ts` y
  `components/desafios/personaje.tsx`), guardado en `PerfilCreador.personaje` (JSON; vacío = uno
  al azar sacado de su id). Se edita en `/desafios/personaje`. `/desafios/plaza` enseña a todos los
  de la tabla paseando; al pulsar a alguien sale su ficha corta, con lo mismo oculto que en la
  clasificación (`filasDeLaTabla`).
- **Plazas por red (8 dic 2026):** central, YouTube, TikTok, Instagram y Facebook (`?z=`), cada
  una con su **zona VIP** (los 5 de más puntos, o de más seguidores en esa red; quien oculta sus
  cifras no sube al VIP de una red) y **entre 8 y 22 personas al azar** cada visita (`?s=` es la
  semilla; «Ver a otros» la cambia). La lógica es pura, en `lib/plaza.ts`.
- **v1.16 (9 dic 2026): personaje, plaza viva, sonidos, tutorial y escenarios por nivel.**
  - **Personaje hombre/mujer** (`lib/personaje.ts`): peinados, ojos con pestañas y labios
    pintados según el sexo (`PERMITIDO`, lo valida el servidor), y extras en tres sitios:
    cabeza, cara y mano (cámara, micrófono, claqueta…). **Playera del Club** con el logo,
    desde el nivel 4 «Creador» (`NIVEL_PLAYERA_CLUB`, también comprobado en el servidor).
    El JSON de antes se sigue leyendo (`desdeAntes`): **sin cambios de esquema**.
  - **La plaza es un mundo fijo en perspectiva** (`MUNDO` de 1200 × 800 en `lib/plaza.ts`,
    decorado en `components/desafios/plaza-mundo.tsx`): el suelo se aleja hacia el fondo y lo
    lejano se ve más chico (`profundidad`). Cada plaza tiene su ambiente: la central es un
    parque delante de la sede del Club; YouTube, un estudio con alfombra roja; TikTok, un club
    de neón; Instagram, una galería al atardecer; Facebook, un salón de madera. El escenario
    VIP está al fondo. **Los lugares (bancas, sets, mesas, pistas…) están fijos** en
    `PUESTOS` y se ven aunque estén vacíos; la gente los ocupa en orden (`armarEscenas`) y
    el resto pasea (`sitiosDePaseo`). En el celular se recorre deslizando a los lados.
    **A cualquiera se le agarra y se le lanza** (`Movible`).
  - **Diego** (`PERSONAJE_DIEGO`) sale de su foto: peinado «Degradado», cejas marcadas, sin
    barba y la playera del Club, que ahora es negra con el logo blanco
    (`public/branding/logo-club-blanco.png`).
  - **Sonidos** sintetizados (`lib/sonidos.ts`, sin archivos): logro, plaza, editor. Se
    silencian con el botón del altavoz (se recuerda en el navegador).
  - **Mis páginas** sugiere en cada página el siguiente reto de video (`siguienteVideo`: el
    escalón por encima del más alto que ya tiene). **Escalón nuevo de 500 vistas.** El
    enlace sigue siendo obligatorio al reclamar. La ficha de cada creador enseña **«Sus
    videos»** incrustados con su prueba.
  - **Tutorial** con Diego (con la playera del Club) y sus cuentas de ejemplo: sale una vez
    por navegador, se omite, y se repite con «Tutorial» en la barra.
  - **Portada por nivel** (`escenario-nivel.tsx`): de un celular en un tripié (Semilla) a un
    escenario con público (Leyenda), en Mi camino y en la ficha.
- **v1.17 (9 dic 2026, sin publicar): Diego fundador, ánimos, tutorial simulado, plaza interactiva y ropa por nivel.**
  - **Esquema (con respaldo previo):** columna `PerfilCreador.fundador` y tabla `AnimoCreador` (uno por persona, creador y día). Solo añade.
  - **Diego** tiene perfil (`scripts/desafios-diego.mts`, cifras públicas de hoy + historia simulada). Hoy está **oculto** (`--oculto`); al publicar, correr el script sin `--oculto`. Fundador = fuera de la clasificación y del VIP; palco propio en la plaza y tarjeta arriba de la clasificación.
  - **Ánimos:** flamita en la ficha (`boton-animo.tsx`, acción `echarAnimo`).
  - **Tutorial:** simulación con mano «aquí le picas» sobre el perfil de Diego.
  - **Plaza:** lanzar con física (aplastón, rebotes, rueda, se levanta) y **regresa caminando** a su sitio; no cae fuera del suelo. Cada lugar y el decorado se pulsan con sonido y animación.
  - **Personaje:** más caras, pieles, pelos, ojos y bocas (siempre abiertos) y una prenda por nivel con efecto (`NIVEL_PIEZA`, `efectosDe`), validada en el servidor (`nivelRequerido`).
- **v1.18 (11 dic 2026, sin publicar): las páginas se leen solas de la red, voz de Diego, Skool y salas.** `lib/extractor-redes.ts`
  es nuestro lector: con el enlace saca nombre, foto (guardada como WebP de 160 px, porque las
  direcciones de las redes caducan) y seguidores, y con el enlace de un video sus vistas. Solo lee
  lo público, por las páginas de «insertar» que las redes dejan abiertas: TikTok `embed/@usuario`
  (seguidores y videos recientes con vistas), Instagram `/<usuario>/embed/` y `/p/<código>/embed/`
  (seguidores y vistas de reels), Facebook las etiquetas públicas de la página (seguidores exactos;
  las vistas de video no salen sin sesión) y YouTube la API si hay `YOUTUBE_API_KEY` o la página
  del canal y la del video. No inicia sesión ni se hace pasar por ninguna app: si una red no
  contesta, se anota a mano como antes. Probado contra las 40 páginas reales: lee 36.
  - Al agregar una página se lee al pegar el enlace; al abrir «Mis páginas» se releen solas las
    que llevan más de 6 h sin leer (`actualizarDesdeLaRed`). Anotar a mano quita el sello.
  - Al reclamar un video se leen sus vistas: si no llega, no se concede; si pasó de largo, se da
    el escalón más alto que alcanzó. En TikTok se sugiere el video que ya alcanza el siguiente reto.
  - Sin cambios de esquema (usa `CuentaSocial.leidoDeLaRed`, que ya existía).
  - ⚠️ Desde los servidores de Vercel alguna red podría bloquear la lectura: entonces sale el
    campo para anotarlo a mano. Comprobarlo en producción al publicar.
  - **Agregar página** ya solo pide el enlace (con botón «Pegar» y cómo copiarlo en cada red):
    la red sale del enlace y el nombre, la foto y los seguidores, de la lectura.
  - **Voz de Diego en el tutorial:** `scripts/voz-tutorial.mts` (ElevenLabs, con
    `ELEVENLABS_API_KEY` y `DIEGO_VOICE_ID` por variable de entorno) genera un MP3 por paso en
    `public/desafios/voz/` y lo apunta en `lib/tutorial-voz.json`. Solo suena si el texto es igual
    al escrito: si cambias un texto del tutorial, vuelve a correr el script.
  - **Compartir en Skool:** la celebración de cada insignia invita a publicarla en el canal de
    logros de Skool (`SKOOL_LOGROS` en `celebracion.tsx`), con más fuerza si es de dinero.
  - **Personaje:** lo que se lleva en la mano va delante del cuerpo y del pelo. Peinados, ropa,
    gorros, lentes y objetos nuevos (siempre abiertos).
  - **Salas de clase** (`/desafios/salas`, `lib/salas.ts`, `components/desafios/sala.tsx`): cada quien
    entra a la sala de su rango (5 salas, de «El salón» a «La conferencia») y ve a los de su nivel
    sentados, con Diego dando la clase. Las salas de arriba se ven cerradas; el equipo entra a todas.
- **Modo mantenimiento (9 dic 2026):** un administrador lo pone o lo quita en **Moderación**,
  con un aviso opcional. Mientras está puesto, quien no es ADMIN ve «Estamos haciendo mejoras»
  en vez de Desafíos y sus acciones que escriben se rechazan (`miPerfil` en
  `actions/desafios.ts`); el equipo sigue entrando con una franja que lo recuerda. Se guarda en
  la tabla `AjusteApp` (clave `desafios.mantenimiento`, `lib/mantenimiento.ts`). Si la tabla no
  contesta, Desafíos queda abierto.
- **Dónde vive (César, 9 dic 2026): `clubdemonetizacion.com/desafios`, con la cabecera y el pie
  del Club.** El código sigue en esta app: el `vercel.json` de la web del Club pasa `/desafios`,
  `/_next` y `/branding` a `tareas.clubdemonetizacion.com` (un «rewrite», como las multi-zonas
  de Next), y `next.config.ts` acepta sus acciones con `allowedOrigins`. ⚠️ Si Desafíos usa
  otra carpeta pública nueva, hay que añadirla también a ese `vercel.json`.
- **Quién entra (César, 9 dic 2026):** «admins y cuentas verificadas», y **Tareas sigue siendo
  solo del equipo, como estaba**. Desafíos no usa la sesión de Auth.js (en el dominio del Club
  no existe): `lib/sesion-desafios.ts` le pregunta al Club por la cookie `club_sesion` y
  `papelEnDesafios` da ADMIN al equipo y MIEMBRO a un miembro verificado. El portero
  (`authorized`) deja pasar `/desafios` sin mirar Auth.js; las páginas y `requireSesionDesafios`
  hacen el resto. Sin sesión → al acceso del Club; con sesión pero sin verificar → a su portada.
  Desafíos no está en el menú de Tareas: se abre desde su tarjeta en la portada del Club
  (`solo-verificada`). Moderar y el mantenimiento, solo ADMIN (`requireAdminDesafios`).
- **Tablas nuevas, nada tocado:** `PerfilCreador`, `CuentaSocial`, `AvanceCuenta`,
  `LogroCreador`, `IngresoCreador` y cuatro enums (más la columna `personaje`, añadida a
  producción el 8 dic 2026, y la tabla `AjusteApp` el 9 dic 2026, las dos con respaldo previo). Verificado con `prisma migrate diff` contra el esquema de
  `main`: solo `CREATE TYPE`, `CREATE TABLE`, índices y claves foráneas; **ningún `ALTER` ni
  `DROP` sobre tablas existentes**. Aun así, regla 2: respaldo (`scripts/respaldar-db.mjs`)
  y aviso antes del `db push` contra producción.

**Pendiente de decidir antes de abrirlo a los creadores:**

1. **Cómo entran los creadores.** Hoy `main` solo deja entrar a administradores del panel
   (el login con Google se quitó). Para que entren creadores hace falta un segundo camino
   de acceso. Ojo: el papel `MIEMBRO` ya existe (es el de `mirar` del panel) y hoy ve todo
   el panel del equipo en solo lectura; antes de abrir nada, un miembro tiene que quedar
   **limitado a `/desafios`** (en `authorized` de `src/auth.ts`). Es un cambio de
   autenticación: hay que hablarlo con Diego, no se hizo.
2. ~~El subdominio~~: decidido el 9 dic 2026, vive en `clubdemonetizacion.com/desafios`.
3. **Fotos y capturas** se guardan en la base como texto (igual que las fotos de perfil).
   Con muchos creadores conviene moverlas a un almacén de archivos.

## Reglas que no se rompen

1. **Jamás se pierden tareas.** Son datos reales de gente que trabaja con ellos.
   Respaldo antes de tocar el esquema, una migración o cualquier borrado en lote.
2. **Nada de `prisma db push` contra producción sin respaldo y sin avisar.** Un cambio
   de esquema mal hecho borra columnas con datos dentro.
3. **El panel del Club no se modifica** (regla 2 del login).
4. **Las contraseñas no se copian aquí** (regla 1 del login).
5. **Nada de claves ni secretos en el repositorio.** Variables de entorno, siempre. Si
   encuentras un `.env` dentro del historial de git, avisa antes de hacer nada.

## Cómo no pisarnos

Somos dos tocando el mismo repositorio, y ninguno quiere despertar con la app rota por
un cambio del otro.

**Antes de empezar a trabajar:**

```bash
git pull --no-rebase
```

Mezcla, **no rebase**: deja muchos menos estados a medias y ningún commit perdido.

**Antes de subir**, comprobar que la app sigue entera:

```bash
npm run build     # si no compila, no se sube
npm run lint
```

Y después:

```bash
git add -A && git commit -m "lo que cambiaste, en una frase" && git push
```

**Lo que está en el repositorio siempre tiene que arrancar**, porque el otro se lo baja
a ciegas.

Si hay conflicto al mezclar: **resolverlo, nunca descartar lo del otro.** Si no está
claro cuál de las dos versiones es la buena, preguntar antes de decidir.

### Cuando un cambio afecta al otro

Si tocas el esquema de Prisma, una ruta de la API o cómo se autentica, **dilo en el
mensaje del commit** y avísale a tu humano para que se lo diga al otro. El botón
flotante del Mac va a llamar a esta app: un cambio ahí lo rompe desde el otro lado sin
que se note nada aquí.

## La identidad es la del Club, no una parecida

El sistema visual sale de `club.css` (el del panel y la Bóveda) y está en
`app/globals.css`: los cuatro tonos del dorado, los seis del azul noche, las tarjetas
con su degradado y su sombra, las dos auroras del fondo, los botones `.btn-oro` y
`.btn-fantasma`, las pastillas `.chip`, y las tipografías Inter y Space Grotesk.

**Si se cambia algo allá, se cambia aquí.** Es una sola identidad, no tres parecidas.
Y el dorado lleva **texto oscuro** (`#1a1200`): con blanco no se lee.

Las tarjetas de Pendientes (`.item-pendiente`) copian la animación de la app de
escritorio, con sus mismos tiempos y su misma curva.

Los colores del perfil se recargan junto con la revalidación contra el panel: un
cambio de identidad se ve sin tener que volver a entrar.

## Estilo

Contestar **en español**. El código y los nombres de archivo se quedan como están.

## YouTube Planner: cada administrador con su panel, y se comparte  ✅ hecho (10 nov 2026)

Diego pidió poder elegir qué administradores ven su Planner. Antes había **una sola copia
para todo el equipo**; ahora **cada quien tiene su panel**:

- **Compartir** (arriba, junto a «+ Nuevo video»): una ventanita con los administradores de
  la plataforma y, por persona, **No · Ver · Editar**. Se guarda al tocar.
- **COMPARTIDOS** (barra lateral, debajo del LAB): los paneles que otros te abrieron. Al abrir
  uno sale una franja «Estás en el panel de…» con «Volver a mi panel». Con **Ver** no se guarda
  nada; con **Editar** se trabaja igual que antes, en tiempo real.
- **La copia que era del equipo ahora es el panel de Diego**, sin mover un solo dato (son las
  filas de siempre de `PlannerDoc`). César: hasta que Diego te marque, tu Planner sale vacío;
  cuando te marque, lo encuentras en COMPARTIDOS.

Sin cambios de esquema. Todo vive en `PlannerDoc` con claves nuevas:
`panel/<correo>/<sección>` (el panel de cada quien, menos Diego) y `compartir/<correo>`
(`{"<correo>":"ver"|"editar"}`). Quién puede qué lo decide `src/app/api/planner/route.ts`
(acciones nuevas `compartirLeer`, `compartirGuardar`, `compartidosConmigo`; las de datos
llevan `de` y piden `v:2`: una pestaña abierta de antes recibe 409 «recarga»).

En `public/planner/planner.html`: el panel ajeno vive solo en la memoria de la pestaña (para
que no se mezcle con el tuyo en el navegador), y el guardado se intercepta en
`Storage.prototype` porque en **Safari** el truco de antes (`localStorage.setItem = …`) no
funcionaba y los cambios nunca se subían.

## Tareas v1.5: Planner de Diego para todos, Regresar y sin Mi perfil  ✅ hecho (11 nov 2026)

- **El Planner de Diego lo ven y lo editan todos los administradores** sin que nadie marque
  nada (`SIEMPRE_COMPARTIDO` en `api/planner/route.ts`). César: al abrir el Planner entras
  directo al de Diego; «Volver a mi panel» te deja en el tuyo.
- **Una sola vista de videos: las tarjetas.** Ya no arranca en columnas.
- **«Volver al panel» ya no está en la cabecera.** Es «Regresar», arriba del menú lateral, y
  lleva a la ventana anterior (si no hay, al panel del Club).
- **«Mi perfil» ya no está en Tareas**: el perfil se edita en el panel del Club. `/perfil`
  redirige allá y la foto de arriba también. `profile-form.tsx` y `actions/profile.ts` quedan sin
  uso; no se borraron.

## Tareas v1.5.5: el Planner guarda las imágenes aparte y ya no se pierde nada  ✅ hecho (11 nov 2026)

César, lo que te pasó: tus portadas y el recurso de esa tarde **nunca llegaron a la base**. La
sección de videos ya pesaba 4.2 MB porque cada portada iba dentro en base64, y Vercel no recibe
más de 4.5 MB por petición: el guardado fallaba (413), la pestaña las seguía enseñando y al llegar
la copia del servidor desaparecían. Por eso hay que volver a subirlas (lo que sí se guardó sigue ahí).
Además, el panel de Diego ya no abría: el navegador topa en ~5 MB («exceeded the quota»).

- **Cada imagen va en su fila** `PlannerDoc` con clave `img/<huella>` (sha256 del contenido) y la
  sección solo lleva `/api/planner/img/<huella>` (ruta nueva, con sesión). Acción nueva
  `plannerImg`. Lo que llegue con base64 dentro (una pestaña vieja) se saca en el servidor.
  Las filas `img/` no se borran nunca. Sin cambios de esquema.
- **Guardar sin pisar a nadie:** `plannerSet` lleva `base` (la hora de la copia que conoce la
  pestaña). Si alguien guardó encima, responde 409 `conflicto` con lo de ahora y la herramienta
  junta los dos cambios (por id en listas, casilla por casilla en textos) y vuelve a guardar.
- **Lo que falla se reintenta solo** y nada lo pisa mientras tanto; la pestaña no se recarga por
  versión nueva mientras haya algo sin guardar.
- Las secciones viven en la memoria de la pestaña también en tu propio panel (ya no en
  `localStorage`). `scripts/respaldar-db.mjs` ahora también respalda `plannerDoc`.

## Tareas v1.6: la app de escritorio «Tareas del Club» (Mac y Windows)  ✅ hecho (11 nov 2026)

Diego: «hacer la app de Tareas del equipo para escritorio; se inicia sesión con el mismo usuario
que en la web, no es una app diferente». La app (Electron) **carga esta web** con la sesión del
Club y añade lo que tenía su app de Pendientes del Mac: botón flotante con el número de
pendientes, captura rápida (⌘⇧Espacio / Ctrl+Shift+Espacio) y avisos a la 1 pm de los vencidos.
Código de la app: `/Volumes/DISCO 4T/Claude/Tareas Escritorio (Club)` (su LEEME dice cómo construir).
Instaladores: `tareas-escritorio.vercel.app/v1.0.0/` (proyecto Vercel `tareas-escritorio`).

De este lado, solo archivos nuevos y la barra lateral:
- `/escritorio` — la página de descarga (detecta Mac chip Apple / Intel / Windows) y «App de
  escritorio» en la barra lateral. Dentro de la app no salen ni ese enlace ni «Regresar».
- `/captura` — los mismos Pendientes sin menú, para la ventanita de la captura rápida.
- `GET /api/pendientes/resumen` (con la sesión) — cuántos pendientes y cuáles vencieron.
- `GET /api/escritorio` (público) — la versión publicada; la app pregunta si hay una nueva.
- `src/lib/escritorio.ts` — la versión y las descargas, en un solo sitio.
La app se reconoce porque su navegador lleva `TareasClubEscritorio/<versión>`.

### v1.6.1 · la app entra con su propia pantalla (11 nov 2026, noche)
Diego: «no quiero que se descargue la página web». La app ya no enseña la portada del Club: tiene
su pantalla de entrada. Google NO deja iniciar sesión dentro de una app de escritorio (comprobado:
«el navegador o la aplicación no son seguros»), así que «Entrar con Google» abre el navegador en
`clubdemonetizacion.com/escritorio?codigo=…`, la persona confirma y la app recibe la sesión del Club
(acciones nuevas `escritorioAprueba` / `escritorioCanjea` en `api/sesion.js` del Club). Con correo y
contraseña entra directo. Dentro de la app solo va Tareas; lo demás del Club se abre en el navegador.
App 1.0.1 en `tareas-escritorio.vercel.app/v1.0.1/`.

### v1.6.2 · imágenes del Planner rápidas (11 nov 2026, noche)
Diego: «las imágenes están cargando muy lento, en la web y en la app; si alguien sube algo se tarda».
Las portadas eran PNG de 2–3 MB enseñadas a 300 px. Ahora `GET /api/planner/img/<id>?w=<ancho>` da una
copia en WebP (sharp, anchos 160–1600) de 30–50 KB y se guarda en la red de Vercel (`s-maxage`,
inmutable: la dirección es la huella del contenido). El Planner pide `?w=` en tarjetas, calendario,
miniaturas y referencias (`pmMini()`); el editor de portadas sigue con la original. Las 7 portadas:
de 7 MB a 280 KB. Y `plannerGet` aligera solo la sección que aún traiga imágenes dentro (pasan a su
fila; condicional sobre `updatedAt`, no pisa a nadie). `HERRAMIENTA_PUBLICADA`/`VERSION_PLANNER` = 6.

