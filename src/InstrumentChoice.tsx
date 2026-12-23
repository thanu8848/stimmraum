import { chooseInstrument, instrument } from "./instrument";
import { useSyncExternalStore } from "react";
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useInstrument() {
  return useSyncExternalStore(subscribe, instrument);
}
export default function InstrumentChoice({ disabled }: { disabled?: boolean }) {
  const choice = useInstrument();
  return (
    <div
      role="group"
      aria-label="Instrument zum Vorspielen"
      className="instruments"
    >
      {(["Klavier", "Gitarre"] as const).map((name) => (
        <button
          type="button"
          key={name}
          disabled={disabled}
          aria-pressed={choice === name}
          onClick={() => {
            chooseInstrument(name);
            listeners.forEach((listener) => listener());
          }}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
