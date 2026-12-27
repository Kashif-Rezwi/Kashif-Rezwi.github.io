// ---------------------------------------------------------------------------
// 13-inch MacBook Air (M3/M4) — Headless base industrial-design dimensions (mm)
// Official closed size: 304.1 × 215.0 × 11.3 mm; headless base height: 8.80 mm
// (1.15 mm rubber feet + 7.65 mm slim fanless aluminum unibody).
// ---------------------------------------------------------------------------
export const MM = 0.001;
export const W = 304.1;
export const D = 215.0;
export const HX = W / 2; // 152.05 mm
export const HZ = D / 2; // 107.50 mm
export const CORNER_R = 13.6;

export const DECK_Y = 8.80;
export const BOTTOM_Y = 1.15;
export const WELL_FLOOR_Y = 6.85;
export const WELL_LATTICE_Y = 8.22;
export const KEY_BASE_Y = 8.00;
export const KEY_HEIGHT = 1.48;
export const TP_Y = 8.46;

// Keyboard layout (14.5u × 18.6 mm pitch = 269.7 mm; all 6 rows align flush).
export const PITCH_X = 18.6;
export const PITCH_Z = 18.2;
export const KEY_GAP_X = 2.40;
export const KEY_GAP_Z = 2.36;
export const KEY_CORNER_R = 1.42;                              // Real 13" MacBook Air M4 keycap corner radius
export const KEY_CUTOUT_PAD = 0.42;                            // Uniform dark scissor-pocket gap around every keycap
export const CUTOUT_CORNER_R = KEY_CORNER_R + KEY_CUTOUT_PAD;  // 1.84 mm (concentric with keycap corner radius)
export const ROW_UNITS = 14.5;
export const KB_LEFT = -(ROW_UNITS * PITCH_X) / 2;             // -134.85 mm
export const ROW_Z = [-84.5, -66.3, -48.1, -29.9, -11.7, 6.5];

// Exact outermost keycap & key-cutout bounds derived from layout constants.
export const KB_KEY_X0 = KB_LEFT + KEY_GAP_X / 2;              // -133.65 mm
export const KB_KEY_X1 = -KB_KEY_X0;                           // +133.65 mm
export const KB_KEY_Z0 = ROW_Z[0] - (PITCH_Z - KEY_GAP_Z) / 2; // -92.42 mm
export const KB_KEY_Z1 = ROW_Z[5] + (PITCH_Z - KEY_GAP_Z) / 2; // +14.42 mm
export const KB_CUT_X0 = KB_KEY_X0 - KEY_CUTOUT_PAD;           // -134.07 mm
export const KB_CUT_X1 = KB_KEY_X1 + KEY_CUTOUT_PAD;           // +134.07 mm
export const KB_CUT_Z0 = KB_KEY_Z0 - KEY_CUTOUT_PAD;           // -92.84 mm
export const KB_CUT_Z1 = KB_KEY_Z1 + KEY_CUTOUT_PAD;           // +14.84 mm

// Authentic 13" MacBook Air M4 recessed keyboard cavity:
// uniform 2.85 mm margin around all 4 sides (1.50 mm flat recessed shoulder + 1.35 mm sculpted bevel wall)
// with strictly concentric corner arcs sharing the exact center of the 4 corner keys (Esc, Touch ID, Fn, Right).
export const WELL_SHOULDER = 1.50;
export const WELL_BEVEL = 1.35;
export const WELL_MARGIN = WELL_SHOULDER + WELL_BEVEL;         // 2.85 mm uniform on all 4 sides
export const WELL_X0 = KB_CUT_X0 - WELL_MARGIN;                // -136.92 mm (safely inside -arcX = -138.45 mm)
export const WELL_X1 = KB_CUT_X1 + WELL_MARGIN;                // +136.92 mm
export const WELL_Z0 = KB_CUT_Z0 - WELL_MARGIN;                // -95.69 mm (8.61 mm below HINGE_Z_CUT)
export const WELL_Z1 = KB_CUT_Z1 + WELL_MARGIN;                // +17.69 mm (4.11 mm above trackpad)
export const WELL_HX = (WELL_X1 - WELL_X0) / 2;
export const WELL_HZ = (WELL_Z1 - WELL_Z0) / 2;
export const WELL_CX = (WELL_X0 + WELL_X1) / 2;
export const WELL_CZ = (WELL_Z0 + WELL_Z1) / 2;
export const WELL_INNER_CORNER_R = CUTOUT_CORNER_R + WELL_SHOULDER; // 3.34 mm (concentric)
export const WELL_CORNER_R = WELL_INNER_CORNER_R + WELL_BEVEL;      // 4.69 mm (concentric)
export const WELL_CORNER_SEGS = 8;
export const CUTOUT_CORNER_SEGS = 3;

// Hollow-center perimeter backlight diffusion plane padding around each 1u skill key.
export const DIFFUSER_PAD = 1.75;

