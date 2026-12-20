/* ArenaX city tables: the entry-fee picker shared by the dashboard and every game.
   Each game has eight cities, one per entry fee (5 to 1000 AX). The art is drawn
   in code as small SVG postcards, so there is nothing to download.

   AxCities.open({ game, mode, balance, selected, allowFree, loadCounts, onPick, onCancel, onGetAx })
   AxCities.find(game, fee)      -> city for that fee (or a neutral table for custom fees)
   AxCities.art(game, city)      -> data: URI of the postcard
   AxCities.ticketHTML(game, fee)-> the "table ticket" used on the confirm step */
(function () {
  'use strict';

  /* ---------- tables ---------- */
  // [city, entry fee, landmark, sky]
  const TABLES = {
    pool: [['London', 5, 'bigben', 'dawn'], ['Sydney', 10, 'opera', 'ocean'], ['Las Vegas', 25, 'wheel', 'neon'], ['Tokyo', 50, 'tokyo', 'dusk'],
      ['Shanghai', 100, 'pearl', 'royal'], ['Paris', 250, 'eiffel', 'ember'], ['Dubai', 500, 'burj', 'night'], ['Monaco', 1000, 'palace', 'gold']],
    ludo: [['Murree', 5, 'mountains', 'dawn'], ['Peshawar', 10, 'gate', 'desert'], ['Faisalabad', 25, 'clock', 'dusk'], ['Islamabad', 50, 'petals', 'ocean'],
      ['Lahore', 100, 'fort', 'ember'], ['Karachi', 250, 'harbour', 'night'], ['Istanbul', 500, 'galata', 'royal'], ['Dubai', 1000, 'burj', 'gold']],
    carrom: [['Goa', 5, 'palms', 'ocean'], ['Kathmandu', 10, 'mountains', 'dawn'], ['Jaipur', 25, 'arcade', 'ember'], ['Delhi', 50, 'arch', 'desert'],
      ['Mumbai', 100, 'gate', 'dusk'], ['Kuala Lumpur', 250, 'twins', 'royal'], ['Singapore', 500, 'sands', 'night'], ['Doha', 1000, 'harbour', 'gold']],
    chess: [['Havana', 5, 'palms', 'dusk'], ['Reykjavik', 10, 'mountains', 'aurora'], ['Prague', 25, 'castle', 'dawn'], ['Vienna', 50, 'wheel', 'ember'],
      ['Berlin', 100, 'columns', 'ocean'], ['Budapest', 250, 'bridge', 'royal'], ['New York', 500, 'empire', 'night'], ['Moscow', 1000, 'kremlin', 'gold']],
    checkers: [['Marrakesh', 5, 'gate', 'desert'], ['Cairo', 10, 'pyramids', 'dusk'], ['Athens', 25, 'temple', 'ocean'], ['Rome', 50, 'colosseum', 'ember'],
      ['Madrid', 100, 'palace', 'dawn'], ['Amsterdam', 250, 'windmill', 'royal'], ['San Francisco', 500, 'bridge', 'night'], ['Edinburgh', 1000, 'castle', 'gold']],
    hockey: [['Helsinki', 5, 'harbour', 'aurora'], ['Oslo', 10, 'mountains', 'night'], ['Montreal', 25, 'wheel', 'neon'], ['Toronto', 50, 'cn', 'royal'],
      ['Stockholm', 100, 'galata', 'ocean'], ['Seoul', 250, 'namsan', 'dusk'], ['Los Angeles', 500, 'palms', 'ember'], ['Hong Kong', 1000, 'sands', 'gold']]
  };
  const GAMES = {
    pool: { name: '8 Ball Pool', noun: 'Pool hall', acc: '#2fbf87' },
    ludo: { name: 'Ludo Stars', noun: 'Ludo house', acc: '#ff6b5e' },
    carrom: { name: 'Carrom Clash', noun: 'Carrom club', acc: '#e0a15a' },
    chess: { name: 'Chess Royale', noun: 'Chess hall', acc: '#c9d2e8' },
    checkers: { name: 'Checkers Clash', noun: 'Checkers den', acc: '#ff7b6b' },
    hockey: { name: 'Glow Hockey', noun: 'Glow rink', acc: '#5ce1ff' }
  };
  const key = (g) => {
    g = String(g || '').toLowerCase();
    if (/pool/.test(g)) return 'pool';
    if (/hockey/.test(g)) return 'hockey';
    return GAMES[g] ? g : 'pool';
  };
  const tables = (g) => TABLES[key(g)].map(([name, fee, mark, sky]) => ({ name, fee, mark, sky }));
  const FREE = { name: 'Friendly', fee: 0, mark: 'palms', sky: 'ocean', free: true };
  function find(g, fee) {
    fee = Number(fee) || 0;
    if (!fee) return FREE;
    const all = tables(g), exact = all.find((c) => c.fee === fee);
    if (exact) return exact;
    const below = all.filter((c) => c.fee < fee).pop() || all[0];
    return { name: 'Private table', fee, mark: below.mark, sky: below.sky, custom: true };
  }

  /* ---------- art ---------- */
  // top, middle, horizon, sun, far buildings, landmark, lit windows
  const SKY = {
    dawn: ['#1b2850', '#6a79b4', '#f6bd94', '#fff1cf', '#46558a', '#141c3a', '#ffdca6'],
    dusk: ['#1c1140', '#74307a', '#f4935a', '#ffd796', '#43205a', '#170c2b', '#ffc873'],
    night: ['#060b22', '#173069', '#4f80d8', '#eef4ff', '#1a3470', '#070d22', '#ffd97c'],
    neon: ['#10062c', '#531296', '#f04ba8', '#ffb0e6', '#45148a', '#120630', '#7df4ff'],
    desert: ['#361808', '#ab5420', '#f7bd5c', '#fff2c0', '#7a3b16', '#2e1407', '#ffdf98'],
    ocean: ['#052a38', '#12798f', '#82e6d6', '#f8ffe6', '#115a70', '#05252f', '#ffe59a'],
    aurora: ['#040d1c', '#0d4555', '#37eaa8', '#dbffee', '#103a4b', '#050f1b', '#b0ffdf'],
    ember: ['#22070b', '#8a1e2d', '#ff8550', '#ffe3a8', '#641829', '#21070a', '#ffcb7a'],
    royal: ['#100829', '#45299f', '#b08cff', '#fff4cc', '#2f1b70', '#0e0627', '#ffd97c'],
    gold: ['#160d02', '#6b450b', '#f2c45a', '#fff8d8', '#4a3008', '#170e03', '#ffeab0']
  };
  const G = 170; // ground line
  const R = (x, y, w, h, f, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${f}"/>`;
  const P = (d, f, x) => `<path d="${d}" fill="${f}"${x || ''}/>`;
  const C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const S = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const win = (x, y, cols, rows, gx, gy, f, w, h) => {
    let o = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r * 7 + c * 5 + x) % 4) o += R(x + c * gx, y + r * gy, w || 3, h || 4, f);
    return o;
  };
  const arch = (x, y, w, h, f) => P(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`, f);

  const MARK = {
    bigben: (L, H) => R(174, 132, 104, 38, L) + [186, 206, 226, 246, 266].map((x) => P(`M${x - 5} 132L${x} 116L${x + 5} 132Z`, L)).join('') + win(182, 140, 9, 2, 10, 11, H) +
      R(142, 72, 32, 98, L) + R(138, 64, 40, 9, L) + P('M141 64L158 22L175 64Z', L) + R(157, 12, 2, 12, L) + C(158, 88, 11, H) + S('M158 88V81M158 88L163 91', L, 1.8) + win(149, 108, 3, 4, 8, 13, H, 3, 7),
    opera: (L, H) => R(78, 158, 170, 12, L) + P('M92 158Q98 108 148 90Q142 130 140 158Z', L) + P('M124 158Q134 88 198 72Q182 120 180 158Z', L) + P('M172 158Q184 108 236 98Q222 132 220 158Z', L) +
      P('M110 158Q116 126 142 108Q134 136 133 158Z', H, ' opacity=".55"') + P('M146 158Q154 112 188 92Q174 130 172 158Z', H, ' opacity=".8"') + P('M190 158Q198 126 226 112Q214 138 212 158Z', H, ' opacity=".55"'),
    wheel: (L, H) => { let o = S('M160 96L132 170M160 96L188 170', L, 7) + `<circle cx="160" cy="96" r="60" fill="none" stroke="${L}" stroke-width="6"/><circle cx="160" cy="96" r="50" fill="none" stroke="${H}" stroke-width="1.6" opacity=".7"/>`; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = 160 + Math.cos(a) * 60, y = 96 + Math.sin(a) * 60; o += S(`M160 96L${x.toFixed(1)} ${y.toFixed(1)}`, L, 2) + C(x.toFixed(1), y.toFixed(1), 6.5, L) + C(x.toFixed(1), y.toFixed(1), 3.6, H); } return o + C(160, 96, 9, L) + C(160, 96, 4, H); },
    tokyo: (L, H) => P('M160 14L165 78L192 170H176Q160 136 144 170H128L155 78Z', L) + R(145, 78, 30, 10, L, 2) + R(149, 81, 22, 3, H) + R(136, 122, 48, 8, L, 2) + R(141, 125, 38, 2.6, H) + S('M151 98L172 118M169 98L148 118M144 134L182 158M176 134L138 158', H, 1.3),
    eiffel: (L, H) => P('M160 12C163 84 176 130 204 170H184Q160 130 136 170H116C144 130 157 84 160 12Z', L) + R(144, 98, 32, 7, L) + R(147, 100, 26, 2.4, H) + R(134, 132, 52, 8, L) + R(138, 134.6, 44, 2.6, H) + S('M155 64L164 80M165 64L156 80M151 106L172 130M169 106L148 130', H, 1.2),
    pearl: (L, H) => R(158, 12, 4, 40, L) + R(154, 48, 12, 122, L) + C(160, 54, 9, L) + C(160, 54, 4.5, H) + C(160, 88, 19, L) + S('M144 88H176', H, 3) + C(160, 138, 25, L) + S('M138 138H182', H, 3.4) + S('M160 132L128 170M160 132L192 170', L, 7) + R(214, 78, 22, 92, L) + P('M214 78L225 56L236 78Z', L) + win(218, 86, 3, 8, 6, 10, H),
    burj: (L, H) => P('M160 8L162.5 54H167V84H173V112H180V138H187V170H133V144H140V120H147V96H153V66H157.5Z', L) + [66, 84, 96, 112, 120, 138, 150, 160].map((y, i) => R(155 - i, y + 4, 10 + i * 2, 1.8, H)).join('') + R(206, 112, 24, 58, L) + R(236, 126, 20, 44, L) + R(92, 118, 26, 52, L) + win(210, 118, 3, 5, 6, 10, H) + win(96, 124, 4, 4, 6, 11, H),
    palace: (L, H) => R(76, 116, 168, 54, L) + R(138, 94, 44, 76, L) + P('M138 94Q160 60 182 94Z', L) + R(159, 58, 2, 14, L) + P('M161 58L173 62L161 66Z', H) + [[76, 22], [222, 22]].map(([x, w]) => R(x, 100, w, 70, L) + P(`M${x - 2} 100Q${x + w / 2} 74 ${x + w + 2} 100Z`, L)).join('') + [106, 120, 190, 204].map((x) => arch(x, 130, 9, 24, H)).join('') + arch(151, 126, 18, 44, H) + [83, 229].map((x) => arch(x, 114, 8, 18, H)).join('') + C(160, 104, 6, H),
    mountains: (L, H) => P('M20 170L92 84L122 118L176 44L262 170Z', L) + P('M190 170L238 98L300 170Z', L) + P('M176 44L158 69L168 76L176 66L186 78L196 73Z', H) + P('M92 84L78 101L88 104L94 98L102 106L107 101Z', H, ' opacity=".8"') + P('M238 98L228 113L236 116L242 110L249 112Z', H, ' opacity=".7"') + [70, 108, 206, 236].map((x, i) => P(`M${x} 170V${156 - i % 2 * 5}L${x + 10} ${147 - i % 2 * 5}L${x + 20} ${156 - i % 2 * 5}V170Z`, L) + R(x + 7, 160, 5, 5, H)).join(''),
    gate: (L, H) => P('M98 170V72H222V170H186V132a26 26 0 0 0-52 0V170Z', L) + [84, 212].map((x) => R(x, 58, 24, 112, L) + P(`M${x - 2} 58Q${x + 12} 34 ${x + 26} 58Z`, L) + R(x + 11, 30, 2, 12, L) + arch(x + 7, 76, 10, 22, H)).join('') + [112, 126, 140, 154, 168, 182, 196].map((x) => R(x, 64, 8, 9, L)).join('') + S('M130 132a30 30 0 0 1 60 0', H, 2) + [116, 198].map((x) => arch(x, 88, 9, 18, H)).join(''),
    arch: (L, H) => P('M112 170V54H208V170H182V122a22 22 0 0 0-44 0V170Z', L) + R(106, 48, 108, 9, L) + R(118, 38, 84, 11, L) + R(132, 30, 56, 9, L) + S('M134 122a26 26 0 0 1 52 0', H, 2) + R(120, 70, 80, 2.4, H) + [118, 190].map((x) => arch(x, 120, 12, 30, H)).join('') + C(160, 82, 5, H),
    clock: (L, H) => R(142, 60, 36, 110, L) + R(137, 54, 46, 8, L) + P('M141 54Q160 20 179 54Z', L) + R(159, 14, 2, 18, L) + C(160, 78, 12, H) + S('M160 78V70M160 78L166 81', L, 1.8) + R(116, 138, 88, 32, L) + [122, 182].map((x) => arch(x, 146, 14, 24, H)).join('') + arch(151, 136, 18, 34, H) + arch(153, 100, 14, 24, H) + R(72, 148, 40, 22, L) + R(210, 144, 44, 26, L) + win(76, 154, 5, 1, 8, 8, H) + win(214, 151, 5, 1, 8, 8, H),
    petals: (L, H) => P('M160 170C92 156 76 94 98 54C138 82 156 124 160 170Z', L) + P('M160 170C228 156 244 94 222 54C182 82 164 124 160 170Z', L) + P('M160 170C126 138 128 84 160 40C192 84 194 138 160 170Z', L) + S('M160 162C138 134 140 92 160 58C180 92 182 134 160 162', H, 1.8) + S('M106 72C112 112 132 144 152 160M214 72C208 112 188 144 168 160', H, 1.8) + R(96, 162, 128, 8, L) + P('M159 96l2.5 6h6l-5 4 2 6-5.500-3.600-5.500 3.600 2-6-5-4h6Z', H),
    fort: (L, H) => [92, 188].map((x) => P(`M${x} 170V84Q${x + 20} 72 ${x + 40} 84V170Z`, L) + R(x - 3, 78, 46, 8, L) + [0, 11, 22, 33].map((d) => R(x + d, 71, 7, 8, L)).join('') + P(`M${x + 8} 70Q${x + 20} 42 ${x + 32} 70Z`, L) + R(x + 19, 36, 2, 12, L) + [98, 122].map((y) => arch(x + 8, y, 9, 15, H) + arch(x + 23, y, 9, 15, H)).join('')).join('') + R(130, 92, 60, 78, L) + [132, 144, 156, 168, 180].map((x) => R(x, 85, 8, 8, L)).join('') + arch(143, 112, 34, 58, H) + arch(148, 120, 24, 50, L) + R(54, 122, 40, 48, L) + R(228, 122, 40, 48, L),
    harbour: (L, H) => [[60, 112, 26], [90, 84, 24], [118, 102, 22], [144, 50, 30], [178, 76, 26], [208, 98, 24], [236, 118, 26]].map(([x, y, w], i) => R(x, y, w, G - y, L, i === 3 ? 4 : 0) + win(x + 5, y + 8, Math.floor((w - 6) / 6), Math.floor((G - y - 12) / 10), 6, 10, H)).join('') + R(158, 26, 2, 26, L) + P('M90 84L114 70V84Z', L) + P('M178 76Q191 56 204 76Z', L),
    galata: (L, H) => R(136, 80, 48, 90, L) + R(130, 70, 60, 11, L, 2) + P('M134 70L160 18L186 70Z', L) + R(159, 8, 2, 14, L) + [139, 150, 161, 172].map((x) => arch(x, 73, 6, 7, H)).join('') + [144, 158, 172].map((x) => arch(x - 2, 98, 7, 14, H)).join('') + [144, 172].map((x) => arch(x - 2, 128, 7, 14, H)).join('') + [[76, 138, 28], [106, 126, 28], [186, 130, 30], [218, 142, 28]].map(([x, y, w]) => P(`M${x} 170V${y}L${x + w / 2} ${y - 11}L${x + w} ${y}V170Z`, L) + win(x + 5, y + 8, 3, 2, 8, 12, H)).join(''),
    palms: (L, H) => P('M40 170Q110 138 180 152T300 170Z', L) + [[112, 62, -10], [196, 44, 12], [242, 92, 8]].map(([x, y, b]) => S(`M${x - b} 166Q${x + b * .6} ${(y + 166) / 2} ${x} ${y}`, L, 6) + [[-34, 2], [-28, -16], [-8, -25], [14, -24], [30, -12], [34, 6]].map(([dx, dy]) => P(`M${x} ${y}Q${x + dx * .55} ${y + dy - 10} ${x + dx} ${y + dy + 10}Q${x + dx * .5} ${y + dy * .5 + 1} ${x} ${y}Z`, L)).join('')).join('') + [140, 156, 172].map((x, i) => P(`M${x} 160V${144 - i % 2 * 4}L${x + 7} ${137 - i % 2 * 4}L${x + 14} ${144 - i % 2 * 4}V160Z`, L) + R(x + 5, 148, 4, 5, H)).join(''),
    arcade: (L, H) => [[90, 138, 140, 32], [102, 112, 116, 28], [116, 86, 88, 28], [132, 62, 56, 26]].map(([x, y, w, h], i) => R(x, y, w, h, L) + P(`M${x - 4} ${y}h${w + 8}v4h-${w + 8}Z`, L) + Array.from({ length: 9 - i * 2 }, (_, k) => arch(x + 7 + k * ((w - 14) / (9 - i * 2)), y + 9, 8, 15, H)).join('')).join('') + P('M134 62Q160 24 186 62Z', L) + [98, 112, 208, 222].map((x, i) => P(`M${x - 7} ${i % 3 ? 86 : 112}Q${x} ${i % 3 ? 70 : 96} ${x + 7} ${i % 3 ? 86 : 112}Z`, L)).join('') + R(159, 22, 2, 20, L),
    twins: (L, H) => [128, 192].map((x) => P(`M${x} 14L${x + 2} 50H${x + 7}V66H${x + 12}V88H${x + 16}V170H${x - 16}V88H${x - 12}V66H${x - 7}V50H${x - 2}Z`, L) + [72, 94, 104, 114, 130, 140, 150, 160].map((y) => R(x - (y < 88 ? 8 : 12), y, y < 88 ? 16 : 24, 1.9, H)).join('')).join('') + R(140, 112, 40, 8, L) + R(142, 115, 36, 2, H) + S('M160 120L146 138M160 120L174 138', L, 2.4) + R(76, 128, 28, 42, L) + R(216, 122, 30, 48, L) + win(80, 134, 4, 3, 6, 11, H) + win(220, 128, 4, 4, 6, 10, H),
    sands: (L, H) => [98, 146, 194].map((x) => P(`M${x} 170L${x + 5} 76H${x + 25}L${x + 30} 170Z`, L) + win(x + 8, 84, 3, 8, 6, 10, H)).join('') + P('M82 76Q160 54 250 70Q246 82 236 82H92Q84 82 82 76Z', L) + S('M94 76H234', H, 2) + R(54, 128, 28, 42, L) + R(236, 116, 26, 54, L) + win(58, 134, 4, 3, 6, 11, H) + win(240, 122, 3, 4, 7, 11, H),
    castle: (L, H) => P('M40 170Q70 138 110 132H214Q256 140 282 170Z', L) + R(106, 104, 112, 34, L) + [[98, 78, 22], [130, 58, 20], [158, 44, 24], [200, 70, 22]].map(([x, y, w]) => R(x, y, w, 136 - y, L) + P(`M${x - 3} ${y}L${x + w / 2} ${y - 28}L${x + w + 3} ${y}Z`, L) + arch(x + w / 2 - 3.500, y + 10, 7, 13, H)).join('') + [112, 122, 184, 192].map((x) => R(x, 98, 6, 7, L)).join('') + arch(154, 114, 14, 24, H) + win(112, 114, 4, 1, 9, 9, H) + win(180, 114, 4, 1, 9, 9, H),
    columns: (L, H) => R(88, 158, 144, 12, L) + R(92, 86, 136, 20, L) + R(86, 80, 148, 8, L) + [98, 121, 144, 167, 190, 213].map((x) => R(x, 104, 10, 56, L)).join('') + R(134, 66, 52, 15, L) + P('M140 66Q142 50 150 52L152 60L158 46L164 46L168 60L172 52Q180 50 182 66Z', L) + S('M161 48V30', L, 2) + C(161, 29, 3, H) + [111, 134, 157, 180, 203].map((x) => R(x, 108, 7, 48, H)).join('') + S('M98 96H222', H, 1.8),
    temple: (L, H) => R(76, 158, 168, 12, L) + R(84, 150, 152, 9, L) + P('M80 88L160 48L240 88Z', L) + R(84, 88, 152, 12, L) + [92, 113, 134, 155, 176, 197, 218].map((x) => R(x, 98, 11, 54, L)).join('') + [104, 125, 146, 167, 188, 209].map((x) => R(x, 102, 7, 47, H)).join('') + S('M104 82L160 55L216 82', H, 1.8) + C(160, 75, 5, H),
    bridge: (L, H) => [98, 222].map((x) => R(x - 8, 42, 5, 128, L) + R(x + 3, 42, 5, 128, L) + [52, 78, 104].map((y) => R(x - 8, y, 16, 6, L)).join('') + C(x, 38, 3.500, H)).join('') + R(10, 138, 300, 8, L) + S('M10 118Q60 112 98 46Q160 178 222 46Q260 112 310 118', L, 3.4) + [26, 42, 58, 74, 86, 114, 128, 142, 160, 178, 192, 206, 234, 246, 262, 278, 294].map((x) => { const t = (x - 98) / 124, y = x < 98 ? 46 + Math.pow((98 - x) / 88, .8) * 72 : x > 222 ? 46 + Math.pow((x - 222) / 88, .8) * 72 : 46 + (1 - Math.pow(2 * t - 1, 2)) * 66; return S(`M${x} ${y.toFixed(0)}V138`, L, 1.2); }).join('') + [22, 46, 70, 122, 146, 170, 194, 246, 270, 294].map((x) => C(x, 135, 1.900, H)).join(''),
    empire: (L, H) => R(159, 8, 2, 26, L) + P('M152 52L156 32H164L168 52Z', L) + R(146, 50, 28, 120, L) + R(136, 80, 48, 90, L) + R(124, 124, 72, 46, L) + win(150, 58, 4, 10, 6, 10, H) + win(139, 90, 1, 7, 6, 10, H) + win(177, 90, 1, 7, 6, 10, H) + win(128, 132, 2, 3, 6, 11, H) + win(186, 132, 2, 3, 6, 11, H) + [[82, 92, 26], [52, 118, 26], [206, 78, 26], [238, 108, 28]].map(([x, y, w]) => R(x, y, w, G - y, L) + win(x + 5, y + 8, 3, Math.floor((G - y - 12) / 11), 7, 11, H)).join(''),
    kremlin: (L, H) => R(138, 84, 44, 86, L) + R(144, 62, 32, 24, L) + [138, 148, 158, 168, 176].map((x) => R(x, 78, 6, 8, L)).join('') + P('M144 62L160 20L176 62Z', L) + P('M160 4l2.600 6.600 7 .4-5.500 4.400 1.900 6.700-6-3.800-6 3.800 1.900-6.700-5.500-4.400 7-.4Z', H) + C(160, 100, 11, H) + S('M160 100V93M160 100L165 103', L, 1.7) + arch(151, 132, 18, 38, H) + R(64, 136, 74, 34, L) + R(182, 136, 74, 34, L) + Array.from({ length: 6 }, (_, i) => R(66 + i * 12, 128, 7, 9, L) + R(186 + i * 12, 128, 7, 9, L)).join('') + arch(154, 68, 12, 14, H),
    pyramids: (L, H) => P('M58 170L142 60L226 170Z', L) + P('M142 60L226 170H168Z', H, ' opacity=".5"') + P('M180 170L236 98L292 170Z', L) + P('M236 98L292 170H254Z', H, ' opacity=".4"') + P('M28 170L70 118L112 170Z', L) + P('M70 118L112 170H86Z', H, ' opacity=".35"') + S('M110 102H174M92 126H193M75 148H209', L, 1.2),
    colosseum: (L, H) => P('M72 170V104Q72 88 96 80Q160 60 222 82Q250 92 250 110V170Z', L) + P('M196 74L212 94L232 92L250 112V82Z', 'none') + [[94, 98], [124, 90], [154, 88], [184, 91], [214, 99]].map(([x, y]) => arch(x - 6, y, 12, 18, H)).join('') + [86, 110, 134, 158, 182, 206, 228].map((x) => arch(x - 7, 122, 13, 18, H)).join('') + [86, 110, 134, 158, 182, 206, 228].map((x) => arch(x - 7, 148, 13, 22, H)).join(''),
    windmill: (L, H) => P('M138 170L146 84H174L182 170Z', L) + P('M143 84Q160 58 177 84Z', L) + S('M160 80L116 36M160 80L204 36M160 80L116 124M160 80L204 124', L, 4) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => P(`M${160 + a * 12} ${80 + b * 12}L${160 + a * 44} ${80 + b * 44}L${160 + a * 50 - (a === b ? a : 0) * -6} ${80 + b * 36}L${160 + a * 20} ${80 + b * 6}Z`, L)).join('') + C(160, 80, 5, H) + arch(154, 144, 12, 26, H) + arch(156, 108, 8, 14, H) + [[70, 22], [94, 24], [198, 24], [224, 22]].map(([x, w], i) => P(`M${x} 170V${134 - i % 2 * 8}L${x + w / 2} ${118 - i % 2 * 8}L${x + w} ${134 - i % 2 * 8}V170Z`, L) + win(x + 5, 142, 2, 2, 8, 12, H)).join(''),
    cn: (L, H) => R(158.500, 4, 3, 50, L) + P('M157 50H163L170 170H150Z', L) + `<ellipse cx="160" cy="76" rx="22" ry="9" fill="${L}"/>` + R(142, 74, 36, 3, H) + R(152, 50, 16, 8, L, 3) + P('M196 170V142Q222 112 248 142V170Z', L) + S('M202 142Q222 122 242 142', H, 1.8) + [[84, 96, 26], [56, 120, 24], [114, 116, 24]].map(([x, y, w]) => R(x, y, w, G - y, L) + win(x + 5, y + 8, 3, Math.floor((G - y - 12) / 11), 7, 11, H)).join(''),
    namsan: (L, H) => P('M40 170Q100 118 160 112Q220 118 286 170Z', L) + R(158.500, 8, 3, 34, L) + R(154, 40, 12, 76, L) + P('M142 52H178L173 70H147Z', L) + R(146, 57, 28, 3, H) + R(148, 63, 24, 2.200, H) + R(148, 106, 24, 12, L) + win(152, 109, 3, 1, 7, 7, H) + [72, 96, 214, 238].map((x, i) => P(`M${x - 6} 158H${x + 22}L${x + 8} ${146 - i % 2 * 3}Z`, L) + R(x, 156, 16, 12, L) + R(x + 5, 160, 6, 4, H)).join('')
  };

  // The table in the foreground, one per game.
  const TABLE = {
    pool: () => R(0, 176, 320, 54, '#0f6a4b') + P('M0 176H320V184H0Z', '#0a4e37') + R(0, 166, 320, 11, '#7a4c22') + R(0, 166, 320, 2, '#b98346') + [30, 95, 225, 290].map((x) => P(`M${x} 168.500l4 3-4 3-4-3Z`, '#f6e3b2')).join('') + ball(92, 203, 14, '#f2b632', '1') + ball(236, 200, 15, '#15151a', '8') + ball(200, 209, 11, '#f6f2e8') + S('M16 226L78 206', '#d9a860', 5),
    ludo: () => R(0, 168, 320, 62, '#efe5cd') + R(0, 168, 320, 3, '#fffaf0') + P('M0 171H106V230H0Z', '#d93b3b') + P('M214 171H320V230H214Z', '#2c78d6') + [124, 142, 160, 178, 196].map((x) => S(`M${x} 171V230`, 'rgba(60,40,10,.22)', 1.4)).join('') + S('M106 200H214', 'rgba(60,40,10,.22)', 1.4) + P('M142 171H178V200H142Z', '#2aa564') + pawn(80, 214, '#ffd9d4', '#b32626') + pawn(240, 212, '#d7e8ff', '#1b59a8') + die(176, 186),
    carrom: () => R(0, 168, 320, 62, '#d9a765') + R(0, 166, 320, 8, '#5d3616') + R(0, 174, 320, 1.600, '#8f5a2a') + S('M66 206H254', '#7c3f1a', 1.6) + S('M66 212H254', '#7c3f1a', 1.6) + C(66, 209, 7, '#b2402f') + C(254, 209, 7, '#b2402f') + disc(118, 196, 13, '#26201c', '#4a4039') + disc(146, 206, 13, '#f2e3c2', '#c9b487') + disc(172, 194, 13, '#c62f3a', '#ff7a80') + disc(226, 206, 17, '#f7f1e4', '#e0b453'),
    chess: () => board('#d8cdb8', '#3a3244') + R(0, 166, 320, 4, '#8a7a5c') + king(90, 214, '#f3ecdc', '#b9ab8c') + chPawn(218, 212, '#1b1722', '#8d82a0') + chPawn(246, 218, '#1b1722', '#8d82a0'),
    checkers: () => board('#e7c99a', '#6b2f23') + R(0, 166, 320, 4, '#3d1a12') + disc(90, 200, 17, '#d8382f', '#ff8a7c') + disc(90, 193, 17, '#d8382f', '#ff8a7c') + disc(238, 204, 17, '#f2e7d2', '#c8b48e') + disc(206, 190, 13, '#2a1a18', '#6d4b42'),
    hockey: () => R(0, 168, 320, 62, '#07111f') + R(0, 167, 320, 2.600, '#5ce1ff') + S('M160 172V230', '#ff4fa3', 2.4) + `<ellipse cx="160" cy="226" rx="54" ry="22" fill="none" stroke="#ff4fa3" stroke-width="2"/>` + S('M0 190Q60 196 64 230M320 190Q260 196 256 230', '#5ce1ff', 2) + glowDisc(92, 202, 18, '#5ce1ff') + glowDisc(230, 204, 18, '#ff4fa3') + `<ellipse cx="176" cy="196" rx="10" ry="6" fill="#d8ff5e"/>`
  };
  const ball = (x, y, r, f, n) => `<ellipse cx="${x + 3}" cy="${y + r - 1}" rx="${r}" ry="4" fill="#000" opacity=".35"/>` + C(x, y, r, f) + (n ? C(x, y, r * .5, '#fff') + `<text x="${x}" y="${y + r * .22}" font-family="Arial" font-weight="700" font-size="${r * .66}" text-anchor="middle" fill="#111">${n}</text>` : '') + `<ellipse cx="${x - r * .35}" cy="${y - r * .5}" rx="${r * .3}" ry="${r * .18}" fill="#fff" opacity=".7"/>`;
  const pawn = (x, y, a, b) => `<ellipse cx="${x}" cy="${y + 2}" rx="14" ry="5" fill="#000" opacity=".3"/>` + P(`M${x - 12} ${y}Q${x - 4} ${y - 8} ${x - 4} ${y - 24}H${x + 4}Q${x + 4} ${y - 8} ${x + 12} ${y}Z`, b) + C(x, y - 29, 9, b) + C(x - 2.500, y - 31, 4, a);
  const die = (x, y) => `<g transform="rotate(-9 ${x} ${y + 16})">` + R(x, y, 32, 32, '#fffdf7', 7) + [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]].map(([a, b]) => C(x + a, y + b, 3, '#c62f3a')).join('') + '</g>';
  const disc = (x, y, r, a, b) => `<ellipse cx="${x + 2}" cy="${y + r * .55}" rx="${r}" ry="${r * .5}" fill="#000" opacity=".35"/><ellipse cx="${x}" cy="${y + 4}" rx="${r}" ry="${r * .62}" fill="${a}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="${a}" stroke="${b}" stroke-width="1.200"/><ellipse cx="${x}" cy="${y}" rx="${r * .6}" ry="${r * .36}" fill="none" stroke="${b}" stroke-width="1.600"/>`;
  const glowDisc = (x, y, r, c) => `<ellipse cx="${x}" cy="${y}" rx="${r + 7}" ry="${r * .62 + 5}" fill="${c}" opacity=".22"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .62}" fill="#0b1a2c" stroke="${c}" stroke-width="3"/><ellipse cx="${x}" cy="${y - 4}" rx="${r * .4}" ry="${r * .26}" fill="${c}"/>`;
  const king = (x, y, a, b) => P(`M${x - 16} ${y + 4}H${x + 16}L${x + 12} ${y - 6}Q${x + 5} ${y - 20} ${x + 10} ${y - 44}H${x - 10}Q${x - 5} ${y - 20} ${x - 12} ${y - 6}Z`, a) + P(`M${x - 13} ${y - 44}H${x + 13}L${x + 9} ${y - 56}H${x - 9}Z`, a) + R(x - 2, y - 70, 4, 15, a) + R(x - 6, y - 66, 12, 4, a) + S(`M${x - 13} ${y - 6}H${x + 13}M${x - 11} ${y - 44}H${x + 11}`, b, 1.8);
  const chPawn = (x, y, a, b) => P(`M${x - 13} ${y + 4}H${x + 13}L${x + 9} ${y - 5}Q${x + 3} ${y - 14} ${x + 4} ${y - 24}H${x - 4}Q${x - 3} ${y - 14} ${x - 9} ${y - 5}Z`, a) + C(x, y - 30, 8.500, a) + S(`M${x - 10} ${y - 5}H${x + 10}M${x - 5} ${y - 33}a6 6 0 0 1 5 -3`, b, 1.6);
  function board(l, d) {
    let o = R(0, 168, 320, 62, d);
    [[168, 184, 0], [184, 204, 1], [204, 232, 0]].forEach(([y1, y2, odd]) => {
      const sx = (k, y) => 160 + (k - 5) * (34 + (y - 168) * .34);
      for (let k = -2 + odd; k < 12; k += 2) o += P(`M${sx(k, y1).toFixed(1)} ${y1}H${sx(k + 1, y1).toFixed(1)}L${sx(k + 1, y2).toFixed(1)} ${y2}H${sx(k, y2).toFixed(1)}Z`, l);
    });
    return o;
  }

  const artCache = {};
  function art(g, city) {
    g = key(g);
    const id = g + city.mark + city.sky + city.name;
    if (artCache[id]) return artCache[id];
    const [a, b, c, sun, far, L, H] = SKY[city.sky];
    let seed = 0;
    for (const ch of city.name) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    const rnd = () => (seed = (seed * 7919 + 101) % 9973) / 9973;
    let stars = '', back = '';
    for (let i = 0; i < 26; i++) stars += C((rnd() * 320).toFixed(0), (rnd() * 88).toFixed(0), (.5 + rnd()).toFixed(1), '#fff');
    for (let x = -6; x < 320;) { const w = 14 + rnd() * 20, h = 18 + rnd() * 52; back += R(x.toFixed(0), (G - h).toFixed(0), w.toFixed(0), h.toFixed(0), far); x += w + 1; }
    const sx = 90 + Math.round(rnd() * 140);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 230" width="480" height="345"><defs>` +
      `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset=".76" stop-color="${c}"/></linearGradient>` +
      `<radialGradient id="g"><stop offset="0" stop-color="${sun}" stop-opacity=".95"/><stop offset=".34" stop-color="${sun}" stop-opacity=".42"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity=".6"/></linearGradient></defs>` +
      `<rect width="320" height="230" fill="url(#s)"/><g opacity=".7">${stars}</g><circle cx="${sx}" cy="84" r="92" fill="url(#g)"/><circle cx="${sx}" cy="84" r="25" fill="${sun}"/>` +
      `<g opacity=".62">${back}</g><rect y="104" width="320" height="68" fill="url(#h)"/>${MARK[city.mark](L, H)}${TABLE[g]()}</svg>`;
    return (artCache[id] = 'data:image/svg+xml,' + encodeURIComponent(svg));
  }

  /* ---------- styles ---------- */
  const COIN = () => (/\/games\//.test(location.pathname) ? '../' : '') + 'assets/brand/ax-mark-128.png';
  const IC = {
    back: '<path d="M165.700 202.300a8 8 0 0 1-11.400 11.400l-80-80a8 8 0 0 1 0-11.400l80-80a8 8 0 0 1 11.400 11.400L91.300 128Z"/>',
    lock: '<path d="M208 80h-32V56a48 48 0 0 0-96 0v24H48a16 16 0 0 0-16 16v112a16 16 0 0 0 16 16h160a16 16 0 0 0 16-16V96a16 16 0 0 0-16-16Zm-80 84a12 12 0 1 1 12-12 12 12 0 0 1-12 12Zm32-84H96V56a32 32 0 0 1 64 0Z"/>'
  };
  const svg = (n) => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${IC[n]}</svg>`;
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  function injectStyles() {
    if (document.getElementById('axc-styles')) return;
    const s = document.createElement('style');
    s.id = 'axc-styles';
    s.textContent = `
.axc-overlay{position:fixed;inset:0;z-index:100040;display:flex;flex-direction:column;overflow:hidden;background:#1b1b22;color:#f6f1e6;font-family:Inter,system-ui,sans-serif;-webkit-tap-highlight-color:transparent;touch-action:pan-x;user-select:none;-webkit-user-select:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);animation:axcIn .22s ease both}
.axc-overlay:focus{outline:none}.axc-overlay.out{animation:axcOut .18s ease both;pointer-events:none}
.axc-overlay *{box-sizing:border-box}
.axc-overlay button{font-family:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.axc-sky{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .45s ease}
.axc-sky.on{opacity:.62}
.axc-overlay::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(27,27,34,.5),rgba(27,27,34,.72) 45%,#1b1b22 92%)}
.axc-overlay>*:not(.axc-sky){position:relative;z-index:2}
.axc-head{display:flex;align-items:center;gap:12px;padding:14px 16px 6px;flex:none}
.axc-back{width:42px;height:42px;flex:none;display:grid;place-items:center;border:1px solid rgba(255,255,255,.217);border-radius:13px;background:rgba(31,31,39,.6);color:#fff;cursor:pointer}
.axc-back svg{width:19px;height:19px}
.axc-title{min-width:0;flex:1}
.axc-title small{display:block;font-size:12px;font-weight:700;color:var(--axc-acc)}
.axc-title b{display:block;margin-top:2px;font:800 18px/1.15 Orbitron,Inter,sans-serif;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.axc-bal{display:flex;align-items:center;gap:7px;height:42px;padding:0 13px;border-radius:13px;background:rgba(31,31,39,.6);border:1px solid rgba(240,195,92,.34);font-weight:800;font-size:14px;color:#ffe7a6;white-space:nowrap;font-variant-numeric:tabular-nums}
.axc-bal img{height:17px;width:auto;display:block}
.axc-row{flex:1 1 auto;min-height:0;display:flex;align-items:center;gap:14px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;padding:10px calc(50% - var(--axc-w)/2);--axc-w:min(74vw,296px)}
.axc-row::-webkit-scrollbar{display:none}
.axc-row.drag{scroll-snap-type:none;cursor:grabbing}
.axc-card{position:relative;flex:none;width:var(--axc-w);height:min(100%,450px);display:flex;flex-direction:column;padding:0;border:0;border-radius:24px;overflow:hidden;scroll-snap-align:center;cursor:pointer;text-align:left;color:#f6f1e6;background:#24242c;box-shadow:inset 0 0 0 1px rgba(255,255,255,.186);transform:scale(.9);opacity:.62;transition:transform .26s cubic-bezier(.2,.8,.2,1),opacity .26s ease}
.axc-card.on{transform:none;opacity:1;box-shadow:0 22px 60px -18px rgba(240,195,92,.5)}
.axc-card::after{content:"";position:absolute;inset:0;border-radius:24px;pointer-events:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.186)}
.axc-card.on::after{box-shadow:inset 0 0 0 2px #f0c35c,inset 0 0 26px rgba(240,195,92,.22)}
.axc-art{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:#272731}
.axc-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center bottom;display:block}
.axc-card.on .axc-art::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.34) 50%,transparent 60%);transform:translateX(-110%);animation:axcShine 3.600s .25s ease-in-out infinite}
.axc-wait{position:absolute;left:12px;top:12px;display:flex;align-items:center;gap:6px;height:28px;padding:0 11px;border-radius:9px;background:rgba(23,47,35,.86);color:#63e9a6;font-size:12.500px;font-weight:700}
.axc-wait i{width:7px;height:7px;border-radius:50%;background:#3be08c}
.axc-locked{position:absolute;right:12px;top:12px;width:34px;height:34px;display:grid;place-items:center;border-radius:11px;background:rgba(27,27,34,.8);color:#ffe7a6}
.axc-locked svg{width:17px;height:17px}
.axc-card.locked .axc-art img{filter:grayscale(.75) brightness(.62)}
.axc-info{flex:none;padding:14px 18px 17px;background:linear-gradient(180deg,#2a2832,#222229)}
.axc-info h3{margin:0;font:800 23px/1.1 Orbitron,Inter,sans-serif;letter-spacing:.01em;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.axc-info p{margin:4px 0 0;font-size:12.500px;font-weight:600;color:#bbb6ad}
.axc-nums{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:13px}
.axc-nums span{display:block;font-size:12px;font-weight:600;color:#bbb6ad}
.axc-nums strong{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:17px;font-weight:800;color:#f6f1e6;font-variant-numeric:tabular-nums}
.axc-nums>div:last-child strong{font-size:25px;line-height:1;color:#ffd56b}
.axc-nums img{height:20px;width:auto;display:block}
.axc-rail{flex:none;display:flex;justify-content:center;gap:6px;padding:8px 12px 4px}
.axc-rail button{min-width:0;flex:0 1 46px;height:36px;padding:0;border:0;border-radius:10px;background:rgba(255,255,255,.095);color:#c3bfb5;font-size:12.500px;font-weight:700;cursor:pointer;font-variant-numeric:tabular-nums;transition:background .15s,color .15s}
.axc-rail button.on{background:#f0c35c;color:#1a1206}
.axc-rail button.locked:not(.on){opacity:.45}
.axc-foot{flex:none;padding:8px 16px 18px;display:flex;justify-content:center}
.axc-go{width:100%;max-width:440px;min-height:56px;padding:0 20px;border:0;border-radius:17px;cursor:pointer;font-size:17px;font-weight:800;color:#1a1206;background:linear-gradient(180deg,#ffe08a,#e9ae3c);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 14px 34px -14px rgba(240,180,60,.9);transition:transform .12s ease,filter .12s ease}
.axc-go:hover{filter:brightness(1.05)}.axc-go:active{transform:scale(.975)}
.axc-go.need{color:#ffe7a6;background:rgba(240,195,92,.12);box-shadow:inset 0 0 0 1.500px rgba(240,195,92,.5)}
.axc-overlay button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media(min-width:900px) and (min-height:560px){.axc-row{--axc-w:300px;gap:20px}.axc-head{padding:22px 28px 8px}.axc-foot{padding-bottom:30px}}
@media(max-height:480px){.axc-head{padding:8px 14px 2px}.axc-back,.axc-bal{height:36px}.axc-back{width:36px}.axc-title b{font-size:15px}.axc-title small{display:none}
.axc-row{--axc-w:min(52vw,360px);padding-top:6px;padding-bottom:6px}.axc-card{flex-direction:row;border-radius:18px}.axc-card::after{border-radius:18px}.axc-art{flex:1.1 1 0}.axc-info{width:47%;display:flex;flex-direction:column;justify-content:center;padding:10px 14px}.axc-info h3{font-size:17px;white-space:normal}.axc-nums{flex-direction:column;align-items:flex-start;gap:7px;margin-top:8px}.axc-nums strong{font-size:14px}.axc-nums>div:last-child strong{font-size:20px}.axc-nums img{height:16px}
.axc-rail{display:none}.axc-foot{padding:2px 14px 10px}.axc-go{min-height:44px;font-size:15px;border-radius:13px}}
/* confirm ticket */
.axc-ticket{margin:-28px -26px 18px;position:relative;height:148px;border-radius:21px 21px 0 0;overflow:hidden;background:#272731}
.axc-ticket img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 78%}
.axc-ticket::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(34,34,41,.94))}
.axc-ticket b{position:absolute;left:20px;right:20px;bottom:10px;z-index:1;font:800 25px/1.1 Orbitron,Inter,sans-serif;color:#fff;text-align:left}
.axc-tnums{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}
.axc-tnums div{padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.068);font-size:12.500px;font-weight:600;color:#c0bcb2}
.axc-tnums strong{display:flex;align-items:center;gap:7px;margin-top:4px;font-size:20px;font-weight:800;color:#f6f1e6}
.axc-tnums strong img{height:18px;width:auto}
.axc-tnums div:last-child{background:rgba(240,195,92,.11)}.axc-tnums div:last-child strong{color:#ffd56b}
@media(max-height:480px){.axc-ticket{height:84px;margin-bottom:12px}}
@keyframes axcIn{from{opacity:0;transform:translateY(14px)}}
@keyframes axcOut{to{opacity:0;transform:translateY(10px)}}
@keyframes axcShine{0%{transform:translateX(-110%)}38%,100%{transform:translateX(110%)}}
@media(prefers-reduced-motion:reduce){.axc-overlay,.axc-overlay *,.axc-overlay *::after{animation:none!important;transition:none!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- picker ---------- */
  const lastKey = (g) => 'arenax_table_' + key(g);
  let openLayer = null;

  function open(o) {
    injectStyles();
    if (openLayer) openLayer.close(true);
    const g = key(o.game), info = GAMES[g], balance = Math.max(0, Number(o.balance) || 0);
    const list = (o.allowFree ? [FREE] : []).concat(tables(g));
    let start = Number(o.selected);
    if (!list.some((c) => c.fee === start)) start = Number(localStorage.getItem(lastKey(g)) || NaN);
    const can = (c) => c.fee <= balance;
    let idx = list.findIndex((c) => c.fee === start);
    if (idx < 0 || !can(list[idx])) {
      const paid = list.filter((c) => can(c) && c.fee && c.fee <= 10).pop();
      idx = paid ? list.indexOf(paid) : 0;
    }

    const root = document.createElement('div');
    root.className = 'axc-overlay';
    root.setAttribute('role', 'dialog');
    root.tabIndex = -1;
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Choose your table');
    root.style.setProperty('--axc-acc', info.acc);
    root.innerHTML = `<div class="axc-sky"></div><div class="axc-sky"></div>
      <div class="axc-head"><button class="axc-back" type="button" aria-label="Back">${svg('back')}</button>
        <div class="axc-title"><small>${info.name}</small><b>Choose your city</b></div>
        <div class="axc-bal"><img src="${COIN()}" alt="">${fmt(balance)} AX</div></div>
      <div class="axc-row">${list.map((c, i) => `<button class="axc-card${can(c) ? '' : ' locked'}" type="button" data-i="${i}" data-fee="${c.fee}" aria-label="${c.name}, ${c.fee ? 'entry ' + c.fee + ' AX, win ' + c.fee * 2 + ' AX' : 'free'}">
          <div class="axc-art"><img alt="" draggable="false">${can(c) ? '' : `<span class="axc-locked">${svg('lock')}</span>`}</div>
          <div class="axc-info"><h3>${c.name}</h3><p>${c.free ? 'Play for fun, nothing to lose' : info.noun}</p>
            <div class="axc-nums"><div><span>Entry</span><strong>${c.free ? 'Free' : fmt(c.fee) + ' AX'}</strong></div><div><span>${c.free ? 'Prize' : 'Winner gets'}</span><strong>${c.free ? 'Bragging rights' : `<img src="${COIN()}" alt="">${fmt(c.fee * 2)}`}</strong></div></div></div></button>`).join('')}</div>
      <div class="axc-rail">${list.map((c, i) => `<button type="button" data-i="${i}" class="${can(c) ? '' : 'locked'}" aria-label="${c.name}">${c.free ? 'Free' : c.fee >= 1000 ? c.fee / 1000 + 'K' : c.fee}</button>`).join('')}</div>
      <div class="axc-foot"><button class="axc-go" type="button"></button></div>`;
    document.body.appendChild(root);

    const row = root.querySelector('.axc-row'), cards = [...row.children], dots = [...root.querySelectorAll('.axc-rail button')], go = root.querySelector('.axc-go'), skies = [...root.querySelectorAll('.axc-sky')];
    let cur = -1, sky = 0, countTimer = null, done = false;

    // Pictures near the chosen city are drawn first, the rest a moment later.
    const draw = (i) => { const im = cards[i] && cards[i].querySelector('img'); if (im && !im.src) im.src = art(g, list[i]); };
    let later = 0;
    const drawRest = () => { if (done || later >= list.length) return; draw(later++); setTimeout(drawRest, 60); };
    setTimeout(drawRest, 450);
    const centre = (i) => cards[i].offsetLeft + cards[i].offsetWidth / 2 - row.clientWidth / 2;
    function mark(i) {
      if (i === cur) return;
      cur = i;
      const c = list[i];
      cards.forEach((n, k) => n.classList.toggle('on', k === i));
      dots.forEach((n, k) => n.classList.toggle('on', k === i));
      skies[sky].classList.remove('on');
      sky = 1 - sky;
      const [a, b, h] = SKY[c.sky];
      skies[sky].style.background = `radial-gradient(95% 62% at 50% 40%, ${h}, ${b} 48%, ${a} 100%)`;
      draw(i - 1); draw(i); draw(i + 1);
      skies[sky].classList.add('on');
      go.classList.toggle('need', !can(c));
      go.textContent = !can(c) ? `Get ${fmt(c.fee - balance)} more AX` : c.free ? (o.mode === 'online' ? 'Find opponent, free' : 'Play for free') : `${o.mode === 'online' ? 'Find opponent in' : 'Play in'} ${c.name} · ${fmt(c.fee)} AX`;
    }
    const to = (i, smooth) => {
      i = Math.max(0, Math.min(list.length - 1, i));
      if (smooth === false) { row.scrollLeft = centre(i); mark(i); } else row.scrollTo({ left: centre(i), behavior: 'smooth' });
    };
    let raf = 0;
    row.addEventListener('scroll', () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const mid = row.scrollLeft + row.clientWidth / 2;
        let best = 0, d = 1e9;
        cards.forEach((n, k) => { const x = Math.abs(n.offsetLeft + n.offsetWidth / 2 - mid); if (x < d) { d = x; best = k; } });
        mark(best);
      });
    }, { passive: true });

    // Mouse users: drag the row, or turn the wheel.
    let drag = null, moved = false;
    row.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse') drag = { x: e.clientX, left: row.scrollLeft }; });
    const onMove = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) { moved = true; row.classList.add('drag'); } if (moved) row.scrollLeft = drag.left - dx; };
    const onUp = () => { if (!drag) return; drag = null; row.classList.remove('drag'); if (moved) to(cur); };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    let wheelAt = 0;
    row.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (Date.now() - wheelAt < 170) return;
      wheelAt = Date.now();
      to(cur + Math.sign(e.deltaY));
    }, { passive: false });

    const pick = () => {
      if (done) return;
      const c = list[cur];
      if (!can(c)) { close(true); if (o.onGetAx) o.onGetAx(c.fee - balance); return; }
      try { localStorage.setItem(lastKey(g), c.fee); } catch (_) {}
      close(true);
      o.onPick(c.fee, c);
    };
    cards.forEach((n, i) => n.addEventListener('click', () => { if (moved) return; if (i === cur) pick(); else to(i); }));
    dots.forEach((n, i) => n.addEventListener('click', () => to(i)));
    go.addEventListener('click', pick);
    root.querySelector('.axc-back').addEventListener('click', () => { close(); if (o.onCancel) o.onCancel(); });
    const onKey = (e) => {
      const k = e.key;
      if (k === 'ArrowRight') to(cur + 1); else if (k === 'ArrowLeft') to(cur - 1);
      else if (k === 'Escape') { close(); if (o.onCancel) o.onCancel(); }
      else return;
      e.preventDefault(); e.stopPropagation();
    };
    document.addEventListener('keydown', onKey, true);
    const onResize = () => to(cur, false);
    addEventListener('resize', onResize);

    async function counts() {
      let n = null;
      try { n = await o.loadCounts(); } catch (_) {}
      if (done || !n) return;
      cards.forEach((card) => {
        const c = Number(n[card.dataset.fee]) || 0, box = card.querySelector('.axc-art');
        let w = box.querySelector('.axc-wait');
        if (!c) { if (w) w.remove(); return; }
        if (!w) { w = document.createElement('span'); w.className = 'axc-wait'; box.appendChild(w); }
        w.innerHTML = `<i></i>${c} waiting`;
      });
    }
    if (o.loadCounts) { counts(); countTimer = setInterval(() => { if (!document.hidden) counts(); }, 5000); }

    function close(now) {
      if (done) return;
      done = true;
      openLayer = null;
      clearInterval(countTimer);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      root.classList.add('out');
      setTimeout(() => root.remove(), now ? 150 : 180);
    }
    to(idx, false);
    requestAnimationFrame(() => { if (!done) { to(idx, false); root.focus({ preventScroll: true }); } });
    openLayer = { close };
    return openLayer;
  }

  function ticketHTML(g, fee) {
    injectStyles();
    const c = find(g, fee);
    return `<div class="axc-ticket"><img class="art" src="${art(g, c)}" alt=""><b>${c.name}</b></div>
      <div class="axc-tnums"><div>Entry<strong>${fmt(fee)} AX</strong></div><div>Winner gets<strong><img src="${COIN()}" alt="">${fmt(fee * 2)}</strong></div></div>`;
  }

  window.AxCities = { open, find, art, tables, ticketHTML, game: (g) => GAMES[key(g)], isOpen: () => !!openLayer };
})();
