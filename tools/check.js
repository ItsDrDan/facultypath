/* Hired! content check: node tools/check.js [index.html]
   Loads the CORE block (between CORE-START and CORE-END) and checks:
   1. The Path: 8 stops, each with a card, a tip and 2 checks; 4 different choices; a reason for every choice; a hint
   2. Packet Clinic: every pair has a strong and a weak version, a reason, and a slip that names a Common mistakes card; ids unique
   3. Interview Room: every question has exactly one strong (6–8), one okay (3–5) and one weak (0–2) answer on the 4-line rubric,
      scores 0–2, feedback on every answer, known category; ids unique; every category has a round
   4. Demo Planner: hand-built good plans earn 3 stars for every time limit; bad plans lose points for the right reason;
      every topic has every text a segment shows
   5. Full Hiring Cycle: every scene has one choice per tier; all-strong ends with the offer, all-weak does not, all-okay is in between
   6. Mock Interview scoring and round stars
   Follow-ups: every expertise question has one, held to the same tier and length rules, with its numbers recomputed
   Prep room: 5 questions on the sheet (2+ expertise, no scenarios) and one surprise scenario at the table
   Interview and Packet: the strong choice is not much longer than the others, so length doesn't give it away
   7. Accuracy guards: key facts are still stated; no real college or district names; no "always/never" claims about district rules */