// Official 13-inch MacBook Air (M2/M3/M4) Force Touch glass trackpad dimensions:
// 128.0 × 80.0 mm centered at z = +62.15 mm ([+22.15 .. +102.15 mm], 5.35 mm behind front edge,
// 2.80 mm behind the 54.5 mm thumb scoop, 4.46 mm below keywell rim), 4.20 mm corner radius.
export const TP_W = 128.0;
export const TP_D = 80.0;
export const TP_Z = 62.15; // [+22.15, +102.15]
export const TP_CORNER_R = 4.20;
export const TP_CORNER_SEGS = 8;
export const TP_BEVEL_IN = 0.14; // CNC-machined micro-chamfer around aluminum trackpad recess
export const TP_GLASS_IN = 0.28; // Authentic continuous ~0.14 mm shadowed machined seam inside aluminum bevel

// Rear hinge cutout, acoustic spine, and flanking clutch barrel boundaries.
export const HINGE_X0 = -116.20;
export const HINGE_X1 = 116.20;
export const HINGE_Z_CUT = -(HZ - 3.60); // -103.90 mm (exact 3.60 mm M4 rear deck cutout)
export const HINGE_Z0 = -(HZ - 0.16);    // -107.34 mm rear rim alignment
export const HINGE_CRADLE_Y = 3.25;      // continuous lower aluminum rear chin height
export const CLUTCH_INNER_X = 101.60;    // exact inner boundary between anodized clutch barrels & black acoustic spine
export const SPINE_TOP_Z = -104.70;
export const SPINE_TOP_Y = 8.18;
export const SPINE_BOT_Z = -106.55;
export const SPINE_BOT_Y = 4.95;

// Left/right sidewall port coordinates and CNC window dimensions.
export const PORT_Y = 6.10;
export const MAGSAFE_Z = -84.50;
export const TB1_Z = -65.60;
export const TB2_Z = -50.40;
export const JACK_Z = -83.65;
export const JACK_Y = 5.72;

// Exact CNC port window bounds on the flat vertical sidewalls (y in [3.80 .. 8.64 mm]):
// Both Thunderbolt 4 ports and the 3.5 mm headphone jack share the exact top Y = 7.64 mm line (1.16 mm below DECK_Y).
export const TB_APERTURE_HW = 4.20;             // 8.40 mm Thunderbolt / USB 4 opening width
export const TB_APERTURE_HH = 1.32;             // 2.64 mm Thunderbolt / USB 4 opening height
export const TB_CHAMFER = 0.22;                 // CNC micro-chamfer rim around each USB-C aperture
export const TB_WIN_HW = TB_APERTURE_HW + TB_CHAMFER; // 4.42 mm
export const TB_WIN_HH = TB_APERTURE_HH + TB_CHAMFER; // 1.54 mm -> y in [4.56 .. 7.64 mm]
export const JACK_BORE_R = 1.66;                // 3.32 mm dark acoustic bushing outer radius (3.5 mm nominal jack)
export const JACK_CHAMFER = 0.26;               // CNC counterbore chamfer lip
export const JACK_WIN_R = JACK_BORE_R + JACK_CHAMFER; // 1.92 mm -> y in [3.80 .. 7.64 mm]

export const LEFT_PORT_ZS = [
  TB1_Z - TB_WIN_HW, TB1_Z + TB_WIN_HW,
  TB2_Z - TB_WIN_HW, TB2_Z + TB_WIN_HW,
];
export const RIGHT_PORT_ZS = [
  JACK_Z - JACK_WIN_R, JACK_Z + JACK_WIN_R,
];

// Four circular MacBook Air rubber feet aligned directly beneath MagSafe 3 & 3.5 mm Jack (z = ±82.45 mm).
export const FOOT_COORDS = [
  [-122.0, -82.45],
  [122.0, -82.45],
  [-122.0, 82.45],
  [122.0, 82.45],
];

// Exact 13-inch MacBook Air (M4/M5) 54.5 mm front thumb bevel & 232.4 mm rear hinge stations.
export const SCOOP_HX = 27.25;
export const SCOOP_FLAT_HX = 18.25;
export const SCOOP_IN = 2.55;
export const SCOOP_DROP = 3.25;
export const SCOOP_Z_EDGE = HZ - 0.16;
export const SCOOP_Z_BACK = HZ - SCOOP_IN; // 104.95 mm (2.80 mm solid bridge ahead of trackpad)
export const SCOOP_XS = [
  -27.25, -27.10, -26.85, -26.50, -26.00, -25.40, -24.60, -23.70, -22.60, -21.20, -19.80, -18.25,
  -12, -6, 0, 6, 12,
  18.25, 19.80, 21.20, 22.60, 23.70, 24.60, 25.40, 26.00, 26.50, 26.85, 27.10, 27.25,
];
export const REAR_XS = [-116.20, -116.12, -115.95, -101.60, 0, 101.60, 115.95, 116.12, 116.20];
