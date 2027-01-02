// The titles on Killer Scripts and Killer Modules. Each has one stroke, strong and dark, and the same light letters in every
// theme. The hues are those of the scripts' consoles, as on thekiller.net (its data/software.yaml).
const PAINTS = {
  red: '#B3202F',
  oxblood: '#7A1420',
  green: '#17713A',
  pine: '#0E5229',
  teal: '#007378',
  petrol: '#0A4F54',
  blue: '#2450B8',
  purple: '#8A2FA8',
};

export const TITLE_WORDS = '#f6ead6';

export const TITLE_INKS: Record<string, string> = {
  AMORT: PAINTS.teal,
  BEAM: PAINTS.petrol,
  BERET: PAINTS.red,
  DEBLOAT: PAINTS.oxblood,
  DEFEND: PAINTS.teal,
  DEPOT: PAINTS.oxblood,
  FACTS: PAINTS.green,
  MACE: PAINTS.red,
  ODD: PAINTS.purple,
  ORCA: PAINTS.teal,
  PEEK: PAINTS.blue,
  PRINT: PAINTS.pine,
  PRUNE: PAINTS.pine,
  SHADE: PAINTS.teal,
  STARE: PAINTS.purple,
  TICK: PAINTS.pine,
  URT: PAINTS.green,
  VITALS: PAINTS.green,
  WURSA: PAINTS.red,
  KillerPivot: PAINTS.blue,
  KillerScripts: PAINTS.red,
};

/** Both colors for the title itself. One that isn't in the list is petrol. */
export const titleColors = (name: string) => ({ '--marker-ink': TITLE_INKS[name] ?? PAINTS.petrol, '--marker-words': TITLE_WORDS });
