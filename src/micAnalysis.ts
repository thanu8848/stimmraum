export const steps = [
  {
    name: "Stille",
    ms: 5000,
    action: "Bleib still",
    prompt:
      "Bleib fünf Sekunden ruhig. So prüfen wir, was dein Mikrofon schon ohne Singen hört.",
  },
  {
    name: "Summen",
    ms: 3000,
    action: "Mmmm",
    prompt:
      "Summe entspannt auf einer bequemen Höhe. Bleib ungefähr auf einem Ton.",
  },
  {
    name: "Langes A",
    ms: 3000,
    action: "Aaaa",
    prompt: "Sing ein langes, lockeres „A“. Du wählst die Höhe selbst.",
  },
  {
    name: "Drei Silben",
    ms: 3000,
    action: "Ma",
    prompt:
      "Sing bei jeder Markierung einmal „Ma“. Lass dazwischen jeweils kurz los.",
  },
  {
    name: "Nach oben",
    ms: 3000,
    action: "↗ Höher",
    prompt:
      "Lass ein „Uuu“ langsam nach oben gleiten, wie eine kleine Sirene. Ein kleiner Unterschied genügt.",
  },
  {
    name: "Nach unten",
    ms: 3000,
    action: "↘ Tiefer",
    prompt:
      "Lass jetzt ein „Uuu“ langsam nach unten gleiten. Bleib in deiner bequemen Lage.",
  },
  {
    name: "Liedzeile",
    ms: 5000,
    action: "Hell wird der Tag",
    prompt:
      "Sing „Hell wird der Tag“ mit deiner eigenen Melodie. Zieh „Tag“ etwas länger. Es gibt keine Tonvorgabe.",
  },
] as const;
export type Frame = {
  time: number;
  rms: number;
  clipped: boolean;
  note?: number;
  preview?: number;
};
export function level(x: Float32Array) {
  let sum = 0,
    peaks = 0;
  for (const v of x) {
    sum += v * v;
    if (Math.abs(v) >= 0.999) peaks++;
  }
  return { rms: Math.sqrt(sum / x.length), clipped: peaks > x.length * 0.05 };
}
function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
export function inspect(index: number, frames: Frame[], floor = 0) {
  const { ms, name } = steps[index];
  const voice = frames.filter((f) => f.note !== undefined);
  const noise = median(frames.map((f) => f.rms));
  const clipped = frames.filter((f) => f.clipped).length;
  const busy = frames.filter((f) => f.rms >= 0.006).length;
  const ratio = voice.length / Math.max(frames.length, 1);
  const loud =
    frames.map((f) => f.rms).sort((a, b) => a - b)[
      Math.floor(frames.length * 0.85)
    ] ?? 0;
  let jumps = 0,
    gaps = 0;
  for (let i = 1; i < voice.length; i++) {
    const dt = voice[i].time - voice[i - 1].time;
    if (dt > 200) gaps++;
    if (dt <= 160 && Math.abs(voice[i].note! - voice[i - 1].note!) >= 9)
      jumps++;
  }
  function result(status: string, tip: string, check = true) {
    return {
      name,
      status,
      tip,
      check,
      noise,
      frames: frames.length,
      clear: voice.length,
      clipped,
      gaps,
      jumps,
    };
  }
  if (frames.length < ms / 65)
    return result(
      "Messung unterbrochen",
      "Lass den Test im Vordergrund und wiederhole diesen Schritt.",
    );
  if (clipped >= 2)
    return result(
      "Signal übersteuert",
      "Geh etwas weiter vom Mikrofon weg und wiederhole den Schritt in normaler Lautstärke.",
    );
  if (index === 0) {
    if (ratio > 0.08)
      return result(
        "Ton im Hintergrund",
        "Schalte Musik oder andere Tonquellen aus. Auch ein Lüfter kann wie ein Ton klingen.",
      );
    if (busy > frames.length * 0.25)
      return result(
        "Geräusche hörbar",
        "Probier einen ruhigeren Ort. Bitte lass das Mikrofon frei.",
      );
    return result(
      "Ruhige Umgebung",
      "Während der Stille gab es kaum ein Signal. Als Nächstes prüfen wir deine Stimme.",
      false,
    );
  }
  if (loud < 0.006 && ratio < 0.18)
    return result(
      "Kaum Signal",
      "Prüfe unter „Mikrofon einstellen“ den Eingang und den Pegel aus normalem Abstand.",
    );
  if (floor > 0 && loud < floor * 2)
    return result(
      "Wenig Abstand zum Hintergrund",
      "Dein Signal hebt sich kaum von der Stillemessung ab. Versuche es in einem ruhigeren Raum.",
    );
  if (ratio < 0.18)
    return result(
      "Tonhöhe selten erkannt",
      "Lautstärke kommt an. Versuche es ohne Hintergrundmusik und halte die Vokale etwas länger.",
    );
  if (jumps >= 2)
    return result(
      "Große Sprünge",
      "Die Linie springt stark. Falls du gleichmäßig gesungen hast, prüfe Abstand und Hintergrundgeräusche.",
    );
  if (index === 3) {
    const parts = [0, 1, 2].map(
      (i) =>
        voice.filter((f) => f.time >= i * 1000 && f.time < (i + 1) * 1000)
          .length >= 4,
    );
    const count = parts.filter(Boolean).length;
    return result(
      "Ton in " + count + " von 3 Abschnitten",
      count === 3
        ? "In allen drei Zeitfenstern war eine Tonhöhe erkennbar. Kurze Pausen sind hier normal."
        : "Halte das „a“ bei jeder Markierung etwas länger. Wir prüfen Zeitfenster, keine Aussprache.",
      count !== 3,
    );
  }
  if (index === 4 || index === 5) {
    const first = voice.filter((f) => f.time < ms * 0.4),
      last = voice.filter((f) => f.time > ms * 0.6);
    if (first.length < 5 || last.length < 5)
      return result(
        "Verlauf unklar",
        "Beginne direkt nach dem Countdown und sing bis zum Ende.",
      );
    const delta =
      median(last.map((f) => f.note!)) - median(first.map((f) => f.note!));
    if (Math.abs(delta) < 0.7)
      return result(
        "Höhe fast gleich",
        "Die Tonhöhe wurde erkannt. Probiere einen deutlicheren, bequemen Bogen.",
      );
    const matches = delta > 0 === (index === 4);
    return result(
      delta > 0 ? "Linie steigt" : "Linie fällt",
      matches
        ? "Die gemessene Bewegung passt zur Aufgabe."
        : "Die Linie lief in die andere Richtung. Schau beim Wiederholen, ob sie deiner Stimme folgt.",
      !matches,
    );
  }
  if (index === 6)
    return ratio >= 0.4
      ? result(
          "Tonhöhe beim Singen erkannt",
          "Bei Wörtern sind kleine Lücken zwischen den Vokalen normal.",
          false,
        )
      : result(
          "Wenig Verlauf",
          "Zieh die Vokale etwas länger und probiere die Zeile erneut.",
        );
  if (ratio < 0.7 || gaps > 0)
    return result(
      "Lücken im Ton",
      "Wenn du durchgehend gesungen hast, prüfe den Mikrofonabstand und wiederhole den Ton.",
    );
  const center = median(voice.map((f) => f.note!));
  if (
    voice.filter((f) => Math.abs(f.note! - center) > 0.8).length >
    voice.length * 0.25
  )
    return result(
      "Tonhöhe bewegt sich",
      "Das Signal ist da. Falls du die Höhe bewusst verändert hast, ist das zu erwarten.",
      false,
    );
  return result(
    "Gut erkennbar",
    "Die Linie blieb gut erkennbar. Kleine Wellen sind normal.",
    false,
  );
}
export type Finding = ReturnType<typeof inspect>;
export function conclusion(results: Finding[]) {
  const [quiet, hum, vowel] = results;
  if (quiet.check)
    return "Prüfe zuerst die Umgebung und wiederhole die Stillemessung.";
  if (hum.check && vowel.check)
    return "Beim Summen und beim langen A gab es Schwierigkeiten. Prüfe den Abstand zum Mikrofon.";
  if (results.some((r) => r.check))
    return "Deine Stimme kommt an. Wiederhole die markierten Schritte, wenn die Anzeige nicht zu deinem Eindruck passt.";
  return "Die App konnte deiner Stimme bei diesen Aufgaben gut folgen.";
}

