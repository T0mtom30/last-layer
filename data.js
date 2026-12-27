// Every case: number or name, algorithm (commas split it into finger-trick chunks), optional second version after |
const OLL = `
1 dot: R U2, R2 F R F', U2 R', F R F'
2 dot: F R U R' U' F', f R U R' U' f' | r U r', U2 r U2 R' U2, R U' r'
3 dot: f R U R' U' f', U', F R U R' U' F'
4 dot: f R U R' U' f', U, F R U R' U' F'
5 square: r' U2, R U R' U r | l' U2, L U L' U l
6 square: r U2, R' U' R U' r'
7 lightning: r U R' U, R U2 r'
8 lightning: r' U' R U', R' U2 r | l' U' L U', L' U2 l
9 fish: R U R' U', R' F, R2 U R' U' F'
10 fish: R U R' U, R' F R F', R U2 R'
11 lightning: r U R' U, R' F R F', R U2 r' | r' R2, U R' U, R U2 R', U M'
12 lightning: M' R' U' R, U' R' U2 R, U' R r' | F R U R' U' F', U, F R U R' U' F'
13 knight: F U R, U' R2 F', R U R U' R' | r U' r' U', r U r', F' U F
14 knight: R' F R U, R' F' R, F U' F'
15 knight: r' U' r, R' U' R U, r' U r | l' U' l, L' U' L U, l' U l
16 knight: r U r', R U R' U', r U' r'
17 dot: R U R' U, R' F R F', U2 R' F R F'
18 dot: r U R' U, R U2 r2, U' R U', R' U2 r
19 dot: M U, R U R' U', M' R' F R F' | r' R U, R U R' U', M' R' F R F'
20 dot: M U, R U R' U', M2, U R U' r' | r U R' U', M2, U R U' R', U' M'
21 cross: R U2 R' U', R U R' U', R U' R'
22 cross: R U2, R2 U', R2 U', R2 U2 R
23 cross: R2 D', R U2 R' D, R U2 R | R2 D, R' U2 R D', R' U2 R'
24 cross: r U R' U', r' F R F'
25 cross: F' r U R', U' r' F R
26 cross: R U2 R' U', R U' R'
27 cross: R U R' U, R U2 R'
28 corners: r U R' U', r' R U, R U' R'
29 awkward: R U R' U', R U' R', F' U' F, R U R'
30 awkward: F R' F, R2 U' R' U', R U R' F2
31 p: R' U' F U, R U' R' F' R
32 p: L U F' U', L' U L F L' | S R U R' U', R' F R f'
33 t: R U R' U', R' F R F'
34 c: R U R2 U', R' F R U, R U' F'
35 fish: R U2, R2 F R F', R U2 R'
36 w: L' U' L U', L' U L U, L F' L' F
37 fish: F R' F' R, U R U' R' | F R U' R' U', R U R' F'
38 w: R U R' U, R U' R' U', R' F R F'
39 bolt: L F' L' U', L U F U' L'
40 bolt: R' F R U, R' U' F' U R
41 awkward: R U R' U, R U2 R', F R U R' U' F'
42 awkward: R' U' R U', R' U2 R, F R U R' U' F'
43 p: F' U' L' U L F | R' U' F' U F R
44 p: F U R U' R' F' | f R U R' U' f'
45 t: F R U R' U' F'
46 c: R' U', R' F R F', U R
47 l: F' L' U' L U, L' U' L U F | R' U', R' F R F', R' F R F', U R
48 l: F R U R' U', R U R' U' F'
49 l: r U' r2 U, r2 U, r2 U' r
50 l: r' U r2 U', r2 U', r2 U r'
51 line: f R U R' U', R U R' U' f' | F U R U' R', U R U' R' F'
52 line: R U R' U, R U' B U' B' R' | R' U' R U', R' U F' U F R
53 l: r' U' R U', R' U R U', R' U2 r | l' U' L U', L' U L U', L' U2 l
54 l: r U R' U, R U' R' U, R U2 r'
55 line: R' F R U, R U' R2, F' R2 U' R', U R U R' | R U2 R2, U' R U' R', U2 F R F'
56 line: r U r', U R U' R', U R U' R', r U' r' | r' U' r, U' R' U R, U' R' U R, r' U r
57 corners: R U R' U', M' U R, U' r'`;
const PLL = `
Aa swirl: x R' U R' D2, R U' R' D2, R2 x' | x L2 D2, L' U' L D2, L' U L' x'
Ab swirl: x R2 D2, R U R' D2, R U' R x'
E swirl: x' R U' R' D, R U R' D', R U R' D, R U' R' D' x
F adjacent: R' U' F', R U R' U', R' F R2 U', R' U' R U, R' U R
Ga g: R2 U R' U, R' U' R U', R2 U' D, R' U R D'
Gb g: R' U' R U D', R2 U R' U, R U' R U', R2 D
Gc g: R2 U' R U', R U R' U, R2 U D', R U' R' D
Gd g: R U R' U' D, R2 U' R U', R' U R' U, R2 D'
H edges: M2 U M2, U2, M2 U M2
Ja adjacent: x R2 F R F', R U2 r' U, r U2 x' | L' U' L F, L' U' L U, L F' L2 U L
Jb adjacent: R U R' F', R U R' U', R' F R2 U' R'
Na diagonal: R U R' U, R U R' F', R U R' U', R' F R2 U' R', U2 R U' R'
Nb diagonal: R' U R U', R' F' U' F, R U R' F, R' F' R U' R | r' D' F r, U' r' F' D, r2 U r' U', r' F r F'
Ra adjacent: R U' R' U', R U R D, R' U' R D', R' U2 R'
Rb adjacent: R' U2 R U2, R' F R U, R' U' R' F' R2
T adjacent: R U R' U', R' F R2 U', R' U' R U, R' F'
Ua edges: M2 U M, U2, M' U M2 | R U' R U, R U R U', R' U' R2
Ub edges: M2 U' M, U2, M' U' M2 | R2 U R U, R' U' R' U', R' U R'
V diagonal: R' U R' U' y, R' F' R2 U', R' U R' F, R F | R U' R U, R' D R D', R U' D, R2 U R2, D' R2
Y diagonal: F R U' R' U', R U R' F', R U R' U', R' F R F'
Z edges: M' U' M2 U', M2 U', M' U2 M2 | M2 U M2 U, M' U2 M2, U2 M'`;
const CASES = [];
[['OLL', OLL], ['PLL', PLL]].forEach(([set, src]) => src.trim().split('\n').forEach(l => {
  const [, name, group, body] = /^(\S+) (\S+): (.*)$/.exec(l);
  CASES.push({ id: set.toLowerCase() + '-' + name.toLowerCase(), set, name, group, algs: body.split(' | ') });
}));
if (typeof module !== 'undefined') module.exports = CASES;
