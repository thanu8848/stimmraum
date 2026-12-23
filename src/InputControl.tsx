import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Studio, chooseInput, inputChoice, resetInput } from "./audio";
import { calibrate, meterPercent, testMs, type InputFrame } from "./inputLevel";
import "./input.css";

export function InputMeter({ studio }: { studio: Studio }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((v) => v + 1), 100);
    return () => window.clearInterval(id);
  }, []);
  const frame = studio.frame;
  const value = meterPercent(frame?.rms ?? 0);
  const status = !frame
    ? "Warte auf Signal"
    : frame.clipped
      ? "Zu laut"
      : frame.voiced
        ? "Tonhöhe erkannt"
        : frame.rms < 0.00032
          ? "Sehr leise"
          : "Signal kommt an";
  return (
    <div className="inputMeter">
      <div>
        <span>Mikrofon</span>
        <b>{status}</b>
      </div>
      <div
        role="meter"
        aria-label="Mikrofonpegel"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i
          style={{
            width: value + "%",
            background: frame?.clipped
              ? "#b84622"
              : frame?.voiced
                ? "#10795f"
                : "#7041ce",
          }}
        />
      </div>
      <small>
        {studio.inputLabel}
        {studio.sensitivity.gain > 1.1 ? " · Empfindlichkeit erhöht" : ""}
      </small>
    </div>
  );
}

export default function InputControl() {
  const [studio] = useState(() => new Studio());
  const dialog = useRef<HTMLDialogElement>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState(inputChoice);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState("");
  const timer = useRef(0),
    run = useRef(0);
  function stop() {
    ++run.current;
    studio.stop();
    clearTimeout(timer.current);
    setBusy(false);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        stop();
        dialog.current?.close();
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      run.current++;
      clearTimeout(timer.current);
      studio.stop();
    };
  }, [studio]);
  async function list() {
    try {
      const inputs = await navigator.mediaDevices.enumerateDevices();
      setDevices(
        inputs.filter(
          (d) =>
            d.kind === "audioinput" &&
            d.deviceId &&
            d.deviceId !== "default" &&
            d.label,
        ),
      );
    } catch {
      setDevices([]);
    }
  }
  async function start() {
    stop();
    const id = run.current;
    setMessage("");
    setBusy(true);
    setPrompt("Mikrofon freigeben …");
    const frames: InputFrame[] = [];
    let first: number | undefined;
    function fail() {
      if (id !== run.current) return;
      stop();
      setMessage(
        "Kein Mikrofon verfügbar. Prüfe die Freigabe und versuche es mit dem Standardmikrofon.",
      );
    }
    timer.current = window.setTimeout(fail, 25000);
    try {
      const ok = await studio.start(
        () => {
          if (id !== run.current || studio.measuringRoom) return;
          first ??= performance.now();
          const time = performance.now() - first;
          setPrompt(
            "Jetzt „Mmm“ summen · " +
              Math.ceil(Math.max(0, testMs - time) / 1000) +
              " s",
          );
          if (studio.frame) frames.push(studio.frame);
          if (time < testMs) return;
          const result = calibrate(studio.quiet, frames);
          const unavailable =
            result.setting && !studio.applySensitivity(result.setting);
          setMessage(
            unavailable
              ? "Dieser Browser meldet keine Mikrofonkennung. Die Einstellung lässt sich nicht übernehmen."
              : result.message,
          );
          stop();
        },
        fail,
        "check",
      );
      if (!ok || id !== run.current) return;
      setPrompt("Kurz still bleiben …");
      void list();
      clearTimeout(timer.current);
      timer.current = window.setTimeout(fail, 8000);
    } catch {
      fail();
    }
  }
  return (
    <>
      <button
        className="inputSetup"
        onClick={() => {
          setDevice(inputChoice());
          setMessage("");
          dialog.current?.showModal();
          void list();
        }}
      >
        <SlidersHorizontal size={17} /> Mikrofon einstellen
      </button>
      <dialog
        className="inputDialog"
        aria-label="Mikrofon einstellen"
        ref={dialog}
        onClose={stop}
      >
        <div>
          <h2>Mikrofon einstellen</h2>
          <p>
            Bleib im normalen Abstand zum Gerät. Sei zuerst kurz still und summe
            dann drei Sekunden auf „Mmm“.
          </p>
          {!busy && (
            <>
              <select
                aria-label="Mikrofon auswählen"
                value={device}
                onChange={(e) => {
                  chooseInput(e.target.value);
                  setDevice(e.target.value);
                  setMessage("");
                }}
              >
                <option value="">Standardmikrofon</option>
                {device && !devices.some((d) => d.deviceId === device) && (
                  <option value={device}>Gewähltes Mikrofon</option>
                )}
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
              {!devices.length && (
                <small>
                  Weitere Eingänge erscheinen nach der Freigabe, sofern der
                  Browser sie anbietet.
                </small>
              )}
            </>
          )}
          {busy ? (
            <>
              <strong role="status">{prompt}</strong>
              <InputMeter studio={studio} />
              <button onClick={stop}>Messung stoppen</button>
            </>
          ) : (
            <>
              {message && <strong role="status">{message}</strong>}
              <button className="start" onClick={start}>
                {message ? "Erneut messen" : "Pegel prüfen"}
              </button>
              <button
                onClick={() => {
                  resetInput();
                  setDevice("");
                  setMessage("Standardeinstellungen aktiv.");
                }}
              >
                Zurücksetzen
              </button>
            </>
          )}
          <small>
            Gilt für diese Seite bis zum Neuladen. Es wird kein Audio
            gespeichert.
          </small>
          <button
            onClick={() => {
              stop();
              dialog.current?.close();
            }}
          >
            Schließen
          </button>
        </div>
      </dialog>
    </>
  );
}
