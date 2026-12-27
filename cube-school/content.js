// Cases and lessons for Cube School. OLL and PLL cases come from ../data.js.
// The cube is always held yellow on top, blue in front, red on the right, white underneath.
const T = "R U R' U'", X = "F R U R' U' F'", W = "R' D' R D", rep = (a, n) => Array(n).fill(a).join(', ');

// goal: what must be true afterwards, which also decides the stickers that are coloured in
const EXTRA = [
  { id: 'b-corner', set: 'LBL', goal: 'corner', group: 'layer', name: 'Corner trigger', algs: [T], tip: 'The white corner sits above its slot, white facing right.' },
  { id: 'b-right', set: 'LBL', goal: 'f2l', group: 'layer', name: 'Edge to the right', algs: ["U R U' R', U' F' U F"], tip: 'The front of the edge matches the front centre. Its top colour belongs on the right.' },
  { id: 'b-left', set: 'LBL', goal: 'f2l', group: 'layer', name: 'Edge to the left', algs: ["U' L' U L, U F U' F'"], tip: 'The front of the edge matches the front centre. Its top colour belongs on the left.' },
  { id: 'b-cross', set: 'EO', goal: 'eo', group: 'eo', name: 'Yellow line', algs: ["F, R U R' U', F'"], tip: 'A yellow line running left to right. Ignore the corners.' },
  { id: 'b-edges', set: 'LBL', goal: 'edges', group: 'last', name: 'Swap two edges', algs: ["R U R' U, R U2 R' U"], tip: 'The back and right edges match their centres. The front and left ones need to swap.' },
  { id: 'b-place', set: 'LBL', goal: 'place', group: 'last', name: 'Cycle three corners', algs: ["U R U' L', U R' U' L"], tip: 'The front right corner is already in its place, even if it is twisted. The other three rotate round.' },
  { id: 'b-twist', set: 'LBL', goal: 'twist', group: 'last', name: 'Twist a corner', algs: [rep(W, 2)], tip: 'The front right corner is in its place, but yellow faces right. The layers below look mixed up for now.' },
  { id: 'eo-l', set: 'EO', goal: 'eo', group: 'eo', name: 'Yellow L', algs: ["f, R U R' U', f'"], tip: 'Yellow edges at the front and the right. Ignore the corners.' },
  { id: 'eo-dot', set: 'EO', goal: 'eo', group: 'eo', name: 'Yellow dot', algs: ["F, R U R' U', F', f, R U R' U', f'"], tip: 'No yellow edges up. It is the line algorithm, then the L algorithm.' },
];
const F2L = `
1: U R, U' R'
2: U' F', U F
3: F' U' F
4: R U R'
5: U' R U R', U2, R U' R'
6: U F' U' F, U2, F' U F
7: U' R U2 R', U2, R U' R'
8: U F' U2 F, U2, F' U F
9: U' R U' R', U F' U' F
10: U' R U R', U R U R'
11: U' R U2 R', U F' U' F
12: R U' R' U, R U' R' U2, R U' R'
13: U F' U F, U' F' U' F
14: U' R U' R', U R U R'
15: R U R' U2, R U' R' U, R U' R'
16: R U' R', U2, F' U' F
17: R U2 R' U', R U R'
18: F' U2 F U, F' U' F
19: U R U2 R', U R U' R'
20: U' F' U2 F, U' F' U F
21: R U' R', U2, R U R'
22: F' U F, U2, F' U' F
23: U R U' R', U' R U' R', U R U' R'
24: F, U R U' R', F', R U' R'
25: U', R' F R F', R U R'
26: U R U' R', F R' F' R
27: R U' R', U R U' R'
28: R U R' U', F R' F' R
29: R' F R F', U R U' R'
30: R U R', U' R U R'
31: U', R' F R F', R U' R'
32: U R U' R', U R U' R', U R U' R'
33: U' R U' R', U2, R U' R'
34: U R U R', U2, R U R'
35: U' R U R', U F' U' F
36: U F' U' F, U' R U R'
37: R2 U2, F R2 F', U2 R' U R'
38: R U' R' U', R U R' U2, R U' R'
39: R U' R' U, R U2 R' U, R U' R'
40: r U' r' U2, r U r', R U R'
41: R U' R', r U' r' U2, r U r'`.trim().split('\n').map(l => { const [n, a] = l.split(': '); return { id: 'f2l-' + n, set: 'F2L', goal: 'f2l', name: n, algs: [a] }; });
CASES.forEach(k => k.goal = k.set.toLowerCase());
CASES.push(...EXTRA, ...F2L);

