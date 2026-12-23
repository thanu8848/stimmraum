import { fitSong, melody, lines } from "./song.ts";
import { latestLesson, type Profile } from "./rangeAnalysis.ts";

type Row = { text: string; notes: number[]; lengths: number[] };
function row(text: string, notes: number[], lengths: number[] = []): Row {
  return { text, notes, lengths };
}
// One note per syllable. A hyphen joins adjacent syllables in the lyrics.
// Training versions use a slow pulse and a breath between lines.
function arrange(
  title: string,
  credit: string,
  rows: Row[],
  timing?: { unit: number; rests: number[] },
) {
  const unit = timing?.unit ?? 1000;
  const pulse = timing ? 2 * unit : unit;
  let start = 0;
  const score = rows.flatMap(({ text, notes, lengths }, r) => {
    const labels = text.split(" ");
    if (notes.length !== labels.length) throw Error(title + " / " + r);
    const cues = notes.map((note, i) => {
      const duration = unit * (lengths[i] ?? 1);
      const cue = { note, pulse, row: r, start, duration, label: labels[i] };
      start += duration;
      return cue;
    });
    start += unit * (timing?.rests[r] ?? 1);
    return cues;
  });
  return { title, credit, score };
}
const star = row(
  "Twin- kle twin- kle lit- tle star",
  [0, 0, 7, 7, 9, 9, 7],
  [1, 1, 1, 1, 1, 1, 2],
);
const wonder = row(
  "How I won- der what you are",
  [5, 5, 4, 4, 2, 2, 0],
  [1, 1, 1, 1, 1, 1, 2],
);
const lake = row("schwim- men auf dem See", [9, 9, 9, 9, 7], [1, 1, 1, 1, 4]);

