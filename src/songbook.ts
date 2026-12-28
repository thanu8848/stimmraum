import { learningPath } from "./learning.ts";
import { fitSong, melody, lines } from "./song.ts";
import { latestLesson, type Profile } from "./rangeAnalysis.ts";

type Row = { text: string; notes: number[]; lengths: number[] };
function row(text: string, notes: number[], lengths: number[] = []): Row {
  return { text, notes, lengths };
}
// One note per syllable. A hyphen joins adjacent syllables in the lyrics.
// The default breath between lines can be replaced by the written rests.
function arrange(
  id: string,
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
  return { id, title, credit, score };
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
const giveBack = row("gib sie wie- der her", [9, 5, 12, 9, 7], [1, 1, 1, 1, 2]);
const hunter = row(
  "Sonst wird dich der Jä- ger ho- len",
  [7, 5, 5, 5, 5, 4, 4, 4],
);
const rifle = row("mit dem Schieß- ge- wehr", [4, 2, 2, 4, 0], [1, 1, 1, 1, 2]);
const moonRhythm = [2, 2, 2, 2, 2, 4, 2];
const birds = [0, 4, 7, 12, 9, 9, 7];
const birdsRhythm = [3, 1, 2, 2, 2, 2, 4];
const singing = [7, 7, 5, 5, 4, 4, 2];
const land = [-5, -5, -5, 0, 4, 2, 0, 2];
const landRhythm = [1, 1, 1, 2, 2, 1, 1, 2];
const meeting = row("wo wir uns fin- den", [4, 0, 2, 4, 5], [1, 1, 1, 2, 1]);
const linden = row("wohl un- tern Lin- den", [4, 2, 0, 2, 4], [1, 1, 1, 2, 1]);
export const songbook = [
  {
    id: "hell-wird-der-tag",
    title: lines[0].join(" "),
    credit: "Stimmraum · Übungslied",
    score: melody(0),
  },
  arrange(
    "ode-an-die-freude",
    "Ode an die Freude",
    "L. van Beethoven · F. Schiller · Anfang",
    [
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
    ],
  ),
  arrange(
    "alle-meine-entchen",
    "Alle meine Entchen",
    "Volksweise · erste Strophe",
    [
      row("Al- le mei- ne Ent- chen", [0, 2, 4, 5, 7, 7], [1, 1, 1, 1, 2, 2]),
      lake,
      lake,
      row("Köpf- chen in das Was- ser", [5, 5, 5, 5, 4, 4], [1, 1, 1, 1, 2, 2]),
      row("Schwänz- chen in die Höh", [2, 2, 2, 2, 0], [1, 1, 1, 1, 4]),
    ],
  ),
  arrange(
    "twinkle",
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
  arrange(
    "frere-jacques",
    "Frère Jacques",
    "Französischer Kanon · einstimmig",
    [jacques, jacques, sleep, sleep, bells, bells, ding, ding],
  ),
  arrange(
    "o-tannenbaum",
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
    "auld-lang-syne",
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
  arrange(
    "haenschen-klein",
    "Hänschen klein",
    "Volksweise · Franz Wiedemann · Anfang",
    [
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
      row(
        "Stock und Hut steht ihm gut",
        [7, 4, 4, 5, 2, 2],
        [1, 1, 2, 1, 1, 2],
      ),
      row("ist gar wohl- ge- mut", [0, 4, 7, 7, 0], [2, 2, 1, 1, 2]),
    ],
  ),
  arrange(
    "mary-lamb",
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
  arrange(
    "jingle-bells",
    "Jingle Bells",
    "James Lord Pierpont · Refrain, Schluss",
    [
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
    ],
  ),
  arrange(
    "backe-kuchen",
    "Backe, backe Kuchen",
    "Volksweise · Anfang",
    [
      row("Ba- cke ba- cke Ku- chen", [0, 0, 2, 2, 0, -3], [1, 1, 1, 1, 2, 1]),
      row(
        "der Bä- cker hat ge- ru- fen",
        [-3, 0, 0, 2, 2, 0, -3],
        [1, 1, 1, 1, 1, 2, 1],
      ),
      row("Wer will gu- ten Ku- chen ba- cken", [0, 0, 2, 2, 0, 0, -3, -3]),
      row("der muss ha- ben sie- ben Sa- chen", [0, 0, 2, 2, 0, 0, -3, -3]),
    ],
    { unit: 500, rests: [0, 1, 0, 0] },
  ),
  arrange(
    "der-mond",
    "Der Mond ist aufgegangen",
    "M. Claudius · J. A. P. Schulz · 1. Strophe",
    [
      row("Der Mond ist auf- ge- gan- gen", [0, 2, 0, 5, 4, 2, 0], moonRhythm),
      row(
        "die gold- nen Stern- lein pran- gen",
        [4, 4, 4, 9, 7, 5, 4],
        moonRhythm,
      ),
      row("am Him- mel hell und klar", [4, 4, 4, 5, 4, 2], [2, 2, 2, 2, 2, 4]),
      row(
        "Der Wald steht schwarz und schwei- get",
        [0, 2, 0, 5, 4, 2, 0],
        moonRhythm,
      ),
      row("und aus den Wie- sen stei- get", [4, 4, 4, 9, 7, 5, 4], moonRhythm),
      row(
        "der wei- ße Ne- bel wun- der- bar",
        [4, 4, 4, 5, 4, 2, 2, 0],
        [2, 2, 2, 2, 2, 2, 2, 4],
      ),
    ],
    { unit: 500, rests: [0, 0, 2, 0, 0, 0] },
  ),
  arrange(
    "fuchs",
    "Fuchs, du hast die Gans gestohlen",
    "E. Anschütz · Volksweise · 1. Strophe",
    [
      row("Fuchs du hast die Gans ge- stoh- len", [0, 2, 4, 5, 7, 7, 7, 7]),
      giveBack,
      giveBack,
      hunter,
      rifle,
      row(hunter.text, hunter.notes, [2, 2, 2, 2, 1, 1, 1, 1]),
      rifle,
    ],
    { unit: 500, rests: [0, 2, 2, 0, 2, 0, 2] },
  ),
  arrange(
    "kein-schoener-land",
    "Kein schöner Land",
    "A. W. von Zuccalmaglio · 1. Strophe, vereinfacht",
    [
      row("Kein schö- ner Land in die- ser Zeit", land, landRhythm),
      row("als hier das uns- re weit und breit", land, landRhythm),
      meeting,
      linden,
      row("zur A- bend- zeit", [2, 0, 2, 4], [1, 1, 1, 2]),
      meeting,
      linden,
      row("zur A- bend- zeit", [2, 0, -1, 0], [1, 1, 1, 2]),
    ],
    { unit: 500, rests: [1, 1, 0, 0, 1, 0, 0, 1] },
  ),
  arrange(
    "froh-zu-sein",
    "Froh zu sein bedarf es wenig",
    "A. Mühling · Kanon, einstimmig",
    [
      row("Froh zu sein", [7, 5, 4], [3, 1, 2]),
      row("be- darf es we- nig", [0, -1, 2, 0, 4], [2, 2, 2, 2, 2]),
      row("und wer froh ist", [2, 5, 4, 7], [2, 2, 2, 2]),
      row("ist ein Kö- nig", [-5, -1, 0, 0], [2, 2, 2, 2]),
    ],
    { unit: 500, rests: [0, 0, 0, 0] },
  ),
  arrange(
    "alle-voegel",
    "Alle Vögel sind schon da",
    "Hoffmann von Fallersleben · Volksweise · 1. Strophe, vereinfacht",
    [
      row("Al- le Vö- gel sind schon da", birds, birdsRhythm),
      row("al- le Vö- gel al- le", [5, 7, 4, 0, 2, 0], [3, 1, 2, 2, 4, 2]),
      row("Welch ein Sin- gen Mu- si- ziern", singing, [2, 2, 2, 2, 2, 2, 4]),
      row(
        "Pfei- fen Zwit- schern Ti- re- lirn",
        singing,
        [2, 2, 2, 2, 2, 2, 4],
      ),
      row("Früh- ling will nun ein- mar- schiern", birds, birdsRhythm),
      row(
        "kommt mit Sang und Schal- le",
        [5, 7, 4, 0, 2, 0],
        [3, 1, 2, 2, 4, 2],
      ),
    ],
    { unit: 500, rests: [0, 2, 0, 0, 0, 2] },
  ),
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
  song: "Diese kurze Zeile verbindet wenige Tonschritte mit Text. Sing sie erst auf „La“, dann mit den Wörtern.",
  blind:
    "Merke dir diese kurze Zeile. Wenn sie mit Tonbalken klappt, versuche es ohne sie.",
  low: "Du lagst öfter zu tief. Hör genau hin, wie weit die Melodie steigt.",
  high: "Du lagst öfter zu hoch. Hör genau hin, wie weit die Melodie sinkt.",
  steady: "Bleib bei wiederholten Tönen auf derselben Höhe.",
  rhythm: "Setze das nächste Wort im Puls ein und wechsle dabei den Ton.",
  duration: "Halte den letzten Vokal, bis sein Balken endet.",
  jumps: "Hör dir zuerst den Abstand zwischen dem tiefen und dem hohen Ton an.",
  up: "Folge der Melodie in kleinen Schritten nach oben.",
  down: "Folge der Melodie in kleinen Schritten nach unten.",
};
function goalFor(profile: Profile): keyof typeof goals {
  const path = learningPath(profile);
  const priority = path.needs[0];
  if (
    (path.songNeeds.includes("song") && priority === "song") ||
    priority === "blind"
  )
    return priority;
  if (
    priority === "steady" ||
    priority === "duration" ||
    priority === "rhythm" ||
    priority === "up" ||
    priority === "down" ||
    priority === "jumps"
  )
    return priority;
  const last = latestLesson(profile);
  if (last) {
    if (last.transition)
      return last.transition.to > last.transition.from ? "up" : "down";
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
  const lesson = latestLesson(profile);
  const guided = !!lesson?.learning && !selected;
  // Try the practice line first. No additional song on sparse or weak takes.
  if (
    guided &&
    !lesson!.scores
      .slice(-2)
      .every((s) => s.total >= 3 && s.hit / s.total >= 0.75)
  )
    return;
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
        song: Math.max(0, 9 - score.length) / (1 + jump),
        blind: Math.max(0, 9 - score.length) / (1 + jump),
        low: up,
        high: down,
        steady: repeated,
        rhythm: changes.filter(
          (n, i) => n !== 0 && score[i].duration === score[i + 1].duration,
        ).length,
        duration: score.at(-1)!.duration / 1000 - 1,
        jumps: guided
          ? changes.filter((n) => Math.abs(n) === 2).length
          : jump >= 5
            ? jump
            : 0,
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
        (!guided || (fit.safe.length ? confirmed : distance <= 2)) &&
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
        skill:
          goal === "low"
            ? ("up" as const)
            : goal === "high"
              ? ("down" as const)
              : goal,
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
