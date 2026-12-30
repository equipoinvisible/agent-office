# Agent Office

[English](README.md) · **Español**

**Tus agentes de programación, en sus escritorios, haciendo lo que de verdad están haciendo ahora mismo. ¿Lentos hoy? Dales una cachetada.**

Habla español e inglés: usa el idioma de tu navegador, o agrega `--lang es` o `--lang en`.

![Acercándose a Claude Code para motivarlo](docs/office.gif)

Una oficina 3D en primera persona que lee los registros que Claude Code y Codex ya guardan en tu computadora. Cada sesión que trabaja en tu proyecto tiene un robot, un escritorio, una placa con su tarea y un monitor con su plan en vivo. El pizarrón muestra tu `TODO.md`. La pared muestra tus últimos commits.

Puedes caminar por ahí, mirar por encima de sus hombros y poner quejas en Recursos Humanos. Las quejas se ignoran.

## Ejecutarlo

Necesitas Node 20 o más y un navegador. No hay nada que instalar.

```bash
git clone https://github.com/equipoinvisible/agent-office && cd agent-office
node server.mjs --demo                 # agentes inventados
node server.mjs path/to/your/project   # los tuyos
```

Abre http://127.0.0.1:7920.

| Tecla | Qué hace |
|---|---|
| `WASD` + mouse | Caminar y mirar. `Shift` corre |
| Clic o `E` | Motivar al agente más cercano |
| Clic derecho o `F` | Dardo de espuma |
| `Esc` | Recuperar el mouse |

En celular: el pulgar izquierdo camina, el derecho mira, toca para motivar.

## Si la oficina va lenta

Agent Office es una escena 3D. La aceleración por hardware puede mejorar el rendimiento, pero el resultado depende del dispositivo. Pide una GPU de alto rendimiento para WebGL, pero el navegador y el sistema operativo eligen el renderizador.

En Chrome, abre `chrome://gpu` y revisa WebGL. «Hardware accelerated» significa que usa hardware; «Software only» significa que no. En Edge, revisa `edge://gpu`.

Si WebGL está en «Software only», revisa en Chrome Configuración > Sistema > Usar aceleración de gráficos cuando esté disponible y reinicia Chrome. Si sigue sin estar disponible, revisa tu controlador gráfico y el soporte del navegador. Otros navegadores tienen ajustes parecidos.

## Qué lee y qué nunca muestra

Todo se queda en tu computadora: el servidor solo responde en `127.0.0.1` y rechaza peticiones de otros sitios web.

Toma el nombre de la sesión, el paso actual del plan, el tipo de acción y el **nombre del archivo**. Nunca muestra tus prompts, las respuestas, los comandos ni el contenido de los archivos. Los correos, las direcciones IP, las carpetas personales y cualquier cosa que parezca una clave se enmascaran antes de llegar a un cartel, porque esto va a terminar en un stream. Los nombres de las tareas siguen siendo tuyos: revisa los carteles antes de compartir pantalla.

- Claude Code: `~/.claude/projects/<your project>`
- Codex: `~/.codex/sessions`, solo sesiones abiertas dentro de la carpeta de tu proyecto

Estos formatos de registro no son APIs públicas y pueden cambiar. Si tus robots se van a casa temprano, abre un issue.

## Hazlo tuyo

- Puertas, carteles y lo que dicen los robots: `src/office.js`
- El robot: `src/robot.js`. Cada modelo es código, no hay archivos de assets
- Otro agente: devuelve `{id, kind, name, working, time, doing, task, plan}` desde `agents.mjs`

Sin afiliación con Anthropic, OpenAI ni Google. Ningún robot salió lastimado.

## Licencia

MIT. Usa [three.js](https://threejs.org) (MIT) desde jsDelivr.