const jacques = row("Frè- re Jac- ques", [0, 2, 4, 0], [2, 2, 2, 2]);
const sleep = row("Dor- mez vous", [4, 5, 7], [2, 2, 4]);
const bells = row(
  "Son- nez les ma- ti- nes",
  [7, 9, 7, 5, 4, 0],
  [1, 1, 1, 1, 2, 2],
);
const ding = row("Ding dang dong", [0, -5, 0], [2, 2, 4]);
// Eighth-note units, including the pickup. See the 3/4 version at
// https://www.kinder-wollen-singen.de/lieder/oh-tannenbaum/
const tree = row(
  "O Tan- nen- baum o Tan- nen- baum",
  [-5, 0, 0, 0, 2, 4, 4, 4],
  [1, 1.5, 0.5, 3, 1, 1.5, 0.5, 3],
);
const leaves = row(
  "wie treu sind dei- ne Blät- ter",
  [4, 2, 4, 5, -1, 2, 0],
  [1, 1, 1, 2, 2, 2, 2],
);
const old = row(
  "Should auld ac- quain- tance be for- got",
  [-5, 0, 0, 0, 4, 2, 0, 2],
  [1, 2, 1, 1, 1, 2, 1, 2],
);
export const songbook = [
  {
    title: lines[0].join(" "),
    credit: "Stimmraum · Übungslied",
    score: melody(0),
  },
  arrange("Ode an die Freude", "L. van Beethoven · F. Schiller · Anfang", [
    row("Freu- de schö- ner Göt- ter- fun- ken", [4, 4, 5, 7, 7, 5, 4, 2]),
    row(
      "Toch- ter aus E- ly- si- um",
      [0, 0, 2, 4, 4, 2, 2],
      [1, 1, 1, 1, 1, 1, 2],
    ),
    row("Wir be- tre- ten feu- er- trun- ken", [4, 4, 5, 7, 7, 5, 4, 2]),
    row(
      "Himm- li- sche dein Hei- lig- tum",
      [0, 0, 2, 4, 2, 0, 0],
      [1, 1, 1, 1, 1, 1, 2],
    ),
  ]),
  arrange("Alle meine Entchen", "Volksweise · erste Strophe", [
    row("Al- le mei- ne Ent- chen", [0, 2, 4, 5, 7, 7], [1, 1, 1, 1, 2, 2]),
    lake,
    lake,
    row("Köpf- chen in das Was- ser", [5, 5, 5, 5, 4, 4], [1, 1, 1, 1, 2, 2]),
    row("Schwänz- chen in die Höh", [2, 2, 2, 2, 0], [1, 1, 1, 1, 4]),
  ]),
  arrange(
    "Twinkle, Twinkle, Little Star",
    "Französische Volksweise · Jane Taylor · erste Strophe",
    [
      star,
      wonder,
      row(
        "Up a- bove the world so high",
        [7, 7, 5, 5, 4, 4, 2],
        [1, 1, 1, 1, 1, 1, 2],
      ),
      row(
        "Like a dia- mond in the sky",
        [7, 7, 5, 5, 4, 4, 2],
        [1, 1, 1, 1, 1, 1, 2],
      ),
      star,
      wonder,
    ],
  ),
  arrange("Frère Jacques", "Französischer Kanon · einstimmig", [
    jacques,
    jacques,
    sleep,
    sleep,
    bells,
    bells,
    ding,
    ding,
  ]),
  arrange(
    "O Tannenbaum",
    "Volksweise · A. Zarnack und E. Anschütz · erste Strophe",
    [
      tree,
      leaves,
      tree,
      leaves,
      row(
        "Du grünst nicht nur zur Som- mer- zeit",
        [7, 7, 4, 9, 7, 7, 5, 5],
        [1, 1, 1, 3, 1, 1, 1, 3],
      ),
      row(
        "nein auch im Win- ter wenn es schneit",
        [5, 5, 2, 7, 5, 5, 4, 4],
        [1, 1, 1, 3, 1, 1, 1, 2],
      ),
      tree,
      leaves,
    ],
    { unit: 600, rests: [0, 1, 0, 1, 0, 1, 0, 1] },
  ),
  arrange(
    "Auld Lang Syne",
    "Schottische Volksweise · Robert Burns · erste Strophe",
    [
      old,
      row(
        "and nev- er brought to mind",
        [4, 0, 0, 4, 7, 9],
        [1, 2, 1, 1, 1, 3],
      ),
      row(
        "Should auld ac- quain- tance be for- got",
        [9, 7, 4, 4, 0, 2, 0, 2],
        [1, 2, 1, 1, 1, 2, 1, 2],
      ),
      row(
        "and days of auld lang syne",
        [4, 0, -3, -3, -5, 0],
        [1, 2, 1, 1, 1, 3],
      ),
    ],
  ),
  arrange("Hänschen klein", "Volksweise · Franz Wiedemann · Anfang", [
    row(
      "Häns- chen klein ging al- lein",
      [7, 4, 4, 5, 2, 2],
      [1, 1, 2, 1, 1, 2],
    ),
    row(
      "in die wei- te Welt hi- nein",
      [0, 2, 4, 5, 7, 7, 7],
      [1, 1, 1, 1, 1, 1, 2],
    ),
    row("Stock und Hut steht ihm gut", [7, 4, 4, 5, 2, 2], [1, 1, 2, 1, 1, 2]),
    row("ist gar wohl- ge- mut", [0, 4, 7, 7, 0], [2, 2, 1, 1, 2]),
  ]),
  arrange(
    "Mary Had a Little Lamb",
    "Traditionelle Melodie · Sarah J. Hale · erste Strophe",
    [
      row(
        "Ma- ry had a lit- tle lamb",
        [4, 2, 0, 2, 4, 4, 4],
        [1, 1, 1, 1, 1, 1, 2],
      ),
      row(
        "lit- tle lamb lit- tle lamb",
        [2, 2, 2, 4, 7, 7],
        [1, 1, 2, 1, 1, 2],
      ),
      row("Ma- ry had a lit- tle lamb its", [4, 2, 0, 2, 4, 4, 4, 4]),
      row("fleece was white as snow", [2, 2, 4, 2, 0], [1, 1, 1, 1, 3]),
    ],
  ),
  arrange("Jingle Bells", "James Lord Pierpont · Refrain, Schluss", [
    row(
      "Jin- gle bells jin- gle bells",
      [4, 4, 4, 4, 4, 4],
      [1, 1, 2, 1, 1, 2],
    ),
    row("jin- gle all the way", [4, 7, 0, 2, 4], [1, 1, 1, 1, 3]),
    row(
      "Oh what fun it is to ride",
      [5, 5, 5, 5, 5, 4, 4],
      [1, 1, 1, 1, 1, 1, 2],
    ),
    row(
      "in a one horse o- pen sleigh",
      [4, 4, 7, 7, 5, 2, 0],
      [1, 1, 1, 1, 1, 1, 2],
    ),
  ]),
];
export type Piece = (typeof songbook)[number];
export function notesFor(piece: Piece, key: number, line?: number) {
  const selection =
    line === undefined
      ? piece.score
      : piece.score.filter((c) => c.row === line);
  return selection.map((c) => ({
    ...c,
    start: c.start - selection[0].start,
    note: key + c.note,
  }));
}
export function lyrics(piece: Piece) {
  const rows: string[][] = [];
  for (const c of piece.score) (rows[c.row] ??= []).push(c.label);
  return rows;
}

