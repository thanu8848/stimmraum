import { useEffect, useRef, useState } from "react";
import { instrument } from "./instrument";
import { outputMode } from "./audio";
import { instrumentTone } from "./piano";
import type { SongCue } from "./song";
import { atTime } from "./timeline";
import { nameOf } from "./pitch";

type Mode = "Klavier" | "Meine Stimme" | "Vergleichen";
type Player = { ctx: AudioContext; timer?: number };

export default function Compare({
  take,
  cues,
  discard,
}: {
  take: AudioBuffer;
  cues: SongCue[];
  discard: () => void;
}) {
  const player = useRef<Player | undefined>(undefined);
  const [section, setSection] = useState("all");
  const [play, setPlay] = useState<{ title: string; progress: number }>();
  const [failed, setFailed] = useState(false);
  const selection = cues.filter(
    (c, i) =>
      section === "all" || section === "line" + c.row || section === "word" + i,
  );
  const first = selection[0],
    last = selection.at(-1)!;
  const seconds = (last.start + last.duration - first.start) / 1000;

  function stop() {
    const p = player.current;
    player.current = undefined;
    if (p) {
      window.clearInterval(p.timer);
      void p.ctx.close();
      outputMode("auto");
    }
    setPlay(undefined);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  async function start(mode: Mode) {
    stop();
    setFailed(false);
    try {
      const ctx = new AudioContext();
      outputMode("playback");
      const p: Player = { ctx };
      player.current = p;
      await ctx.resume();
      if (player.current !== p) return;
      const base = ctx.currentTime + 0.05;
      const vocalStart = mode === "Vergleichen" ? seconds + 0.45 : 0;
      const duration = vocalStart + seconds;
      if (mode !== "Meine Stimme") {
        for (const cue of selection)
          instrumentTone(
            ctx,
            base + (cue.start - first.start) / 1000,
            cue.note,
            cue.duration / 1000,
            0.22,
          );
      }
      if (mode !== "Klavier") {
        const source = ctx.createBufferSource(),
          gain = ctx.createGain();
        source.buffer = take;
        const t = base + vocalStart;
        gain.gain
          .setValueAtTime(0, t)
          .linearRampToValueAtTime(1, t + 0.008)
          .setValueAtTime(1, t + seconds - 0.02)
          .linearRampToValueAtTime(0, t + seconds);
        source.connect(gain).connect(ctx.destination);
        source.start(t, first.start / 1000, seconds);
      }
      function update() {
        if (player.current !== p) return;
        const elapsed = Math.max(0, ctx.currentTime - base);
        if (elapsed >= duration) {
          stop();
          return;
        }
        const vocal = mode !== "Klavier" && elapsed >= vocalStart;
        const time = first.start + (elapsed - (vocal ? vocalStart : 0)) * 1000;
        const cue = selection[atTime(selection, time)];
        const title = cue
          ? (vocal ? "Meine Stimme" : instrument()) +
            " · " +
            cue.label +
            " · Ziel " +
            nameOf(cue.note)
          : "Pause";
        setPlay({ title, progress: elapsed / duration });
      }
      update();
      p.timer = window.setInterval(update, 50);
    } catch {
      stop();
      setFailed(true);
    }
  }
  return (
    <div className="compare">
      <strong>Hörvergleich</strong>
      <select
        value={section}
        aria-label="Abschnitt anhören"
        onChange={(event) => {
          stop();
          setSection(event.target.value);
        }}
      >
        <option value="all">
          {cues[0].row === cues.at(-1)!.row ? "Ganze Zeile" : "Ganzes Lied"}
        </option>
        {cues[0].row !== cues.at(-1)!.row &&
          Array.from(new Set(cues.map((c) => c.row))).map((r) => (
            <option key={r} value={"line" + r}>
              Zeile {r + 1}
            </option>
          ))}
        {cues.map((c, i) => (
          <option key={i} value={"word" + i}>
            {i + 1}. {c.label} · {nameOf(c.note)}
          </option>
        ))}
      </select>
      <div className="buttons">
        {(["Klavier", "Meine Stimme", "Vergleichen"] as const).map((mode) => (
          <button
            key={mode}
            className={mode === "Vergleichen" ? "start" : ""}
            onClick={() => start(mode)}
          >
            {mode === "Klavier" ? instrument() : mode}
          </button>
        ))}
      </div>
      {play ? (
        <>
          <progress max="1" value={play.progress} />
          <div className="listenState">
            <span>{play.title}</span>
            <button onClick={stop}>Stopp</button>
          </div>
        </>
      ) : (
        <small>
          „Vergleichen“ spielt erst{" "}
          {instrument() === "Klavier" ? "das Klavier" : "die Gitarre"}, dann
          deinen Gesang.
        </small>
      )}
      {failed && (
        <p role="alert">Wiedergabe nicht möglich. Prüfe deine Audioausgabe.</p>
      )}
      <button
        className="link"
        onClick={() => {
          stop();
          discard();
        }}
      >
        Aufnahme löschen
      </button>
    </div>
  );
}
