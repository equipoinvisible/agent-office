// Made-up agents for the demo and the tests. They move on to the next step every few seconds.
import {es} from './lang.js';
const day = 864e5, start = Date.now();
const plan = (steps, at) => steps.map((text, i) => ({text, status:i < at ? 'completed' : i === at ? 'in_progress' : 'pending'}));
const jobs = [
  ['claude', 'Claude Code', [es ? 'Leer la prueba que falla' : 'Read the failing test', es ? 'Encontrar la causa' : 'Find the cause', es ? 'Corregir la lectura de fechas' : 'Fix the date parser', es ? 'Ejecutar las pruebas' : 'Run the suite', es ? 'Escribir el resumen' : 'Write the summary'], ['Reading dates.ts', 'Searching the code', 'Writing dates.ts', 'Using the terminal', 'Thinking']],
  ['codex', 'Codex', [es ? 'Revisar el flujo de pago' : 'Map the checkout flow', es ? 'Agregar el campo de cupón' : 'Add the coupon field', es ? 'Añadir pruebas' : 'Cover it with tests', es ? 'Limpiar el código' : 'Clean up'], ['Reading cart.ts', 'Writing coupon.ts', 'Using the terminal', 'Writing cart.test.ts']],
  ['claude', 'Helper', [es ? 'Buscar los iconos' : 'Look for the icon set', es ? 'Anotar qué falta' : 'List what is missing'], ['Searching the web', 'Writing icons.md']],
  ['codex', es ? 'Revisor' : 'Reviewer', [es ? 'Leer los cambios' : 'Read the diff', es ? 'Intentar romperlo' : 'Try to break it', es ? 'Informar' : 'Report'], [es ? 'Leyendo los cambios' : 'Reading the diff', 'Using the terminal', 'Thinking']]
];
export function demo(now) {
  const beat = Math.floor((now - start) / 7000);
  const people = jobs.map(([kind, name, steps, doing], i) => {
    const at = (beat + i) % steps.length;
    return {id:'demo' + i, kind, name, working:true, time:now, doing:doing[at], task:steps[at], plan:plan(steps, at)};
  });
  people.push({id:'demo8', kind:'antigravity', name:'Antigravity', working:false, time:0, doing:'', task:'', plan:[]});
  people.push({id:'demo9', kind:'codex', name:es ? 'Turno de noche' : 'Night shift', working:false, time:now - 5 * 36e5, doing:'', task:es ? 'Migrar las imágenes' : 'Migrate the images', plan:plan([es ? 'Redimensionar' : 'Resize', es ? 'Subir' : 'Upload'], 2)});
  return {now, next:[es ? 'Publicar el campo de cupón' : 'Ship the coupon field', es ? 'Probar en un celular real' : 'Try it on a real phone', es ? 'Quitar el pago anterior' : 'Delete the old checkout'], total:214, people, commits:[
    {time:now - 9e5, text:es ? 'Corregir fechas que saltaban un día en invierno' : 'Fix dates that jumped a day in winter', who:'Claude Code'}, {time:now - 54e5, text:es ? 'Agregar un cupón al pago' : 'Add coupon field to checkout', who:'Codex'},
    {time:now - day, text:es ? 'Quitar 400 líneas en desuso' : 'Remove 400 lines nobody used', who:'Claude Code'}, {time:now - 2 * day, text:es ? 'Primera versión que no se incendió' : 'First version that did not catch fire', who:''}
  ]};
}
