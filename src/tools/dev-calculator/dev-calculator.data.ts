export interface DeveloperDilution {
  label: string
  devParts: number
  waterParts: number
}

export interface FilmEntry {
  name: string
  isoBase: number
  // the maker's data sheet the times are from, with its date where it has one
  source: string
  // the sheet for a developer the film maker gives no time for
  otherSources?: Record<string, string>
  // base times in seconds at baseTemp and box speed, one for each dilution of the developer in its order
  // null = the sheet has no time for that dilution
  times: Record<string, (number | null)[]>
  // the shortest and longest time where the sheet prints both, times has the middle
  ranges?: Record<string, ([number, number] | null)[]>
  // developers the maker advises against
  notRecommended?: string[]
  // reference temperature for times (default 20°C for B&W, 38°C for C41/E6)
  baseTemp?: number
  // process type label for display
  process?: string
}

export interface DeveloperEntry {
  id: string
  name: string
  dilutions: DeveloperDilution[]
  defaultDilution: number
}

// ---- Developers ----
export const developers: DeveloperEntry[] = [
  {
    id: 'c41',
    name: 'C41 (color negative)',
    dilutions: [
      { label: 'Kit mix', devParts: 1, waterParts: 0 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'e6',
    name: 'E6 (slide / reversal)',
    dilutions: [
      { label: 'Kit mix', devParts: 1, waterParts: 0 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'd76',
    name: 'D-76',
    dilutions: [
      { label: 'Stock', devParts: 1, waterParts: 0 },
      { label: '1+1', devParts: 1, waterParts: 1 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'id11',
    name: 'ID-11',
    dilutions: [
      { label: 'Stock', devParts: 1, waterParts: 0 },
      { label: '1+1', devParts: 1, waterParts: 1 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'hc110',
    name: 'HC-110',
    dilutions: [
      { label: 'Dil. B (1+31)', devParts: 1, waterParts: 31 },
      { label: 'Dil. H (1+63)', devParts: 1, waterParts: 63 },
      { label: 'Dil. A (1+15)', devParts: 1, waterParts: 15 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'rodinal',
    name: 'Rodinal / R09',
    dilutions: [
      { label: '1+25', devParts: 1, waterParts: 25 },
      { label: '1+50', devParts: 1, waterParts: 50 },
      { label: '1+100', devParts: 1, waterParts: 100 },
    ],
    defaultDilution: 1,
  },
  {
    id: 'xtol',
    name: 'XTOL',
    dilutions: [
      { label: 'Stock', devParts: 1, waterParts: 0 },
      { label: '1+1', devParts: 1, waterParts: 1 },
      { label: '1+2', devParts: 1, waterParts: 2 },
      { label: '1+3', devParts: 1, waterParts: 3 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'ddx',
    name: 'DDX',
    dilutions: [
      { label: '1+4', devParts: 1, waterParts: 4 },
      { label: '1+9', devParts: 1, waterParts: 9 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'ilfosol3',
    name: 'Ilfosol 3',
    dilutions: [
      { label: '1+9', devParts: 1, waterParts: 9 },
      { label: '1+14', devParts: 1, waterParts: 14 },
    ],
    defaultDilution: 0,
  },
  {
    id: 'microphen',
    name: 'Microphen',
    dilutions: [
      { label: 'Stock', devParts: 1, waterParts: 0 },
      { label: '1+1', devParts: 1, waterParts: 1 },
      { label: '1+3', devParts: 1, waterParts: 3 },
    ],
    defaultDilution: 0,
  },
];

// ---- Film stocks ----
// Times are from the makers' own data sheets, for small tanks at 20°C and box speed.
// A film and developer take their times from one sheet: the film maker's, or the developer maker's where that has none.
// A film that no sheet has a time for isn't listed.
export const filmStocks: FilmEntry[] = [
  // Ilford
  {
    name: 'Ilford HP5 Plus',
    isoBase: 400,
    source: 'Ilford HP5 Plus technical information, November 2018',
    times: {
      d76: [450, 660],
      id11: [450, 780],
      hc110: [300, null, 150],
      rodinal: [360, 660, null],
      xtol: [480, 720, null, null],
      ddx: [540, null],
      ilfosol3: [390, 660],
      microphen: [390, 720, 1380],
    },
  },
  {
    name: 'Ilford FP4 Plus',
    isoBase: 125,
    source: 'Ilford FP4 Plus technical information, November 2018',
    times: {
      d76: [480, 660],
      id11: [510, 660],
      hc110: [540, null, 270],
      rodinal: [540, 900, null],
      xtol: [510, null, null, null],
      ddx: [600, null],
      ilfosol3: [255, 450],
      microphen: [480, 600, 840],
    },
  },
  {
    name: 'Ilford Delta 100',
    isoBase: 100,
    source: 'Ilford Delta 100 Professional technical information, April 2023',
    times: {
      d76: [540, 720],
      id11: [510, 660],
      hc110: [360, null, null],
      rodinal: [540, 840, null],
      xtol: [450, null, null, null],
      ddx: [630, null],
      ilfosol3: [300, 450],
      microphen: [390, 600, 840],
    },
  },
  {
    name: 'Ilford Delta 400',
    isoBase: 400,
    source: 'Ilford Delta 400 Professional technical information, November 2018',
    times: {
      d76: [570, 840],
      id11: [570, 840],
      hc110: [450, null, null],
      rodinal: [540, 1200, null],
      xtol: [450, 690, null, null],
      ddx: [480, null],
      ilfosol3: [420, 720],
      microphen: [390, 690, null],
    },
  },
  {
    name: 'Ilford Delta 3200',
    isoBase: 3200,
    source: 'Ilford Delta 3200 Professional technical information, June 2025',
    otherSources: { d76: 'Ilford film processing chart, August 2004', hc110: 'Ilford film processing chart, August 2004', rodinal: 'Ilford film processing chart, August 2004', xtol: 'Ilford film processing chart, August 2004' },
    times: {
      d76: [630, null],
      id11: [630, null],
      hc110: [870, null, 480],
      rodinal: [660, null, null],
      xtol: [450, null, null, null],
      ddx: [570, null],
      ilfosol3: [660, 1020],
      microphen: [540, null, null],
    },
  },
  {
    name: 'Ilford Pan F Plus',
    isoBase: 50,
    source: 'Ilford Pan F Plus technical information, B26',
    times: {
      d76: [390, 510],
      id11: [390, 510],
      hc110: [240, null, null],
      rodinal: [360, 660, null],
      xtol: [405, null, null, null],
      ddx: [480, null],
      ilfosol3: [null, 270],
      microphen: [270, 360, 660],
    },
  },
  {
    name: 'Ilford SFX 200',
    isoBase: 200,
    source: 'Ilford SFX 200 technical information, November 2018',
    times: {
      d76: [600, 870],
      id11: [600, 1020],
      hc110: [540, null, 300],
      xtol: [420, null, null, null],
      ddx: [600, null],
      ilfosol3: [360, 540],
      microphen: [510, 930, null],
    },
  },
  {
    name: 'Ilford Ortho Plus 80',
    isoBase: 80,
    source: 'Ilford Ortho Plus technical information, October 2019',
    times: {
      id11: [480, 630],
      ddx: [630, null],
      ilfosol3: [300, 420],
      microphen: [540, 690, 810],
    },
  },
  // Kentmere
  {
    name: 'Kentmere 100',
    isoBase: 100,
    source: 'Kentmere Pan 100 technical information, B26',
    times: {
      d76: [540, 690],
      id11: [540, 690],
      ddx: [630, null],
      ilfosol3: [300, 450],
      microphen: [510, 630, 870],
    },
  },
  {
    name: 'Kentmere 400',
    isoBase: 400,
    source: 'Kentmere Pan 400 technical information, B26',
    times: {
      d76: [570, 840],
      id11: [570, 990],
      ddx: [690, null],
      ilfosol3: [390, 660],
      microphen: [480, 900, null],
    },
  },
  // Kodak. Other makers' sheets don't say which version of these films they tested, so their times are left out.
  {
    name: 'Kodak Tri-X 400',
    isoBase: 400,
    source: 'Kodak F-4017, December 2016',
    times: {
      d76: [405, 585],
      hc110: [225, null, null],
      xtol: [420, 540, null, null],
    },
  },
  {
    name: 'Kodak T-MAX 100',
    isoBase: 100,
    source: 'Kodak F-4016, June 2018',
    times: {
      d76: [390, 570],
      hc110: [360, null, null],
      xtol: [450, 570, null, null],
    },
  },
  {
    name: 'Kodak T-MAX 400',
    isoBase: 400,
    source: 'Kodak F-4043, February 2016',
    times: {
      d76: [450, 615],
      hc110: [330, null, null],
      xtol: [390, 555, null, null],
    },
  },
  {
    name: 'Kodak T-MAX P3200',
    isoBase: 3200,
    source: 'Kodak F-4001, April 2019',
    times: {
      d76: [840, null],
      hc110: [630, null, null],
      xtol: [810, 1110, null, null],
    },
  },
  {
    name: 'Kodak Plus-X 125',
    isoBase: 125,
    source: 'Kodak F-4018, February 2002',
    times: {
      d76: [330, 510],
      hc110: [210, null, null],
      xtol: [330, 495, null, null],
    },
  },
  // Fujifilm
  {
    name: 'Fujifilm Neopan Acros II',
    isoBase: 100,
    source: 'Fujifilm AF3-0258E, February 2020',
    times: {
      d76: [435, 630],
      id11: [405, null],
    },
  },
  {
    name: 'Fujifilm Neopan 400',
    isoBase: 400,
    source: 'Fujifilm 163AR0120A',
    otherSources: { rodinal: 'Rodinal leaflet 1106, a&o imaging solutions' },
    times: {
      d76: [450, 570],
      id11: [420, null],
      hc110: [300, null, null],
      rodinal: [270, 480, null],
      xtol: [375, null, null, null],
      microphen: [255, null, null],
    },
  },
  {
    name: 'Fujifilm Neopan 1600',
    isoBase: 1600,
    source: 'Fujifilm 163AR0123A',
    otherSources: { rodinal: 'Rodinal leaflet 1106, a&o imaging solutions' },
    times: {
      d76: [450, 540],
      id11: [390, null],
      hc110: [420, null, null],
      rodinal: [210, 480, null],
      xtol: [360, null, null, null],
      microphen: [195, null, null],
    },
  },
  // Foma
  {
    name: 'Fomapan 100',
    isoBase: 100,
    source: 'Foma Fomapan 100 Classic data sheet, January 2016',
    times: {
      d76: [390, null],
      id11: [390, null],
      rodinal: [null, 510, null],
      xtol: [330, null, null, null],
      microphen: [360, null, null],
    },
    ranges: {
      d76: [[360, 420], null],
      id11: [[360, 420], null],
      rodinal: [null, [480, 540], null],
      xtol: [[300, 360], null, null, null],
      microphen: [[300, 420], null, null],
    },
  },
  {
    name: 'Fomapan 200',
    isoBase: 200,
    source: 'Foma Fomapan 200 Creative data sheet, December 2016',
    times: {
      d76: [330, null],
      id11: [330, null],
      rodinal: [null, 570, null],
      xtol: [390, null, null, null],
      microphen: [330, null, null],
    },
    ranges: {
      d76: [[300, 360], null],
      id11: [[300, 360], null],
      rodinal: [null, [540, 600], null],
      xtol: [[360, 420], null, null, null],
      microphen: [[300, 360], null, null],
    },
  },
  {
    name: 'Fomapan 400',
    isoBase: 400,
    source: 'Foma Fomapan 400 Action data sheet',
    times: {
      d76: [450, null],
      id11: [450, null],
      xtol: [420, null, null, null],
      microphen: [510, null, null],
    },
    ranges: {
      d76: [[420, 480], null],
      id11: [[420, 480], null],
      microphen: [[480, 540], null, null],
    },
  },
  // Rollei
  {
    name: 'Rollei RPX 25',
    isoBase: 25,
    source: 'Rollei RPX 25 data sheet, July 2021',
    times: {
      d76: [null, 480],
      id11: [null, 480],
      hc110: [300, null, null],
      rodinal: [360, 660, null],
      xtol: [null, 480, null, null],
    },
  },
  {
    name: 'Rollei RPX 100',
    isoBase: 100,
    source: 'Rollei RPX 100 data sheet, April 2021',
    times: {
      d76: [540, 720],
      id11: [540, 720],
      hc110: [480, null, null],
      rodinal: [540, 960, null],
      xtol: [480, 660, null, 1260],
      ddx: [540, null],
      ilfosol3: [300, 450],
      microphen: [540, 660, 900],
    },
  },
  {
    name: 'Rollei RPX 400',
    isoBase: 400,
    source: 'Rollei RPX 400 data sheet, April 2021',
    times: {
      d76: [480, 840],
      id11: [480, 840],
      hc110: [360, null, null],
      rodinal: [720, 1260, null],
      xtol: [540, 720, null, null],
      ddx: [600, null],
      ilfosol3: [390, 660],
      microphen: [420, 780, null],
    },
  },
  {
    name: 'Rollei Retro 80S',
    isoBase: 80,
    source: 'Rollei Retro 80S data sheet, July 2021',
    times: {
      id11: [540, null],
      hc110: [480, null, null],
      rodinal: [480, 840, null],
      xtol: [540, null, null, null],
      ilfosol3: [420, null],
      microphen: [600, 840, null],
    },
  },
  {
    name: 'Rollei Retro 400S',
    isoBase: 400,
    source: 'Rollei Retro 400S data sheet, August 2019',
    times: {
      d76: [720, 960],
      id11: [720, 960],
      hc110: [600, null, null],
      rodinal: [630, 1320, null],
      xtol: [null, 1020, null, null],
      ddx: [600, null],
      ilfosol3: [720, 1080],
      microphen: [null, 960, null],
    },
  },
  {
    name: 'Rollei Infrared 400',
    isoBase: 400,
    source: 'Rollei Infrared data sheet, July 2021',
    times: {
      d76: [650, null],
      id11: [650, null],
      hc110: [300, null, null],
      rodinal: [630, 1320, null],
      xtol: [null, 1020, null, null],
    },
  },
  {
    name: 'Rollei Superpan 200',
    isoBase: 200,
    source: 'Rollei Superpan 200 data sheet, July 2021',
    times: {
      d76: [600, 840],
      id11: [600, 840],
      hc110: [480, null, null],
      rodinal: [480, 1020, null],
      xtol: [null, 840, null, null],
      ddx: [525, null],
      ilfosol3: [450, null],
    },
  },
  // Adox
  {
    name: 'Adox Silvermax 100',
    isoBase: 100,
    source: 'Adox Silvermax technical description, February 2019',
    times: {
      d76: [540, null],
      id11: [540, null],
      rodinal: [480, 720, null],
      xtol: [420, null, null, null],
    },
  },
  {
    name: 'Adox HR-50',
    isoBase: 50,
    source: 'Adox HR-50 technical description, November 2018',
    times: {
      ddx: [450, null],
    },
    notRecommended: ['d76', 'rodinal'],
  },
  // Bergger
  {
    name: 'Bergger Pancro 400',
    isoBase: 400,
    source: 'Bergger Pancro 400 data sheet, January 2017',
    times: {
      d76: [540, 1020],
      hc110: [540, null, null],
      rodinal: [480, 1320, null],
      xtol: [600, 1080, null, null],
    },
  },
  // CineStill
  {
    name: 'CineStill BwXX',
    isoBase: 250,
    source: 'CineStill BwXX processing times',
    times: {
      d76: [420, 600],
      id11: [420, 600],
      hc110: [360, null, null],
      rodinal: [345, 540, null],
      xtol: [420, 600, null, null],
      ddx: [420, null],
    },
  },
  // Lomography
  {
    name: 'Lomography Lady Grey 400',
    isoBase: 400,
    source: 'Lomography Lady Grey film guide',
    times: {
      d76: [450, null],
      hc110: [330, null, null],
      rodinal: [null, 600, null],
      ilfosol3: [390, null],
    },
  },
  {
    name: 'Lomography Berlin Kino 400',
    isoBase: 400,
    source: 'Lomography Berlin Kino film guide',
    times: {
      hc110: [487, null, null],
      rodinal: [null, 1050, null],
      ilfosol3: [525, null],
    },
  },
  {
    name: 'Lomography Earl Grey 100',
    isoBase: 100,
    source: 'Lomography Earl Grey film guide',
    times: {
      d76: [360, null],
      hc110: [390, null, null],
      rodinal: [null, 480, null],
      ilfosol3: [null, 360],
    },
  },
  // Arista
  {
    name: 'Arista EDU Ultra 100',
    isoBase: 100,
    source: 'Arista.EDU Ultra 100 developing instructions',
    times: {
      d76: [390, 540],
      id11: [390, 540],
      rodinal: [210, null, null],
      xtol: [330, null, null, null],
    },
    ranges: {
      d76: [[360, 420], [480, 600]],
      id11: [[360, 420], [480, 600]],
      xtol: [[300, 360], null, null, null],
    },
    notRecommended: ['hc110'],
  },
  {
    name: 'Arista EDU Ultra 400',
    isoBase: 400,
    source: 'Arista.EDU Ultra 400 developing instructions',
    times: {
      d76: [450, 750],
      id11: [450, 750],
      hc110: [390, null, null],
      rodinal: [330, null, null],
      xtol: [420, null, null, null],
    },
    ranges: {
      d76: [[420, 480], [720, 780]],
      id11: [[420, 480], [720, 780]],
    },
  },
  // Color negative film, and black and white film made for C-41. The sheet names the process, and Kodak sets its time.
  {
    name: 'Kodak Portra 160',
    isoBase: 160,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-4051, January 2025, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak Portra 400',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-4050, January 2025, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak Portra 800',
    isoBase: 800,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-4040, January 2025, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak Ektar 100',
    isoBase: 100,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-4046, January 2025, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak Gold 200',
    isoBase: 200,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-7022, March 2022, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak UltraMax 400',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak E-7023, February 2016, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak ColorPlus 200',
    isoBase: 200,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Fujifilm Pro 400H',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Fujifilm 013AR0328A, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Fujifilm Superia 200',
    isoBase: 200,
    baseTemp: 38,
    process: 'C41',
    source: 'Fujifilm AF3-0249E, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Fujifilm Superia X-TRA 400',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Fujifilm AF3-0217E, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'CineStill 400D',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'CineStill 400D product page, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'CineStill 800T',
    isoBase: 800,
    baseTemp: 38,
    process: 'C41',
    source: 'CineStill 800T product page, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Lomography Color 100',
    isoBase: 100,
    baseTemp: 38,
    process: 'C41',
    source: 'Lomography Color Negative 100 film guide, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Lomography Color 400',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Lomography Color Negative 400 film guide, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Ilford XP2 Super',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Ilford XP2 Super technical information, November 2018, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  {
    name: 'Kodak BW400CN',
    isoBase: 400,
    baseTemp: 38,
    process: 'C41',
    source: 'Kodak F-4036, January 2004, and Kodak Z-100, 2011',
    times: { c41: [195] },
  },
  // Slide film
  {
    name: 'Fujifilm Velvia 50',
    isoBase: 50,
    baseTemp: 38,
    process: 'E6',
    source: 'Fujifilm AF3-0221E2, and Kodak Z-119',
    times: { e6: [360] },
  },
  {
    name: 'Fujifilm Velvia 100',
    isoBase: 100,
    baseTemp: 38,
    process: 'E6',
    source: 'Fujifilm 163AR0096C, and Kodak Z-119',
    times: { e6: [360] },
  },
  {
    name: 'Fujifilm Provia 100F',
    isoBase: 100,
    baseTemp: 38,
    process: 'E6',
    source: 'Fujifilm AF3-036E, and Kodak Z-119',
    times: { e6: [360] },
  },
  {
    name: 'Fujifilm Astia 100F',
    isoBase: 100,
    baseTemp: 38,
    process: 'E6',
    source: 'Fujifilm AF3-149E, April 2003, and Kodak Z-119',
    times: { e6: [360] },
  },
  {
    name: 'Kodak Ektachrome E100',
    isoBase: 100,
    baseTemp: 38,
    process: 'E6',
    source: 'Kodak E-4000, August 2018, and Kodak Z-119',
    times: { e6: [360] },
  },
];

// Common tank volume presets (ml)
export const tankVolumes = [270, 500, 600, 1000];

// Push/pull stops range
export const pushPullStops = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

// Temperature range (°C) - covers both B&W (around 20) and C41/E6 (around 38)
export const tempMin = 10;
export const tempMax = 42;

/**
 * Temperature compensation using Q10 approximation.
 * t2 = t1 * 2^((baseTemp - T) / 10)
 * baseTemp defaults to 20°C for B&W, 38°C for C41/E6.
 */
export function tempAdjust(baseSeconds: number, tempC: number, baseTemp = 20): number {
  return baseSeconds * 2 ** ((baseTemp - tempC) / 10);
}

/**
 * Push/pull timing adjustment.
 * stops > 0 = push (more time), stops < 0 = pull (less time).
 */
export function pushPullAdjust(seconds: number, stops: number): number {
  return seconds * 1.4 ** stops;
}

/**
 * C-41 and E-6 developers are for color film. Only film for a color process names one.
 */
export function fitsDeveloper(film: FilmEntry, developerId: string): boolean {
  return film.process !== undefined || !['c41', 'e6'].includes(developerId);
}

/**
 * The data sheet's time in seconds for a dilution, or null when it has none.
 */
export function baseTime(film: FilmEntry, developerId: string, dilutionIndex: number): number | null {
  return film.times[developerId]?.[dilutionIndex] ?? null;
}

/**
 * The shortest and longest time when the sheet prints both.
 */
export function baseTimeRange(film: FilmEntry, developerId: string, dilutionIndex: number): [number, number] | null {
  return film.ranges?.[developerId]?.[dilutionIndex] ?? null;
}

export function hasTimes(film: FilmEntry, developerId: string): boolean {
  return developerId in film.times;
}

export function timeSource(film: FilmEntry, developerId: string): string {
  return film.otherSources?.[developerId] ?? film.source;
}

/**
 * The developer's usual dilution, or the first one with a time when the usual one has none.
 */
export function startDilution(film: FilmEntry, developer: DeveloperEntry): number {
  if (baseTime(film, developer.id, developer.defaultDilution) !== null) {
    return developer.defaultDilution;
  }
  const first = developer.dilutions.findIndex((_, index) => baseTime(film, developer.id, index) !== null);
  return first === -1 ? developer.defaultDilution : first;
}

/**
 * Kodak and Ilford warn that black and white film can develop unevenly in under five minutes.
 */
export function isShortTime(film: FilmEntry, seconds: number): boolean {
  return film.process === undefined && seconds < 300;
}

/**
 * Format seconds as Xm Ys string.
 */
export function formatTime(seconds: number): string {
  // Rounded before it is split, so 119.7 seconds is 2m and not 1m 60s.
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) {
    return `${s}s`;
  }
  if (s === 0) {
    return `${m}m`;
  }
  return `${m}m ${s}s`;
}

/**
 * Dilution volumes given total tank volume and a DeveloperDilution.
 */
export function calcDilutionVolumes(totalMl: number, dil: DeveloperDilution): { devMl: number, waterMl: number } {
  if (dil.waterParts === 0) {
    return { devMl: totalMl, waterMl: 0 };
  }
  const total = dil.devParts + dil.waterParts;
  const devMl = Math.round((totalMl * dil.devParts) / total);
  return { devMl, waterMl: totalMl - devMl };
}
