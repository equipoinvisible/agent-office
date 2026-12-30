// Made-up agents for the demo and the tests. They move on to the next step every few seconds.
const day = 864e5, start = Date.now();
const plan = (steps, at) => steps.map((text, i) => ({text, status:i < at ? 'completed' : i === at ? 'in_progress' : 'pending'}));
const jobs = [
  ['claude', 'Claude Code', ['Read the failing test', 'Find the cause', 'Fix the date parser', 'Run the suite', 'Write the summary'], ['Reading dates.ts', 'Searching the code', 'Writing dates.ts', 'Using the terminal', 'Thinking']],
  ['codex', 'Codex', ['Map the checkout flow', 'Add the coupon field', 'Cover it with tests', 'Clean up'], ['Reading cart.ts', 'Writing coupon.ts', 'Using the terminal', 'Writing cart.test.ts']],
  ['claude', 'Helper', ['Look for the icon set', 'List what is missing'], ['Searching the web', 'Writing icons.md']],
  ['codex', 'Reviewer', ['Read the diff', 'Try to break it', 'Report'], ['Reading the diff', 'Using the terminal', 'Thinking']]
];
export function demo(now) {
  const beat = Math.floor((now - start) / 7000);
  const people = jobs.map(([kind, name, steps, doing], i) => {
    const at = (beat + i) % steps.length;
    return {id:'demo' + i, kind, name, working:true, time:now, doing:doing[at], task:steps[at], plan:plan(steps, at)};
  });
  people.push({id:'demo8', kind:'antigravity', name:'Antigravity', working:false, time:0, doing:'', task:'', plan:[]});
  people.push({id:'demo9', kind:'codex', name:'Night shift', working:false, time:now - 5 * 36e5, doing:'', task:'Migrate the images', plan:plan(['Resize', 'Upload'], 2)});
  return {now, next:['Ship the coupon field', 'Try it on a real phone', 'Delete the old checkout'], total:214, people, commits:[
    {time:now - 9e5, text:'Fix dates that jumped a day in winter', who:'Claude Code'}, {time:now - 54e5, text:'Add coupon field to checkout', who:'Codex'},
    {time:now - day, text:'Remove 400 lines nobody used', who:'Claude Code'}, {time:now - 2 * day, text:'First version that did not catch fire', who:''}
  ]};
}
