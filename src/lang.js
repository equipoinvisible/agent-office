export const spanish = (search, fallback) => /^es/i.test(new URLSearchParams(search).get('lang') || fallback);
export const es = spanish(globalThis.location?.search, globalThis.document?.documentElement.dataset.lang || globalThis.navigator?.language);
const actions = {
  Working:'Trabajando', Thinking:'Pensando', 'Writing code':'Escribiendo código', 'Reading code':'Leyendo código',
  'Searching the code':'Buscando en el código', 'Using the terminal':'Usando la terminal', 'Searching the web':'Buscando en la web',
  'Looking at the browser':'Mirando el navegador', 'Handing out tasks':'Repartiendo tareas', 'Sorting the plan':'Ordenando el plan'
};
export const action = s => actions[s] ?? s.replace(/^Writing /, 'Escribiendo ').replace(/^Reading /, 'Leyendo ');
export function localize(data) {
  if (es) for (const p of data.people) {
    p.doing = action(p.doing);
    if (p.name === 'Helper') p.name = 'Ayudante';
  }
  return data;
}
