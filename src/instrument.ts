export type Instrument = "Klavier" | "Gitarre";
const key = "stimmraum.instrument";
let selected: Instrument = "Klavier";
try {
  if (localStorage.getItem(key) === "Gitarre") selected = "Gitarre";
} catch {
  // A blocked storage area should not prevent playback.
}
export function instrument() {
  return selected;
}
export function chooseInstrument(value: Instrument) {
  selected = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    // The selection still lasts for this page.
  }
}