// Mono, 16-bit PCM. Audio stays in memory until a local download is requested.
export function wav(samples: Float32Array, rate: number) {
  const data = new ArrayBuffer(44 + samples.length * 2),
    view = new DataView(data);
  const str = (i: number, s: string) =>
    [...s].forEach((c, j) => view.setUint8(i + j, c.charCodeAt(0)));
  const u32 = (i: number, n: number) => view.setUint32(i, n, true);
  const u16 = (i: number, n: number) => view.setUint16(i, n, true);
  str(0, "RIFF");
  u32(4, data.byteLength - 8);
  str(8, "WAVEfmt ");
  u32(16, 16);
  u16(20, 1);
  u16(22, 1);
  u32(24, rate);
  u32(28, rate * 2);
  u16(32, 2);
  u16(34, 16);
  str(36, "data");
  u32(40, samples.length * 2);
  samples.forEach((v, i) =>
    view.setInt16(
      44 + 2 * i,
      Math.round(Math.max(-1, Math.min(1, v)) * 32767),
      true,
    ),
  );
  return new Blob([data], { type: "audio/wav" });
}

// A sudden reset followed by a fade-in can hide inside one 40 ms frame.
// Report a signal observation only. Never infer a cause or fill in a note.
export function signalDip(samples: Float32Array, rate: number) {
  const ms = (n: number) => Math.round((rate * n) / 1000);
  const power = (start: number, length: number) => {
    let sum = 0;
    for (let i = start; i < start + length; i++) sum += samples[i] ** 2;
    return sum / length;
  };
  // Digital silence is also visible at very low recording levels.
  // Require both a short gap and a sustained rise after it.
  let zeros = 0;
  for (let i = 0; i < samples.length; i++) {
    if (samples[i] === 0) {
      zeros++;
      continue;
    }
    const start = i - zeros;
    if (
      zeros >= ms(12) &&
      zeros <= ms(80) &&
      start >= ms(60) &&
      i + ms(100) <= samples.length
    ) {
      const prior = power(start - ms(60), ms(60));
      if (prior >= 0.00032 ** 2 && power(i + ms(20), ms(80)) >= prior * 16)
        return start / rate;
    }
    zeros = 0;
  }
  for (let i = ms(20); i + ms(120) <= samples.length; i++) {
    if (Math.abs(samples[i]) > 0.0001 || Math.abs(samples[i - 1]) < 0.002)
      continue;
    if (power(i, ms(0.5)) > 0.00025 ** 2) continue;
    const before = power(i - ms(20), ms(20));
    if (
      before >= 0.004 ** 2 &&
      power(i, ms(3)) < before * 0.01 &&
      power(i + ms(40), ms(80)) >= 0.003 ** 2
    )
      return i / rate;
  }
}