const LEVELS = {
  Beginner: { method: 'Layer by layer', about: 'From a mixed-up cube to your first full solve. Seven short algorithms, no speed needed.', pick: 'You have never solved a cube, or you still need instructions.', time: 'Most people end up between 1 and 3 minutes.' },
  Intermediate: { method: 'CFOP with two-step last layer', about: 'Solve corners and edges together in pairs, then finish the top in four quick looks.', pick: 'You can solve the cube without help and want to get faster.', time: 'With practice, about 30 to 60 seconds.' },
  Advanced: { method: 'Full CFOP', about: 'Every F2L, OLL and PLL case, so each stage takes one algorithm.', pick: 'You already use CFOP and the two-step last layer.', time: 'With practice, under 30 seconds.' },
};

// card kinds: h = explain, q = question (first option is right), move = name that turn, d = do it on your cube
// m = which stickers to colour, from = start from this position, solved = play forward from a solved cube
const B = 'Beginner', I = 'Intermediate', A = 'Advanced';
const SEVEN = ['White cross', 'White corners', 'Middle layer edges', 'Yellow cross', 'Yellow edges', 'Place the last corners', 'Twist the last corners'];
const PATH = [
  [B, 'Meet the cube', 'What the pieces are, and how moves are written down.', [
    { title: 'The pieces', m: 'cen', pre: [
      { h: 'Centres never move', p: "Each side has one centre piece, and it decides that side's colour. Press play: the sides turn, but the centres keep their places.", alg: 'R U F, D L B', solved: 1, m: 'cen' },
      { h: 'Edges have two colours', p: 'There are 12 edges, one between each pair of corners. An edge belongs between the two centres that match it.', alg: 'R U F, D L B', solved: 1, m: 'edg' },
      { h: 'Corners have three', p: 'There are 8 corners. A corner always stays a corner and an edge always stays an edge.', alg: 'R U F, D L B', solved: 1, m: 'cor' },
      { q: 'How many colours are on an edge piece?', o: ['Two', 'One', 'Three'], why: 'Edges have two, corners three, centres one.' },
      { q: 'The centre of a side is blue. What colour will that side be when the cube is solved?', o: ['Blue', 'It depends how you scrambled it', 'White'], why: 'Centres never move, so they set the colour.' },
      { h: 'Solve layers, not sides', p: 'A side of one colour is only useful if its edges match the neighbouring centres too. So you build the cube from the bottom layer up.', alg: "R U R'", m: 'corner' },
      { q: 'In what order do you build the cube?', o: ['Bottom, middle, then top layer', 'One colour at a time', 'All the corners, then all the edges'], why: 'Each new layer leaves the finished ones intact.' }] },
    { title: 'Six letters', m: 'all', alg: 'R', pre: [
      { h: 'Each letter turns one side', p: 'R is right, L is left, U is up (the top), D is down, F is front and B is back. A letter on its own means a quarter turn clockwise, as if you were facing that side.', alg: 'R L U, D F B', solved: 1, m: 'all' },
      { h: 'Hold it like this', p: 'In every lesson, yellow is on top and blue is in front. That puts white underneath and red on the right.', alg: 'U', solved: 1, m: 'all' },
      { move: ['R', 'L', 'U', 'F'] }, { move: ['U', 'D', 'R', 'F'] }, { move: ['F', 'L', 'D', 'R'] }, { move: ['L', 'U', 'F', 'D'] },
      { q: 'What does D turn?', o: ['The bottom layer', 'The right side', 'The back'], why: 'D is for down.' }] },
    { title: 'Back and double', m: 'all', alg: "R'", pre: [
      { h: "A ' turns it back", p: "R' (say \"R prime\") is the opposite of R. The right side turns anticlockwise, towards you at the top.", alg: "R R'", solved: 1, m: 'all' },
      { h: 'A 2 turns it twice', p: 'R2 is a half turn. The direction does not matter.', alg: 'R2 U2', solved: 1, m: 'all' },
      { move: ['R', "R'", 'R2', 'L'] }, { move: ["U'", 'U', 'U2', "D'"] }, { move: ["F'", 'F', "R'", 'F2'] },
      { q: 'What undoes an R?', o: ["R'", 'R2', 'L'], why: "R' is the same turn, backwards." },
      { h: 'The trigger', p: 'These four moves come back again and again. Say it as "right up, right down": the right side up, the top left, the right side down, the top back.', alg: T, solved: 1, m: 'all' },
      { d: 'Do the trigger six times', p: "From any position, do R U R' U' six times in a row.", tips: ['After six rounds the cube is back exactly where it started. That is a good way to check your turns.', 'If it is not back, one turn went the wrong way. Slow down and say each move.'] }] }]],
  [B, 'White cross', 'Four white edges, each matching its side.', [
    { title: 'Make a daisy', m: 'wx', from: 'F2 R2 B2 L2', alg: 'R', pre: [
      { h: 'Aim for a daisy', p: 'Hold yellow on top. Bring the four white edges up around the yellow centre, white facing up. Their other colours do not matter yet.', alg: 'R', from: 'F2 R2 B2 L2', m: 'wx' },
      { h: 'White in the middle row', p: 'Here white faces the front, on the right-hand edge. Turning R lifts it to the top. On the left-hand edge, L\' does the same.', alg: 'R', from: 'F2 R2 B2 L2', m: 'wx' },
      { h: 'White facing down', p: 'Turn that side twice and the edge arrives on top.', alg: 'F2', from: 'F2 R2 B2 L2', m: 'wx' },
      { h: 'White facing out, top or bottom row', p: 'Turn that side once to move it to the middle row, then lift it.', alg: "F L'", from: 'R2 B2 L2', m: 'wx3' },
      { h: 'Protect your petals', p: 'Before you lift an edge, turn U until the spot above it has no white edge. Otherwise you knock one out.', alg: "U' R", from: 'F2 R2 B2 L2', m: 'wx' },
      { q: 'What is in the middle of the daisy?', o: ['The yellow centre', 'The white centre', 'Any centre'], why: 'White edges around yellow. It becomes the white cross next.' },
      { q: 'A white edge is about to be lifted, but there is already a petal above it. What do you do?', o: ['Turn U until the spot is empty', 'Lift it anyway', 'Start the daisy again'], why: 'Turning only the top keeps every petal.' },
      { d: 'Make a daisy on your cube', p: 'Mix up your cube, hold yellow on top, and bring up all four white edges.', tips: ['Take one edge at a time. Find white, see which row it is in, then use the matching move.', 'If an edge is on top but white faces out, turn that side once, then lift it from the middle row.', 'Turn U to an empty spot before every lift.'] }] },
    { title: 'Daisy to cross', m: 'wx', alg: 'F2 R2 B2 L2', pre: [
      { h: 'Match, then turn twice', p: 'Look at the side colour of one petal. Turn U until it sits above the centre of the same colour, then turn that side twice. Do this for all four.', alg: 'F2, R2, B2, L2', m: 'wx' },
      { q: "A petal's side colour is red. Where does it need to be before it goes down?", o: ['Above the red centre', 'Opposite the red centre', 'Anywhere, just turn it down'], why: 'Then it lands between white and red, where it belongs.' },
      { q: 'The petal matches its centre. Which move sends it down?', o: ['A double turn of that side', 'A single turn of that side', 'A turn of the top'], why: 'Half a turn takes it from the top to the bottom.' },
      { d: 'Finish the white cross', p: 'Bring down all four petals. Then check underneath: a white cross, and each side centre matches the edge below it.', tips: ['Match one petal, turn it down, then turn U to match the next.', 'If one edge does not match its side, turn that side twice to bring it back up and match it again.'] }] }]],
  [B, 'White corners', 'Finish the bottom layer with one trigger.', [
    { cases: 'b-corner', pre: [
      { h: 'Put the corner above its slot', p: 'Find a corner with white in the top layer and read its other two colours. Turn U until it sits above the gap between those two centres, then hold that gap at the front right.', alg: "U, R U R' U'", m: 'corner' },
      { q: 'A corner is white, blue and red. Where do you hold it?', o: ['Above the slot between the blue and red centres', 'Above the white centre', 'Anywhere in the top layer'], why: 'Its two side colours tell you which slot is its home.' }], post: [
      { h: 'Repeat until it is home', p: 'Do the trigger again and again until the corner drops in with white underneath. White facing right takes 1 round, facing up takes 3 and facing front takes 5. You do not need to count.', alg: rep(T, 3), m: 'corner' },
      { q: 'You did the trigger once and the corner is not right yet. What next?', o: ['Do the trigger again', 'Start the cross again', 'Turn the whole cube over'], why: 'Every second round it sits in the slot in a new way, until it fits.' },
      { d: 'Solve all four white corners', p: 'One at a time. Keep white underneath the whole time.', tips: ['Turn only the top to move a corner above its slot.', 'Always finish the trigger. Stopping halfway leaves the cross broken.'] }] },
    { title: 'Stuck corners', m: 'corner', alg: rep(T, 5), pre: [
      { h: 'White corner in the wrong slot?', p: 'If a white corner is at the bottom but wrong, hold it at the front right and do the trigger once. It pops up to the top layer, and you can place it properly.', alg: T, solved: 1, m: 'corner' },
      { q: 'No white corners are left on top, but one at the bottom is twisted. What do you do?', o: ['Hold it at the front right and do the trigger once', 'Leave it for later', 'Scramble and start again'], why: 'That brings it up without breaking the rest.' },
      { d: 'Check your first layer', p: 'The bottom is all white, and on every side the bottom row matches the centre.', tips: ['If the bottom is white but a side does not match, those corners are in the wrong slots. Pop one out and place it again.'] }] }]],
  [B, 'Middle layer', 'Four edges, two mirrored algorithms.', [
    { cases: 'b-right b-left', pre: [
      { h: 'Find an edge without yellow', p: 'Look in the top layer. Turn U until the side of that edge matches the centre below it. You see an upside-down T of one colour.', alg: "U R U' R', U' F' U F", m: 'f2l' },
      { q: 'Which edges belong in the middle layer?', o: ['The ones with no yellow', 'The ones with white', 'The ones with yellow'], why: 'Yellow edges belong on top, white ones are already done.' }], post: [
      { q: 'The edge matches in front, and its top colour matches the left centre. What do you do?', o: ['Use the left algorithm', 'Use the right algorithm', 'Turn the cube upside down'], why: 'The top colour tells you which way it goes.' }] },
    { title: 'Stuck edges', m: 'f2l', alg: "U R U' R' U' F' U F", pre: [
      { h: 'No useful edge on top?', p: 'Then one is stuck in the middle layer. Hold it at the front right and do the right algorithm once. That swaps it out to the top, and you can place it properly.', alg: "U R U' R', U' F' U F", solved: 1, m: 'f2l' },
      { q: 'An edge is in its own slot but flipped. What do you do?', o: ['Bring it out with the algorithm, then put it back', 'Turn that side twice', 'Nothing, it fixes itself'], why: 'Once it is on top you can match it and insert it the right way.' },
      { d: 'Solve the middle layer', p: 'Two full layers should be done, with only the top left.', tips: ['Match the T first. If you skip it, the edge lands in the wrong slot.', 'If the white layer breaks, a turn went wrong. Fix the white corner first, then carry on.'] }] }]],
  [B, 'Yellow cross', 'One algorithm, up to three times.', [
    { cases: 'b-cross', pre: [
      { h: 'Dot, L, line or cross', p: 'Look only at the yellow edges on top. You see a dot, an L, a line or the finished cross. The same algorithm moves you along that list.', alg: `${X}, U2, ${X}, ${X}`, m: 'eo' }], post: [
      { q: 'You see a yellow line. How do you hold it?', o: ['Running left to right', 'Running front to back', 'Either way works'], why: 'Front to back would send you back to the dot.' },
      { q: 'You see an L. Where do its two arms point?', o: ['To the back and the left', 'To the front and the right', 'It does not matter'], why: 'From there the algorithm gives you a line running left to right.' },
      { d: 'Make the yellow cross', p: 'Dot: do it once, then hold the L at the back left. L: do it once to get a line. Line: do it once more.', tips: ['Do not worry about the yellow corners yet.', 'After each round, look again and turn U to hold the shape correctly.'] }] }]],
  [B, 'Yellow edges', 'Match the cross with the sides.', [
    { cases: 'b-edges', pre: [
      { h: 'Turn the top until two match', p: 'Turn U slowly and compare the yellow edges with the side centres. You can always get at least two to match. If all four match, skip this step.', alg: "U', R U R' U, R U2 R' U", m: 'edges' }], post: [
      { q: 'Two neighbouring edges match. Where do you hold them?', o: ['One at the back, one on the right', 'One in front, one on the left', 'Both in front'], why: 'The algorithm swaps the front and left edges.' },
      { q: 'The two matching edges are opposite each other. What now?', o: ['Do the algorithm once, then look again', 'Turn U twice', 'Go back to the yellow cross'], why: 'After one round, two neighbouring edges will match.' },
      { d: 'Match all four yellow edges', p: 'Every side centre should match the edge above it.', tips: ['Turn U after the algorithm if the edges are off by one step.', 'If fewer than two seem to match, keep turning U and compare again.'] }] }]],
  [B, 'Last corners', 'Put them in place, then twist them.', [
    { cases: 'b-place', pre: [
      { h: 'Find a corner in its place', p: 'A corner is in its place when its three colours match the three sides it touches, even if it is twisted. Hold that one at the front right.', alg: "U R U' L', U R' U' L", m: 'all' }], post: [
      { q: 'A corner shows yellow, blue and red, between the yellow, blue and red centres, but twisted. Is it in its place?', o: ['Yes, twisting comes later', 'No, it has to be solved', 'Only if yellow is on top'], why: 'This step is only about the place.' },
      { q: 'No corner is in its place. What do you do?', o: ['Do the algorithm once from any side, then look again', 'Go back to the edges', 'Twist them first'], why: 'After one round, exactly one corner is in its place.' }] },
    { cases: 'b-twist', pre: [
      { h: 'Twist one corner at a time', p: "Hold a twisted corner at the front right and repeat R' D' R D until yellow is on top. Yellow facing right takes 2 rounds, facing front takes 4.", alg: rep(W, 4), m: 'twist' }], post: [
      { h: 'Then turn only the top', p: 'Turn U to bring the next twisted corner to the front right, and repeat. Never turn the whole cube. The lower layers look broken until the last corner is done, then they fall into place.', alg: `${rep(W, 2)}, U, ${rep(W, 4)}, U'`, m: 'all' },
      { q: 'One corner is done. How do you get to the next one?', o: ['Turn only the top layer', 'Turn the whole cube', 'Turn the right side'], why: 'If you turn the whole cube, the lower layers will not come back.' },
      { q: 'The lower layers look mixed up halfway through. What do you do?', o: ['Keep going', 'Fix them first', 'Start again'], why: 'They come back when every corner is twisted.' },
      { d: 'Finish the cube', p: 'Twist every corner, then turn the top until it lines up. That is a solved cube.', tips: ["Always complete all four moves, R' D' R D, even when yellow is already on top.", 'If just one corner stays twisted at the end, the cube was put together wrong. Take that corner out and turn it.'] }] }]],
  [B, 'Your first full solve', 'All seven steps in a row.', [
    { title: 'Start to finish', m: 'all', alg: "R U R' U' F' L", pre: [
      { h: 'The seven steps', p: 'You know every step now. Say the names as you go.', list: SEVEN },
      { q: 'What comes right after the white corners?', o: ['Middle layer edges', 'Yellow cross', 'Yellow edges'], why: 'First finish two full layers, then work on top.' },
      { q: 'Which step needs you to keep the cube in one position to the very end?', o: ['Twisting the last corners', 'The yellow cross', 'The white corners'], why: 'Only the top layer turns between corners.' },
      { d: 'Solve it from a scramble', p: 'Mix it up well and solve it. Peek at any step in the Cases tab if you need to.', tips: ['If you get lost, go back to the last step that was finished.', 'Do it three times today. By the third you will need far less help.', 'Then time yourself with the solve timer in Practice.'] }] }]],

  [I, 'How CFOP works', 'A faster cross and quicker hands.', [
    { title: 'Cross on the bottom', m: 'wx', alg: "D' R F'", pre: [
      { h: 'Four stages', p: 'CFOP stands for its stages. You still finish the first two layers before the top, but in fewer steps.', list: ['Cross: the white edges, straight onto the bottom', 'F2L: first two layers, a corner and edge together', 'OLL: orient the last layer, so the top is all yellow', 'PLL: permute the last layer, so every piece is home'] },
      { h: 'Skip the daisy', p: 'Build the cross directly on the bottom, with white facing down. Any cross can be done in 8 moves or fewer, so there is no rush: plan first, then turn.', alg: "D' R F'", m: 'wx' },
      { h: 'Know the colour order', p: 'With yellow on top, the sides clockwise from above are blue, orange, green, red. Edges only need the right order around the cross. One D turn lines them all up at the end.', alg: 'D', m: 'wx' },
      { q: 'With yellow on top, which colour is clockwise from blue, seen from above?', o: ['Orange', 'Red', 'Green'], why: 'Blue, orange, green, red.' },
      { q: 'When do you plan the cross?', o: ['Before the first turn', 'One edge at a time', 'After F2L'], why: 'In a timed solve you may look at the cube first. Use that time.' },
      { d: 'Five crosses on the bottom', p: 'Scramble, look until you know your first two edges, then solve the cross without turning the cube over.', tips: ['Start with an edge that is already at the bottom, then place the others relative to it.', 'Struggling to see the bottom? Do it slowly and feel where the edges go.'] }] },
    { title: 'Finger tricks', m: 'all', alg: "U", pre: [
      { h: 'Push the top with a finger', p: "Do U with your right index finger and U' with your left. Your hands stay on the sides, so there is no regripping.", alg: "U U'", solved: 1, m: 'all' },
      { h: 'Turn R with your wrist', p: "Keep your right thumb on the front and your fingers on the back. R and R' are one movement of the wrist.", alg: T, solved: 1, m: 'all' },
      { q: "Which finger does U'?", o: ['Left index finger', 'Right thumb', 'Whole left hand'], why: 'One flick, and your grip stays the same.' },
      { d: 'Trigger drill', p: "Do R U R' U' six times without letting go of the cube. Repeat until it feels smooth.", tips: ['Smooth beats fast. Speed comes once nothing gets stuck.'] }] }]],
  [I, 'First pairs', 'F2L: put a corner and its edge in together.', [
    { cases: 'f2l-4 f2l-3', pre: [
      { h: 'One slot, two pieces', p: 'Each slot needs a white corner and the edge below it. If you pair them up in the top layer, both go in at once. That replaces two beginner steps.', alg: "R U R'", m: 'f2l' }] },
    { cases: 'f2l-1 f2l-2', post: [{ q: 'You are looking for a pair for the front right slot between blue and red. Which edge do you need?', o: ['Blue and red', 'White and blue', 'Yellow and red'], why: 'The corner is white, blue and red, so its edge is blue and red.' }] },
    { cases: 'f2l-7 f2l-8', pre: [{ h: 'Set up, then insert', p: 'Every other pair becomes one of the four you know. First bring the pieces together, then put them in. Watch the corner hide in the slot while the edge moves.', alg: "U' R U2 R', U2, R U' R'", m: 'f2l' }] },
    { cases: 'f2l-5 f2l-6' }, { cases: 'f2l-17 f2l-18' },
    { cases: 'f2l-21 f2l-22', post: [{ d: 'Solve all four pairs', p: 'Do a cross, then four pairs. Use the cases you know, and work out the others by bringing the pieces together.', tips: ['Turn the whole cube so the slot you want is at the front right.', 'If a piece is stuck in a wrong slot, bring it up with R U R\' first.'] }] }]],
  [I, 'Top yellow, first look', 'Two-step OLL: the edges.', [
    { cases: 'b-cross eo-l eo-dot', pre: [{ h: 'One look, one algorithm', p: "You already know the line. With two more algorithms you never have to repeat it. A small f means the front two layers turn together.", alg: "f R U R' U' f'", m: 'eo' }] }]],
  [I, 'Top yellow, second look', 'Two-step OLL: the corners. Seven cases.', [
    { cases: 'oll-27 oll-26', pre: [{ h: 'Count the yellow corners', p: 'The yellow cross is done. One corner up means Sune or Antisune. No corners up means H or Pi. Two up means Headlights, Chameleon or Bowtie.', alg: "R U R' U, R U2 R'", m: 'oll' }] },
    { cases: 'oll-21 oll-22' }, { cases: 'oll-23 oll-24 oll-25' }]],
  [I, 'Final swaps, corners', 'Two-step PLL: look for headlights.', [
    { cases: 'pll-t pll-y', pre: [{ h: 'Headlights', p: 'Headlights are two corners on one side with the same colour. If you see them, hold them on the left and do the T perm. No headlights anywhere: do the Y perm. For now, ignore the edges.', alg: "R U R' U', R' F R2 U', R' U' R U, R' F'", m: 'all' }], post: [
      { q: 'You see headlights on one side. Where do you hold them?', o: ['On the left', 'In front', 'On the right'], why: 'The T perm swaps the two corners on the right.' }] }]],
  [I, 'Final swaps, edges', 'Two-step PLL: four short cases.', [
    { cases: 'pll-ua pll-ub', pre: [{ h: 'All corners are home', p: 'Now every side has headlights. If one side is completely solved, it is a U perm: hold that side at the back. M is the middle layer, turning the same way as L.', alg: "M2 U M, U2, M' U M2", m: 'all' }] },
    { cases: 'pll-h pll-z' }]],
  [I, 'Put it together', 'Your first full CFOP solve.', [
    { title: 'Full CFOP', m: 'all', alg: "R U2 F' D L2", pre: [
      { h: 'Six looks', p: 'This is everything you do in one solve.', list: ['Cross', 'Four F2L pairs', 'OLL edges', 'OLL corners', 'PLL corners', 'PLL edges'] },
      { q: 'What does OLL do?', o: ['Makes the whole top yellow', 'Puts the pieces in their places', 'Solves the first two layers'], why: 'Orient first, permute after.' },
      { q: 'Where is the most time to win?', o: ['In F2L', 'In PLL', 'In the scramble'], why: 'F2L has the most moves and the most pauses.' },
      { d: 'Three full solves', p: 'Use CFOP from start to finish, even if it is slower than your old method at first.', tips: ['A dip in speed is normal in the first days.', 'Use the solve timer in Practice and watch your average of 5.'] }] }]],

  [A, 'Solve without pauses', 'Technique first. It saves more time than any algorithm.', [
    { title: 'Look ahead', m: 'f2l', alg: "R U' R'", pre: [
      { h: 'Turn slower, stop less', p: 'While your hands do one pair, your eyes look for the next. Turn only as fast as you can keep seeing. Pauses cost more than slow turns.', alg: "U R U' R', U' F' U F", m: 'f2l' },
      { h: 'Plan the first pair with the cross', p: 'Use your inspection time to plan the whole cross, then follow one corner and see where it ends up. That gives you a flowing start.', alg: "D' R F'", m: 'wx' },
      { q: 'What do you look at while you insert a pair?', o: ['The next pair', 'The pair you are inserting', 'The timer'], why: 'You know the insert by heart. Use your eyes for what comes next.' },
      { d: 'Slow solves', p: 'Do three solves at half speed without a single pause in F2L.', tips: ['If you have to pause, go even slower.', 'Say out loud which pair comes next before you finish the current one.'] }] },
    { title: 'Fewer rotations', m: 'f2l', alg: "F' U' F", pre: [
      { h: 'Let the slot decide', p: "Every pair can go in from two sides. If you use R U R' and F' U' F moves, you often do not need to turn the whole cube.", alg: "F' U' F", m: 'f2l' },
      { h: 'Solve the back slots first', p: 'You cannot see the back slots well. If they are full early, all remaining pieces are in front of you.', alg: "R' U R", solved: 1, m: 'f2l' },
      { q: 'Which slots do you fill first when you can choose?', o: ['The back ones', 'The front ones', 'It makes no difference'], why: 'Then you keep seeing the pieces that are left.' },
      { d: 'Count your rotations', p: 'Do three solves and count how often you turn the whole cube. Try for no more than two.', tips: ["Practise the F' cases until they feel as natural as the R ones."] }] }]],
  [A, 'F2L, both pieces on top', 'The rest of the pairs that start in the top layer.', [
    { cases: 'f2l-9 f2l-10' }, { cases: 'f2l-13 f2l-14' }, { cases: 'f2l-11 f2l-12' }, { cases: 'f2l-15 f2l-16' }, { cases: 'f2l-19 f2l-20' }, { cases: 'f2l-23 f2l-24' }]],
  [A, 'F2L, one piece stuck', 'Either the corner or the edge is already in the slot.', [
    { cases: 'f2l-25 f2l-26' }, { cases: 'f2l-27 f2l-28' }, { cases: 'f2l-29 f2l-30' }, { cases: 'f2l-31 f2l-32' }, { cases: 'f2l-33 f2l-34' }, { cases: 'f2l-35 f2l-36' }]],
  [A, 'F2L, both pieces stuck', 'In the right slot, the wrong way round.', [{ cases: 'f2l-37 f2l-38' }, { cases: 'f2l-39 f2l-40 f2l-41' }]],
  ...[['T and P shapes', 'Full OLL starts with short algorithms.', '45 33,44 43,31 32'], ['Squares and small bolts', 'Sune with a wide first turn, and the two cases with every corner done.', '57 28,5 6,7 8,11 12'], ['C and W shapes', 'Two corners up, with yellow stepping across the top.', '34 46,36 38'], ['Fish', 'A small square with a tail.', '37 35,9 10'], ['Big bolts and knights', 'Bolts across the middle, and the knight-move cases.', '39 40,13 14,15 16'], ['L shapes', 'No corners up. Read the sides to tell them apart.', '48 47,49 50,53 54'], ['Lines', 'A line, no corners up. Again, the sides decide.', '51 52,55 56'], ['Awkward shapes', 'They look alike, so compare them side by side.', '41 42,29 30'], ['Dots', 'No edges up. The longest set, saved for last.', '2 1,3 4,17 18,19 20']].map(([n, w, c]) => [A, 'OLL: ' + n, w, c.split(',').map(x => ({ cases: x.split(' ').map(y => 'oll-' + y).join(' ') }))]),
  ...[['Corners only', 'Edges are home. Cycle or swap the corners.', 'aa ab,e'], ['Neighbour swaps', 'One pair of corners matches, or a whole side is solved.', 'jb ja f,ra rb'], ['Diagonal swaps', 'No matching corners on any side.', 'v na nb'], ['G perms', 'Four long ones. Find the matching corners, then the block.', 'ga gb,gc gd']].map(([n, w, c]) => [A, 'PLL: ' + n, w, c.split(',').map(x => ({ cases: x.split(' ').map(y => 'pll-' + y).join(' ') }))]),
];
const UNITS = PATH.map(([lv, name, why, ls], u) => {
  const lessons = ls.map((l, j) => ({ ...l, id: `${lv[0].toLowerCase()}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}-${j}`, lv, unit: u, pre: l.pre || [], post: l.post || [], cases: l.cases ? l.cases.split(' ') : [] }));
  lessons.push({ id: `${lv[0].toLowerCase()}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}-test`, lv, unit: u, test: true, cases: [...new Set(lessons.flatMap(l => l.cases))], pre: [], post: [] });
  return { lv, name, why, lessons };
});
const LESSONS = UNITS.flatMap(u => u.lessons);
for (const l of LESSONS) for (const c of l.cases) { const k = CASES.find(x => x.id === c); if (!k) throw Error('no case ' + c); k.lv ??= l.lv; }
if (typeof module !== 'undefined') module.exports = { CASES, UNITS, LESSONS, LEVELS };
