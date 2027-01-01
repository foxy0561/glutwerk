// Lagerplan: 1 Zeichen = 2 x 2 Meter
// # Wand  . Boden  L Spind  A-F, H-J, M Stationen  G Tor
// V hohles Kostüm zum Verstecken (versteck.js)
// P-S Reparatur-Maschinen (reparatur.js)
// Lager: o Kiste  s Regal  l niedriges Hindernis  K Karussell
// Gasthaus: t Tisch mit Stühlen  u Gondel-Sitznische  c Theke  k Küchenblock  h hoher Schrank  d Schreibtisch  a Aktenschrank
// Flur und Büro: 1 und 2 sind die beiden Rolltore des Büros (offen begehbar, zu wie eine Wand)
// Keller: N Generator  O Hauptsicherung  x Pfeiler oder Kessel (hoch)  f Fässer (niedrig)
// Der Keller liegt 3,4 m tiefer: Höhe kommt aus gy(x, z) in welt.js, die Treppen sind die Zellen in STAIRS.
'use strict';
const MAP = [
"########################################################",
"#.S...L#.V......A#.....V#.....#hhkkHkk...hh.L#..#aa..aI#",
"#..............L.#..ss....oo.E#..............#..#......#",
"#.oo...#..oo.....#..ss..#.oo..#...kkkk...kk.....1......#",
"#.oo...#..oo........ss..#.....#...kkkk...kk..#..#..dd..#",
"#......#.........#......#L....#V.............#..#.....L#",
"###.######..######..#####..########.#####.####..###2####",
"#......................................................#",
"#..l....L#....l.....#L.....l..#.t..t....t..t.#........L#",
"#.....####..........####......#.............V#..###.####",
"#.....#..............V#.......#u.t........t.u#..#hh..hh#",
"#.oo..#....KKKKK......#..ss...#.....ccMcc....#..#......#",
"#B....#....KKKKK.........ss..C#u............u#..########",
"#.oo.......KKKKK......#..ss..V#..............#....Q....#",
"#.....#....KKDKK......#.......#u.t..t..t..t.u#..xx..ff.#",
"#L....#...............#......L#..............#..xx....N#",
"###.####..........########.####L..t...t...t.L#.......x.#",
"#...................................R........#J..ff..x.#",
"#..L#....###..###....#L....l..#.##############..x...ff.#",
"#..V#..oo..#..#..oo..#........#........................#",
"#.o.....o..#..#..o......ss.oo.#.......x.........ff..x.V#",
"#F..#......#..#......#..ss..P.#.......xL.Off.#........L#",
"############GG##########################################"];