const fs = require('fs'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const src = fs.readFileSync(file, 'utf8');
const core = src.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const K = new Function(core + '\nreturn {RUBRIC,tierOf,MISTAKES,PATH,PACKET,DOCS,IQ,CATS,HINT_CAT,SEGS,TOPICS,TOPIC_GROUPS,SEG_SHOW,scoreDemo,CYCLE,METERS,cycleEnd,scoreMock,mockPick,mqCheck,MQ_FIELDS,MQ_BACH,prepPick,FOLLOW,starsFor};')();
let fails = 0; const bad = m => { fails++; console.log('  ✗ ' + m); };
const strip = s => String(s).replace(/<[^>]+>/g, '');

console.log('1. The Path');
if (K.PATH.length !== 8) bad('expected 8 stops, got ' + K.PATH.length);
const pids = new Set();
for (const p of K.PATH) {
  if (pids.has(p.id)) bad('duplicate stop id ' + p.id); pids.add(p.id);
  if (!p.card || !p.tip || !p.icon || !p.t) bad(p.id + ': missing card/tip/icon/title');
  if (p.checks.length !== 2) bad(p.id + ': needs 2 checks');
  p.checks.forEach((c, i) => {
    if (c.o.length !== 4) bad(`${p.id} check ${i + 1}: needs 4 choices`);
    if (new Set(c.o).size !== c.o.length) bad(`${p.id} check ${i + 1}: duplicate choices`);
    if (!Array.isArray(c.w) || c.w.length !== c.o.length || c.w.some(x => !x || x.length < 15)) bad(`${p.id} check ${i + 1}: every choice needs a reason`);
    if (!c.h) bad(`${p.id} check ${i + 1}: no hint`);
    const lens = c.o.map(x => x.length), longest = lens.indexOf(Math.max(...lens));
    if (longest === 0 && lens[0] > 2.2 * Math.max(...lens.slice(1))) bad(`${p.id} check ${i + 1}: right choice is far longer than the others (gives it away)`);
  });
}

console.log('2. Packet Clinic');
const kids = new Set();
for (const p of K.PACKET) {
  if (kids.has(p.id)) bad('duplicate packet id ' + p.id); kids.add(p.id);
  if (!K.DOCS[p.doc]) bad(p.id + ': unknown doc ' + p.doc);
  if (!p.p || !p.g || !p.x || !p.why) bad(p.id + ': missing prompt/strong/weak/why');
  if (!K.MISTAKES[p.slip]) bad(p.id + ': slip "' + p.slip + '" has no Common mistakes card');
  if (p.g === p.x) bad(p.id + ': strong and weak are the same');
  if (p.g.length > 1.8 * p.x.length) bad(`${p.id}: strong version is ${(p.g.length / p.x.length).toFixed(1)}× longer (length gives it away)`);
}
for (const d of Object.keys(K.DOCS)) if (K.PACKET.filter(p => p.doc === d).length < 3) bad('doc ' + d + ' has fewer than 3 pairs');
console.log(`  ${K.PACKET.length} pairs in ${Object.keys(K.DOCS).length} rounds`);

console.log('3. Interview Room');
const qids = new Set();
for (const q of K.IQ) {
  if (qids.has(q.id)) bad('duplicate question id ' + q.id); qids.add(q.id);
  if (!K.CATS[q.cat]) bad(q.id + ': unknown category ' + q.cat);
  if (q.a.length !== 3) { bad(q.id + ': needs 3 answers'); continue; }
  const tiers = q.a.map(a => {
    if (!a[0] || !a[2]) bad(q.id + ': answer or feedback missing');
    if (a[1].length !== K.RUBRIC.length || a[1].some(v => ![0, 1, 2].includes(v))) bad(q.id + ': rubric must be 4 scores of 0–2');
    return K.tierOf(a[1]);
  });
  if ([...tiers].sort().join() !== '0,1,2') bad(`${q.id}: tiers are ${tiers.join(',')} (need one each of strong, okay, weak)`);
  const tot = q.a.map(a => a[1].reduce((x, y) => x + y, 0)), si = tiers.indexOf(2);
  if (tot.some((t, i) => i !== si && t >= tot[si])) bad(q.id + ': strong answer is not the top score');
  const L = q.a.map(a => a[0].length), other = Math.max(...L.filter((x, i) => i !== si));
  if (L[si] > 1.5 * other) bad(`${q.id}: strong answer is ${(L[si] / other).toFixed(1)}× longer than the others (length gives it away)`);
}
for (const c of Object.keys(K.CATS)) { if (!K.IQ.some(q => q.cat === c)) bad('category ' + c + ' has no questions'); if (!K.HINT_CAT[c]) bad('category ' + c + ' has no hint'); }
const EX = K.IQ.filter(q => q.cat === 'expert');
if (EX.length < 12) bad('want at least 12 chemistry-expertise questions, have ' + EX.length);
for (const q of EX) {   /* expertise is the hard round: no length tell at all */
  const L = q.a.map(a => a[0].length), si = q.a.findIndex(a => K.tierOf(a[1]) === 2), other = Math.max(...L.filter((x, i) => i !== si));
  if (L[si] > 1.25 * other) bad(`${q.id}: strong answer is ${(L[si] / other).toFixed(2)}× the longest other (expertise limit 1.25×)`);
  L.forEach((x, i) => { if (i !== si && x < 0.6 * L[si]) bad(`${q.id}: answer ${i + 1} is much shorter than the strong one`); });
}
/* recompute every number the expertise answers state */
const ans = id => K.IQ.find(q => q.id === id).a.map(a => a[0]).join(' ');
const r1 = (x, d) => x.toFixed(d), nE = 240.0 / (2 * 12.011 + 6 * 1.008), nO = 480.0 / 31.998;
const nums = {x1: [r1(nE, 2) + ' mol', r1(nO, 1) + ' mol', r1(nE * 3.5, 1) + ' mol'],
  x2: [r1(nO * 4 / 7, 2) + ' mol', r1(nO * 4 / 7 * 22.4, 0) + ' L', r1(31.0 / (nO * 4 / 7 * 22.4) * 100, 1) + '%', r1(nE * 2 * 22.4, 0) + ' L', r1(31.0 / (nE * 2 * 22.4) * 100, 2) + '%'],
  x4: [r1(-Math.log10((1e-8 + Math.sqrt(1e-16 + 4e-14)) / 2), 2)],
  x10: ['+' + (5 * 2 - 1 + 8), '+' + (5 * 3 + 2)],
  x11: [r1((293 / 283 - 1) * 100, 1) + '%']};
for (const [id, list] of Object.entries(nums)) for (const n of list) if (!ans(id).includes(n)) bad(`${id}: expected the number ${n} in an answer`);
/* every mock interview gets at least 2 expertise questions, even when all misses are other kinds */
const nonEx = K.IQ.filter(q => q.cat !== 'expert');
for (const m of [[], nonEx.slice(0, 3), nonEx.slice(0, 8)]) {
  const pick = K.mockPick(m, K.IQ.filter(q => !m.includes(q)));
  if (pick.length !== 6 || new Set(pick).size !== 6) bad('mockPick should give 6 different questions');
  if (pick.filter(q => q.cat === 'expert').length < 2) bad('mock interview has fewer than 2 expertise questions');
}
/* committee follow-ups: one per expertise question, same rules */
console.log('   follow-ups');
for (const q of EX) if (!K.FOLLOW[q.id]) bad(q.id + ': no committee follow-up');
for (const [id, f] of Object.entries(K.FOLLOW)) {
  if (!EX.some(q => q.id === id)) bad('follow-up ' + id + ' has no expertise question');
  if (!f.q || f.a.length !== 3) { bad(id + ' follow-up: needs a question and 3 answers'); continue; }
  const tiers = f.a.map(a => { if (!a[0] || !a[2] || a[1].length !== 4) bad(id + ' follow-up: incomplete answer'); return K.tierOf(a[1]); });
  if ([...tiers].sort().join() !== '0,1,2') bad(`${id} follow-up: tiers are ${tiers.join(',')}`);
  const L = f.a.map(a => a[0].length), si = tiers.indexOf(2), other = Math.max(...L.filter((x, i) => i !== si));
  if (L[si] > 1.25 * other) bad(`${id} follow-up: strong answer is ${(L[si] / other).toFixed(2)}× the longest other (limit 1.25×)`);
  L.forEach((x, i) => { if (i !== si && x < 0.6 * L[si]) bad(`${id} follow-up: answer ${i + 1} is much shorter than the strong one`); });
}
const fans = id => K.FOLLOW[id].a.map(a => a[0]).join(' ');
const nEu = nO * 2 / 7, H = (1e-8 + Math.sqrt(1e-16 + 4e-14)) / 2, hA = Math.sqrt(1.8e-5 * 0.10);
const fnums = {x1: [r1(nEu, 2) + ' mol', r1(nE - nEu, 2) + ' mol', r1((nE - nEu) * 30.07, 0) + ' g'],
  x2: [r1(31.0 / (nO * 4 / 7 * 22.4) * 100, 1) + '%', r1(31.0 / (nO * 4 / 7 * 22.7) * 100, 1) + '%'],
  x4: [r1(H / 1e-7, 2) + ' × 10⁻⁷', r1(-Math.log10(H), 2), r1(-Math.log10(1.1e-7), 2)],
  x5: [String(2 ** 2 / (2 * 2 ** 3) === 0.25 ? '1/4' : 'BAD')],
  x6: [String(40000 / 100) + ' K', String(40 / 100) + ' K'],
  x11: [String(293 * 2) + ' K', String(293 * 2 - 273) + ' °C', r1(((40 + 273.15) / (20 + 273.15) - 1) * 100, 0) + '%'],
  x12: [r1(hA / 1e-3, 1) + ' × 10⁻³', r1(-Math.log10(hA), 2), '3.00'],
  x14: [r1(2 * 8.314 * 298.15 / 1000, 1) + ' kJ', '−890', '−885']};
for (const [id, list] of Object.entries(fnums)) for (const n of list) if (!fans(id).replace(/about /g, '').includes(n) && !K.FOLLOW[id].a.map(a => a[2]).join(' ').includes(n)) bad(`${id} follow-up: expected the number ${n}`);
/* scenarios and the prep room */
const SC = K.IQ.filter(q => q.cat === 'scenario');
if (SC.length < 5) bad('want at least 5 scenarios, have ' + SC.length);
const noSc = K.IQ.filter(q => q.cat !== 'scenario' && q.cat !== 'expert');
for (const m of [[], noSc.slice(0, 3), noSc.slice(0, 8), SC.slice(0, 2)]) for (const pos of [1, 2, 3, 4]) {
  const p = K.prepPick(m, K.IQ.filter(q => !m.includes(q)), SC[0], pos);
  if (p.prep.length !== 5 || p.items.length !== 6 || new Set(p.items).size !== 6) bad('prepPick: wants 5 on the sheet and 6 at the table');
  if (p.prep.filter(q => q.cat === 'expert').length < 2) bad('prep sheet has fewer than 2 expertise questions');
  if (p.prep.some(q => q.cat === 'scenario')) bad('a scenario leaked onto the prep sheet');
  if (p.items[pos] !== SC[0] || p.items.filter(q => !p.prep.includes(q)).length !== 1) bad('the surprise scenario is not where it should be');
}
const chemN = K.IQ.filter(q => q.cat === 'chem' || q.cat === 'safety' || q.cat === 'expert').length;
if (chemN < 8) bad('want at least 8 chemistry or lab-safety questions, have ' + chemN);
console.log(`  ${K.IQ.length} questions (${chemN} chemistry or lab safety)`);

console.log('4. Demo Planner');
const GOOD = { 15: ['hook', 'obj', 'model', 'pair', 'try', 'exit'], 20: ['hook', 'obj', 'mini', 'model', 'pair', 'try', 'exit'] };
for (const lim of [15, 20]) {
  const r = K.scoreDemo(GOOD[lim], lim);
  if (r.stars !== 3) bad(`good ${lim}-min plan scores ${r.score} (${r.notes.filter(n => !n[0]).map(n => n[1]).join(' | ')})`);
  if (r.min > lim) bad(`good ${lim}-min plan is ${r.min} min`);
}
const expectLow = (plan, lim, slipOrText, label) => {
  const r = K.scoreDemo(plan, lim), miss = r.notes.filter(n => !n[0]);
  if (r.stars === 3) bad(label + ': should not get 3 stars');
  if (!miss.some(n => n[2] === slipOrText || n[1].includes(slipOrText))) bad(label + ': expected a note about ' + slipOrText + ', got ' + miss.map(n => n[1]).join(' | '));
};
expectLow(['hook', 'obj', 'long', 'model', 'exit'], 15, 'lecture', 'all lecture');
expectLow(['hook', 'obj', 'derive', 'model', 'try', 'pair', 'exit'], 20, 'research', 'derivation');
expectLow(['hook', 'obj', 'model', 'pair', 'try', 'poll', 'mini', 'exit'], 15, 'time', 'over time');
expectLow(['hook', 'obj', 'model', 'pair', 'try', 'anyq'], 15, '"Any questions?"', 'any questions only');
expectLow(['obj', 'try', 'model', 'pair', 'exit'], 15, 'Model it first', 'try before model');
expectLow(['model', 'pair', 'try', 'exit', 'obj'], 15, 'Open with', 'weak opening');
if (K.scoreDemo([], 15).stars !== 0) bad('empty plan should get 0 stars');
for (const [k, t] of Object.entries(K.TOPICS)) for (const f of ['n', 'hook', 'obj', 'model', 'try', 'poll']) if (!t[f]) bad(`topic ${k} missing ${f}`);
for (const [g, l] of K.TOPIC_GROUPS) { const n = Object.values(K.TOPICS).filter(t => t.g === g).length; if (n < 5) bad(`topic group ${l} has only ${n} topics`); }
for (const [k, t] of Object.entries(K.TOPICS)) if (!K.TOPIC_GROUPS.some(([g]) => g === t.g)) bad(`topic ${k} has no group`);
console.log(`  ${Object.keys(K.TOPICS).length} demo topics`);
for (const s of K.SEGS) if (!s.id || !s.t || !(s.min > 0) || !s.k) bad('segment incomplete: ' + JSON.stringify(s));

console.log('5. Full Hiring Cycle');
const run = tier => { const m = { p: 50, c: 50, f: 50 }; for (const sc of K.CYCLE.scenes) { const c = sc.ch.find(x => x[0] === tier); for (const k in c[3]) m[k] = Math.max(0, Math.min(100, m[k] + c[3][k])); } return K.cycleEnd(m); };
for (const sc of K.CYCLE.scenes) {
  if ([...sc.ch.map(c => c[0])].sort().join() !== '0,1,2') bad(sc.t + ': needs one choice per tier');
  if (!sc.take || !sc.x) bad(sc.t + ': missing text or takeaway');
  for (const c of sc.ch) for (const k in c[3]) if (!K.METERS.some(m => m[0] === k)) bad(sc.t + ': unknown meter ' + k);
}
const best = run(2), mid = run(1), worst = run(0);
if (best.stars !== 3) bad('all-strong path should end with the offer, got ' + best.t);
if (worst.stars >= 2) bad('all-weak path should not reach the finals, got ' + worst.t);
if (mid.stars === 3 || mid.stars === 0) bad('all-okay path should be in between, got ' + mid.t);
console.log(`  strong ${best.t} · okay ${mid.t} · weak ${worst.t}`);

console.log('6. Scoring');
const strongR = K.IQ.slice(0, 6).map(q => q.a.find(a => K.tierOf(a[1]) === 2)[1]);
if (K.scoreMock(strongR).stars < 2) bad('six strong answers should earn at least 2 stars');
if (K.scoreMock(Array(6).fill([0, 0, 0, 0])).stars !== 0) bad('six timeouts should earn 0 stars');
if (K.starsFor(4, 4) !== 3 || K.starsFor(0, 4) !== 0 || K.starsFor(3, 4) !== 2) bad('starsFor thresholds');

console.log('6b. MQ checker (chemistry, Disciplines List)');
const mqWant = (m, b) => m === 'chemistry' ? 'yes' : m === 'none' ? 'no' : (['biochemistry', 'chemical engineering', 'chemical physics', 'physics', 'molecular biology', 'geochemistry'].includes(m) && ['chemistry', 'biochemistry'].includes(b)) ? 'yes' : 'maybe';
let mqN = 0;
for (const [m] of K.MQ_FIELDS) for (const [b] of K.MQ_BACH) { mqN++; const r = K.mqCheck(m, b);
  if (r.v !== mqWant(m, b)) bad(`mqCheck(${m}, ${b}) gives ${r.v}, want ${mqWant(m, b)}`);
  if (!r.t || r.t.length < 40) bad(`mqCheck(${m}, ${b}) has no explanation`); }
if (!K.MQ_FIELDS.some(([m]) => m === 'chemistry') || K.MQ_FIELDS.length < 9) bad('MQ checker is missing master’s fields');
if (K.IQ.filter(q => q.cat === 'final').length < 5) bad('want at least 5 final-interview questions');
console.log(`  ${mqN} degree combinations checked`);

console.log('7. Accuracy guards');
const all = strip(core);
for (const must of ['master’s in chemistry', 'bachelor’s in chemistry or biochemistry', 'chemical engineering, chemical physics, physics, molecular biology or geochemistry', 'the equivalent', '87359', '87360', 'pending approval', 'CCC Registry', 'first review date'])
  if (!all.includes(must) && !src.includes(must)) bad('missing key fact text: ' + must);
for (const banned of ['Fresno', 'State Center', 'SCCCD', 'Clovis', 'Reedley', 'Madera', 'De Anza', 'Pasadena City', 'Santa Monica'])
  if (src.includes(banned)) bad('names a real college or district: ' + banned);
if (/\b(always|never)\s+(require|grant|accept|hire)/i.test(all)) bad('absolute claim about district rules (always/never require/grant…)');
if (/teaching credential is required|requires a teaching credential/i.test(all)) bad('claims a teaching credential is required');

console.log(fails ? `\n${fails} problem(s).` : '\nAll checks passed.');
process.exit(fails ? 1 : 0);
