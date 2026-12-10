/*
 * 32x32 pixel-art hotbar / inventory icons for the second wave of tools.
 * (MINIGUN, RAILGUN, THUMPER, C4 CHARGE, CHAINSAW, PLASMA CANNON)
 *
 * Drawn the same way as the original icons in smashdown.js: hand-placed pixels with a consistent
 * 5-tone ramp per material (highlight / light / base / shade / deep). The caller adds the 1px dark
 * outline and drop shadow afterwards, so nothing here draws its own outline.
 */
export const EXTRA_ICON_FIRST = 6;

export function paintExtraIcon(n, g) {
  const K = '#101116';
  const P = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const V = (x, y0, y1, c) => R(x, y0, 1, y1 - y0 + 1, c);
  const H = (x0, x1, y, c) => R(x0, y, x1 - x0 + 1, 1, c);
  // shaded block: lit top row, light second row, shaded bottom rows
  const slab = (x, y, w, h, ramp) => {
    R(x, y, w, h, ramp[2]);
    H(x, x + w - 1, y, ramp[0]);
    if (h > 3) H(x, x + w - 1, y + 1, ramp[1]);
    H(x, x + w - 1, y + h - 1, ramp[4]);
    if (h > 4) H(x, x + w - 1, y + h - 2, ramp[3]);
  };
  const STEEL = ['#e6edf4', '#cfd8e2', '#8b939e', '#6a727d', '#4a505a'];
  const GUN = ['#8b939e', '#6a727d', '#4a505a', '#33363c', '#22252b'];
  const DARK = ['#5b6775', '#454b55', '#33363c', '#2a2d33', '#1a1c21'];
  const OLIVE = ['#9bb06a', '#7f9454', '#596b3a', '#485830', '#2a3317'];
  const ORANGE = ['#ffb25a', '#ff8a3c', '#e0561e', '#b53c12', '#7a2308'];
  const BRASS = '#d2a94a', BRASS_HI = '#f4dc84', BRASS_DK = '#8a6a22';
  const CYAN = '#4cb8ff', CYAN_HI = '#9ff4ff', WHITE = '#f4f7fb';

  g.save();
  if (n === 6) {
    // MINIGUN: six-barrel rotary cluster, clamp rings, gunmetal housing, brass belt and ammo box
    g.translate(0, 1);
    // rear motor + power light
    slab(2, 10, 5, 8, DARK); V(2, 11, 16, DARK[0]); P(4, 13, '#ff8a3c'); P(4, 14, '#ffd84a');
    // housing
    slab(7, 9, 9, 10, GUN); H(8, 14, 12, GUN[3]); H(8, 14, 15, GUN[3]);
    for (let x = 9; x <= 13; x += 2) V(x, 13, 14, GUN[4]);
    // carry handle
    V(9, 6, 8, DARK[1]); V(14, 6, 8, DARK[1]); H(9, 14, 5, DARK[0]); H(9, 14, 6, DARK[2]);
    // barrel cluster: three visible barrels with dark gaps between them
    for (const y of [9, 12, 15]) {
      H(16, 30, y, STEEL[1]); H(16, 30, y + 1, STEEL[2]); H(16, 30, y + 2, STEEL[4]);
      P(16, y, STEEL[0]); P(22, y, STEEL[0]); P(28, y, STEEL[0]);
    }
    H(16, 30, 18, GUN[4]);
    P(30, 9, K); P(30, 12, K); P(30, 15, K);
    // clamp rings
    for (const x of [19, 26]) { V(x, 8, 18, DARK[2]); V(x + 1, 8, 18, DARK[3]); P(x, 8, DARK[0]); P(x, 9, DARK[1]); }
    // front hub
    V(15, 8, 18, DARK[1]); P(15, 8, DARK[0]);
    // ammo box + brass belt feeding into the housing
    slab(9, 20, 7, 6, OLIVE); H(10, 14, 22, OLIVE[3]); P(15, 23, OLIVE[0]);
    P(13, 21, K);
    P(14, 19, BRASS); P(13, 19, BRASS_DK); P(15, 19, BRASS_HI);
    P(13, 20, BRASS); P(14, 20, BRASS_HI); P(15, 20, BRASS_DK);
    // grip and trigger
    R(5, 18, 3, 7, DARK[2]); V(5, 18, 24, DARK[0]); V(7, 18, 24, DARK[4]);
    H(8, 8, 20, GUN[0]); V(17, 20, 22, DARK[1]);
  } else if (n === 7) {
    // RAILGUN: pale composite body, twin rails, copper coils with a live cyan core
    g.translate(-1, 1);
    // stock + cheek rest
    R(2, 12, 2, 7, DARK[2]); V(2, 12, 18, DARK[0]); H(4, 7, 12, DARK[1]); H(4, 7, 13, DARK[2]); H(4, 7, 17, DARK[3]);
    P(4, 14, DARK[2]); P(4, 15, DARK[2]);
    // body
    slab(8, 9, 8, 10, STEEL); H(9, 14, 12, STEEL[3]);
    R(10, 13, 4, 3, K); H(10, 13, 13, CYAN); H(10, 13, 14, CYAN_HI); H(10, 13, 15, CYAN); P(10, 14, WHITE);
    P(9, 10, WHITE); P(10, 10, WHITE);
    // top optic
    slab(9, 6, 6, 3, DARK); P(14, 7, CYAN_HI); P(9, 7, CYAN);
    // twin rails
    H(16, 30, 9, STEEL[1]); H(16, 30, 10, STEEL[2]); H(16, 30, 11, STEEL[4]);
    H(16, 30, 17, STEEL[1]); H(16, 30, 18, STEEL[2]); H(16, 30, 19, STEEL[4]);
    P(16, 9, WHITE); P(30, 9, WHITE); P(16, 17, WHITE);
    // glowing channel between the rails
    H(16, 30, 13, '#2a7fd0'); H(16, 30, 14, CYAN); H(16, 30, 15, '#2a7fd0');
    H(17, 29, 14, CYAN_HI);
    for (const x of [19, 23, 27]) P(x, 14, WHITE);
    // copper coils
    for (const x of [18, 22, 26]) {
      V(x, 8, 20, '#8e4a1a'); V(x + 1, 8, 20, '#c9772e'); V(x + 2, 8, 20, '#f0a050'); P(x + 2, 8, '#ffd8a0');
      P(x, 8, K); P(x, 20, K);
    }
    // emitter tip
    R(30, 12, 2, 4, DARK[2]); P(31, 13, CYAN_HI); P(31, 14, WHITE); P(30, 12, DARK[0]);
    // grip + trigger + fore handle
    R(8, 19, 3, 7, DARK[2]); V(8, 19, 25, DARK[0]); V(10, 19, 25, DARK[4]);
    P(12, 21, STEEL[2]); H(12, 13, 20, STEEL[3]);
    R(20, 20, 3, 4, DARK[2]); V(20, 20, 23, DARK[0]);
  } else if (n === 8) {
    // THUMPER: revolving 6-shot grenade launcher, olive drum with brass shells, fat barrel
    g.translate(-1, 1);
    // wire stock with butt pad
    H(3, 8, 12, DARK[1]); H(3, 8, 18, DARK[3]); V(3, 12, 18, DARK[1]); V(2, 11, 19, DARK[2]);
    P(4, 14, DARK[2]); P(5, 15, DARK[3]);
    // frame
    slab(7, 10, 6, 9, GUN);
    // revolving drum: stacked chamber rings and a brass shell band
    slab(12, 8, 8, 12, OLIVE);
    H(12, 19, 11, OLIVE[3]); H(12, 19, 16, OLIVE[3]);
    H(13, 18, 13, BRASS_HI); H(13, 18, 14, BRASS); H(13, 18, 15, BRASS_DK);
    V(12, 8, 19, OLIVE[1]); V(19, 8, 19, OLIVE[4]);
    P(14, 12, K); P(17, 12, K); P(15, 17, K); P(18, 17, K);
    // rail + red dot sight
    H(8, 21, 7, DARK[1]); R(9, 5, 3, 2, DARK[2]); P(10, 5, '#ff5a4a'); H(9, 11, 5, DARK[0]);
    // barrel (fat) + muzzle collar + red-tipped shell peeking out
    H(20, 29, 10, GUN[0]); R(20, 11, 10, 5, GUN[2]); H(20, 29, 11, GUN[1]); H(20, 29, 15, GUN[4]); H(20, 29, 16, GUN[4]);
    V(28, 9, 17, DARK[2]); V(29, 9, 17, DARK[4]); P(28, 9, DARK[0]);
    R(30, 12, 2, 3, '#c23a2a'); P(30, 12, '#ff7a5e'); P(31, 13, '#ffd84a');
    for (const x of [22, 25]) V(x, 12, 14, GUN[3]);
    // grip + fore handle
    R(8, 19, 3, 7, DARK[2]); V(8, 19, 25, DARK[0]); V(10, 19, 25, DARK[4]);
    P(11, 21, STEEL[2]);
    R(22, 17, 3, 5, DARK[2]); V(22, 17, 21, DARK[0]); H(22, 24, 17, DARK[1]);
  } else if (n === 9) {
    // C4 CHARGE: plastic brick wrapped in tape, red countdown readout, blinking LED, antenna, wires
    g.translate(0, 1);
    // brick body
    const TAN = ['#e8dca0', '#d3c685', '#b7a86a', '#8f8248', '#5f5428'];
    slab(5, 12, 22, 14, TAN);
    // tape bands
    for (const x of [9, 22]) { R(x, 12, 2, 14, '#2a2d33'); V(x, 12, 25, '#454b55'); P(x + 1, 25, K); }
    // electronics plate
    slab(12, 9, 9, 4, DARK); H(13, 19, 10, DARK[0]);
    // red timer display
    R(13, 14, 8, 5, '#14070a'); H(13, 20, 14, '#3a1015');
    const seg = [[14, 15, 2], [14, 17, 2], [17, 15, 2], [17, 17, 2]];
    for (const [x, y, w] of seg) { H(x, x + w - 1, y, '#ff3a2a'); H(x, x + w - 1, y + 1, '#c01c14'); }
    P(16, 16, '#ff9a8a'); P(16, 18, '#ff9a8a');
    // LED + antenna
    R(23, 10, 2, 2, '#5ad46a'); P(23, 10, '#caffd0');
    V(25, 2, 9, DARK[2]); V(26, 2, 9, DARK[4]); R(24, 0, 3, 2, '#ff3a2a'); P(24, 0, '#ff9a8a');
    // wires leaving the plate and trailing over the front edge
    H(7, 11, 10, '#e04a34'); V(7, 10, 12, '#e04a34'); H(7, 11, 9, '#4cb8ff'); P(6, 9, '#4cb8ff'); P(6, 10, '#e04a34');
    P(11, 11, '#ffd84a'); P(10, 11, '#ffd84a'); V(6, 11, 12, '#ffd84a');
    // stencilled "C4"
    for (const [x, y] of [[8, 20], [9, 20], [10, 20], [8, 21], [8, 22], [8, 23], [8, 24], [9, 24], [10, 24]]) P(x, y, '#5f5428');
    for (const [x, y] of [[13, 20], [13, 21], [13, 22], [14, 22], [15, 22], [15, 20], [15, 21], [15, 23], [15, 24]]) P(x, y, '#5f5428');
    // warning chevron stripe
    for (let x = 0; x < 6; x++) { P(25 - x, 25, '#ffd84a'); }
  } else if (n === 10) {
    // CHAINSAW: orange engine block, black rear loop + top handle, steel bar with a toothed chain
    g.translate(0, 1);
    // engine
    slab(5, 9, 12, 11, ORANGE);
    H(6, 15, 13, ORANGE[3]); H(7, 12, 15, WHITE); H(7, 12, 16, '#ced6de');
    R(12, 16, 3, 2, DARK[3]); P(12, 16, DARK[0]);
    // top handle hoop
    H(9, 17, 5, DARK[1]); H(9, 17, 6, DARK[3]); V(9, 6, 8, DARK[2]); V(17, 6, 8, DARK[2]); P(9, 5, DARK[0]);
    // rear handle loop + trigger
    V(2, 11, 22, DARK[2]); V(3, 11, 22, DARK[3]); H(2, 6, 22, DARK[3]); H(2, 5, 11, DARK[1]); P(2, 11, DARK[0]);
    R(4, 13, 2, 6, DARK[3]); P(4, 13, DARK[0]);
    P(1, 15, '#ff5a4a'); P(1, 16, '#c01c14');           // pull-start grip
    P(8, 12, '#2a2d33'); P(9, 12, '#2a2d33');            // fuel cap
    // hand guard / chain brake
    R(16, 8, 2, 12, '#ffd84a'); V(16, 8, 19, '#fff0a0'); V(17, 8, 19, '#c99a1c'); H(16, 17, 11, K); H(16, 17, 16, K);
    // bar + toothed chain (outer teeth alternate dark / light)
    H(18, 28, 11, STEEL[3]); H(18, 28, 18, STEEL[4]);
    R(18, 12, 11, 6, STEEL[1]); H(18, 28, 12, STEEL[0]); H(18, 28, 14, STEEL[2]); H(18, 28, 15, STEEL[3]); H(18, 28, 17, STEEL[2]);
    for (let x = 19; x <= 29; x += 2) { P(x, 10, '#2c2f36'); P(x, 19, '#2c2f36'); }
    for (let x = 18; x <= 28; x += 2) { P(x, 10, STEEL[2]); P(x, 19, STEEL[2]); }
    V(29, 12, 17, STEEL[2]); P(29, 11, STEEL[3]); P(29, 18, STEEL[4]); P(30, 13, STEEL[3]); P(30, 14, STEEL[3]); P(30, 15, STEEL[4]); P(30, 16, STEEL[4]);
    P(30, 11, '#2c2f36'); P(30, 18, '#2c2f36'); P(31, 14, STEEL[4]);
    // little flying sparks off the tip
    P(31, 11, '#ffd84a'); P(30, 9, '#ff8a3c'); P(31, 18, '#ffd84a');
  } else if (n === 11) {
    // PLASMA CANNON: violet armour, teal energy cell and coils, glowing orb in the muzzle
    g.translate(-1, 1);
    const VIO = ['#a592e8', '#7d68c8', '#4f3f8e', '#382c6a', '#20183f'];
    const TEAL = '#38ffd8', TEAL_DK = '#12a98e', TEAL_HI = '#c8fff2';
    // rear stock block with vents
    slab(2, 10, 7, 9, VIO); H(3, 7, 13, VIO[3]); H(3, 7, 15, VIO[3]); V(2, 11, 17, VIO[0]);
    P(4, 14, TEAL); P(5, 14, TEAL_HI); P(6, 14, TEAL);
    // main housing
    slab(9, 9, 8, 11, VIO); V(9, 10, 18, VIO[0]);
    H(10, 15, 14, VIO[4]); P(12, 11, TEAL); P(13, 11, TEAL_DK);
    // energy cell on top
    R(8, 4, 11, 4, '#0f3a36'); H(9, 17, 5, TEAL); H(9, 17, 6, TEAL_DK); H(10, 15, 5, TEAL_HI);
    V(8, 4, 7, VIO[1]); V(18, 4, 7, VIO[1]); H(8, 18, 4, VIO[0]); H(8, 18, 8, VIO[4]);
    for (const x of [11, 14]) V(x, 5, 6, '#0f3a36');
    // barrel with glowing coils
    slab(17, 11, 10, 7, GUN); V(17, 11, 17, GUN[0]);
    for (const x of [19, 22, 25]) { V(x, 10, 18, TEAL_DK); V(x + 1, 10, 18, TEAL); P(x + 1, 13, TEAL_HI); P(x + 1, 14, TEAL_HI); P(x, 10, K); }
    // flared emitter
    R(27, 9, 3, 10, VIO[3]); V(27, 9, 18, VIO[1]); V(29, 9, 18, VIO[4]); P(27, 9, VIO[0]);
    // plasma orb
    R(29, 12, 3, 5, TEAL); P(29, 12, TEAL_DK); P(31, 12, TEAL_DK); P(29, 16, TEAL_DK); P(31, 16, TEAL_DK);
    R(30, 13, 2, 3, TEAL_HI); P(31, 14, WHITE); P(30, 14, WHITE);
    P(31, 10, TEAL); P(31, 19, TEAL); P(32 - 1, 8, TEAL_DK);
    // grip + fore handle
    R(10, 19, 3, 7, DARK[2]); V(10, 19, 25, DARK[0]); V(12, 19, 25, DARK[4]);
    P(13, 21, TEAL);
    R(19, 18, 3, 5, DARK[2]); V(19, 18, 22, DARK[0]);
  }
  g.restore();
}
