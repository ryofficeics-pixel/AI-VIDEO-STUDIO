// Premise forge: deterministic, niche-first story seeds. Combines ONE real physics principle with a Benchlands
// phenomenon, a want, a visible failure, and a reframing twist. Seeds are proposals for the writer (agent/human) to
// develop into story.json — the forge does not write canon. Principles already used in the ledger are excluded.
export const PRINCIPLES = [
  ['gyroscopic precession', 'a spinning thing resists being tipped and turns sideways instead', 'a spun coin'],
  ['resonance', 'push at an object\'s natural rhythm and tiny pushes add up to a huge swing', 'a singing glass rim'],
  ['triboelectric charge', 'rubbing moves electrons; charged things grab dust and bits of paper', 'a rubbed plastic ruler'],
  ['refraction', 'curved water bends light and can focus it into a bright spot', 'a water-drop lens'],
  ['rolling inertia', 'a hollow roller loses a downhill race to a solid one of equal mass', 'tape rolls on a book ramp'],
  ['capillary action', 'narrow gaps pull liquid upward against gravity', 'coffee climbing a paper wick'],
  ['wave propagation', 'a wave carries energy, not stuff', 'a spring toy walking down book stairs'],
  ['magnetic field lines', 'magnets shape invisible lines that iron dust makes visible', 'iron filings swarm'],
  ['supersonic crack', 'a whip tip moving faster than sound makes its own tiny bang', 'a snapped scarf'],
  ['arch compression', 'an arch stands because every stone squeezes its neighbours', 'matchstick arch + keystone'],
  ['center of mass', 'balance depends on where weight is, not where it looks', 'a fork-and-cork balance'],
  ['photoluminescence', 'some materials store light and give it back slowly', 'glow tape in the dark Under'],
  ['chaos', 'tiny differences in a start grow into totally different paths', 'a double pendulum plumb-bob'],
  ['density layering', 'denser liquids sink under lighter ones and stay layered', 'oil/paint/syrup lake'],
  ['conservation of momentum', 'when two things push apart, the lighter one goes faster', 'a skateboard-bolt launch'],
  ['thermal convection', 'warm fluid rises, cool fluid sinks, and that moves things', 'steam from a mug lifting a feather'],
  ['friction and the angle of repose', 'piles slide only past a critical slope', 'sawdust dunes'],
  ['Bernoulli lift', 'faster air has lower pressure', 'a paper wing in a fan draught'],
];
export const PHENOMENA = ['a Giant\'s footstep tremor', 'a sudden lamp-on blaze', 'a spilled drink flood', 'a dropped tool avalanche', 'a draught from a door', 'a vacuum-cleaner storm', 'a window-sun sweep', 'a power-cut blackout'];
export const WANTS = ['rescue a friend\'s stuck thing', 'cross a gap before the light changes', 'make a sound loud enough to be heard', 'win a race nobody else knows is happening', 'move something far too heavy', 'find where a mysterious glow comes from', 'save the Nook from a disaster', 'prove a "rule" wrong that everyone trusts'];
export const FAILS = ['her first plan works backwards', 'the obvious tool is the wrong one', 'she copies a trick that only works one way', 'she is right for the wrong reason', 'the solution creates a bigger problem'];
export const TWISTS = ['the cause was her all along', 'the "monster" is just the principle in action', 'a Giant\'s accident completes her plan', 'the victory leaves a clue for a season mystery', 'the trick works — but at the worst possible moment', 'the helper turns out to be the obstacle'];
export const HOOKS = ['unexpected-event', 'strange-object', 'impossible-problem', 'visual-surprise', 'experiment-gone-wrong', 'bold-claim'];

const rng = (seed) => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32; };
export function forge(seed = 1, used = []) {
  const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)];
  const pool = PRINCIPLES.filter((p) => !used.includes(p[0]));
  if (!pool.length) throw new Error('all principles used — add more to PRINCIPLES');
  const [name, fact, prop] = pick(pool);
  return { seed, principle: { name, fact }, signaturePropIdea: prop, phenomenon: pick(PHENOMENA), want: pick(WANTS), firstFailure: pick(FAILS), twist: pick(TWISTS), hookType: pick(HOOKS) };
}
export const forgeMany = (n, seed = 1, used = []) => Array.from({ length: n }, (_, i) => forge(seed + i * 7919, used));
