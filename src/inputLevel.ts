export type Sensitivity = { floor: number; gain: number };
export type InputFrame = { rms: number; clipped: boolean; voiced: boolean };
export const standard: Sensitivity = { floor: 0, gain: 1 };
export const quietMs = 1500;
export const testMs = 3000;
export function percentile(values: number[], p: number) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length * p)] ?? 0;
}
export function roomLevel(quiet: number[]) {
  // Ignore the loudest quarter so a click at the start cannot set the threshold.
  return percentile(quiet, 0.75);
}
export function calibrate(
  quiet: number[],
  voice: InputFrame[],
  mode: "hum" | "speech" = "hum",
) {
  const floor = roomLevel(quiet);
  const voiced = voice.filter((f) => f.voiced);
  const values = voiced.map((f) => f.rms);
  let signal = percentile(values, 0.75);
  // A late level jump should not erase a sustained quiet beginning.
  // Require two supported plateaus, not a single peak or an attack.
  if (values.length >= 24) {
    const early = values.slice(0, Math.floor(values.length / 2));
    const baseline = percentile(early, 0.75);
    if (
      baseline >= Math.max(0.00032, floor * 3) &&
      percentile(early, 0.25) >= baseline / 2 &&
      percentile(values.slice(-8), 0.25) >= 4 * baseline
    )
      signal = Math.min(signal, baseline);
  }
  // Reading contains natural pauses. A few quiet seconds after the last
  // syllable must not outweigh clear, supported speech earlier in the take.
  const peak =
    mode === "speech"
      ? signal
      : percentile(
          voice.map((f) => f.rms),
          0.85,
        );
  if (quiet.length < 15 || voice.length < 25)
    return { message: "Die Messung war zu kurz. Versuche es noch einmal." };
  if (voice.filter((f) => f.clipped).length >= 2)
    return {
      message:
        "Das Signal übersteuert. Prüfe den Eingangspegel deines Mikrofons.",
    };
  if (mode === "speech" && voiced.length < 10)
    return {
      message:
        "Zu wenig klare Stimme. Lies beide Sätze in deinem normalen Tempo vor.",
    };
  if (peak < 0.00032)
    return {
      message:
        "Fast kein Eingangssignal. Prüfe das Mikrofon und die Eingangslautstärke.",
    };
  if (peak < floor * 3)
    return {
      message:
        "Deine Stimme hebt sich zu wenig vom Raum ab. Bleib am Anfang still und schalte andere Tonquellen aus.",
    };
  if (voiced.length < 10 || signal < floor * 3)
    return {
      message:
        "Ton kommt an, aber die Tonhöhe bleibt unklar. Summe gleichmäßig auf „Mmm“.",
    };
  // Adjust only the level gates. Preserve the waveform, clipping check and pitch confidence.
  const gain = Math.max(1, Math.min(16, 0.018 / signal));
  return {
    setting: { floor, gain },
    message:
      gain > 1.1
        ? "Empfindlichkeit für leise Stimmen angepasst."
        : "Dein Mikrofon liefert genug Pegel.",
  };
}
export function meterPercent(rms: number) {
  return Math.round(
    Math.max(
      0,
      Math.min(100, ((20 * Math.log10(Math.max(1e-6, rms)) + 85) * 100) / 85),
    ),
  );
}