const goals = {
  low: "Du lagst öfter zu tief. Hör genau hin, wie weit die Melodie steigt.",
  high: "Du lagst öfter zu hoch. Hör genau hin, wie weit die Melodie sinkt.",
  steady: "Bleib bei wiederholten Tönen auf derselben Höhe.",
  duration: "Halte den letzten Vokal, bis sein Balken endet.",
  jumps: "Hör dir zuerst den Abstand zwischen dem tiefen und dem hohen Ton an.",
  up: "Folge der Melodie in kleinen Schritten nach oben.",
  down: "Folge der Melodie in kleinen Schritten nach unten.",
};
function goalFor(profile: Profile): keyof typeof goals {
  const last = latestLesson(profile);
  if (last) {
    const p = last.priority;
    if (p === "low" || p === "high" || p === "steady" || p === "duration")
      return p;
    return last.focus;
  }
  for (const { skill } of profile.report?.tips ?? []) {
    if (
      skill === "steady" ||
      skill === "jumps" ||
      skill === "up" ||
      skill === "down"
    )
      return skill;
  }
  return "up";
}

export function recommend(
  profile: Profile,
  fallback: number,
  selected?: Piece,
) {
  const goal = goalFor(profile);
  const choices = (selected ? [selected] : songbook.slice(1)).flatMap((piece) =>
    lyrics(piece).map((_, line) => {
      const score = notesFor(piece, 0, line);
      const fit = fitSong(profile, fallback, score);
      const changes = score.slice(1).map((c, i) => c.note - score[i].note);
      const repeated = changes.filter((n) => !n).length;
      const up = changes.filter((n) => n > 0 && n <= 2).length;
      const down = changes.filter((n) => n < 0 && n >= -2).length;
      const jump = Math.max(...changes.map(Math.abs));
      const relevance = {
        up,
        down,
        low: up,
        high: down,
        steady: repeated,
        duration: score.at(-1)!.duration / 1000 - 1,
        jumps: jump >= 5 ? jump : 0,
      }[goal];
      const confirmed = score.every((c) =>
        fit.safe.includes(c.note + fit.base),
      );
      const distance = Math.max(
        ...score.map((c) =>
          Math.abs(c.note + fit.base - (profile.start ?? fallback)),
        ),
      );
      const valid =
        score.every((c) => !fit.blocked.has(c.note + fit.base)) &&
        distance <= 6;
      return {
        piece,
        line,
        confirmed,
        valid,
        distance,
        relevance,
        goal: goals[goal],
      };
    }),
  );
  return choices
    .filter((c) => c.valid && c.relevance > 0)
    .sort(
      (a, b) =>
        Number(b.confirmed) - Number(a.confirmed) ||
        b.relevance - a.relevance ||
        a.distance - b.distance,
    )
    .at(0);
}
