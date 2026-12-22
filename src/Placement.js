import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import Ear from "./Ear";
import { nameOf } from "./pitch";
import RangeGuide from "./RangeGuide";
import { Scale } from "./Scale";
import ExercisePlayer from "./ExercisePlayer";
import { exercises, report, titles, span, } from "./assessment";
import "./assessment.css";
export function ReportView({ value, train, }) {
    const { counts, tips, strong, shifted } = value;
    return (_jsxs("div", { className: "report", children: [_jsxs("small", { children: ["Startton ", nameOf(value.start), " \u00B7 Aufgabenbereich ", span(value.notes)] }), strong.length > 0 && (_jsxs("p", { children: [_jsx("b", { children: "Das gelang dir gut" }), _jsx("br", {}), strong.map((k) => titles[k]).join(" · ")] })), shifted > 0 && (_jsxs("p", { children: ["Bei ", shifted, " ", shifted === 1 ? "Melodie" : "Melodien", " auf \u201EMa\u201C stimmten die Abst\u00E4nde trotz verschobenem Startton."] })), counts.blind.total > 0 && counts.blind.hit < counts.blind.total && (_jsxs("p", { children: ["Ohne Tonbalken hast du ", counts.blind.hit, " von ", counts.blind.total, " ", "T\u00F6nen getroffen. Sing \u201Eund sing mich frei\u201C zuerst mit Tonbalken und danach aus dem Ged\u00E4chtnis."] })), _jsx("h2", { children: "Dein \u00DCbungsplan" }), !tips.length && (_jsxs("p", { children: ["Keine wiederholte Schwierigkeit sicher erkennbar.", " ", counts.song.total >= 8
                        ? "Sing das Lied im Song-Modus am Stück."
                        : "Vervollständige zuerst die offenen Aufgaben."] })), tips.map(({ skill, text, task }, i) => (_jsxs("div", { className: "tip", children: [_jsxs("b", { children: [i + 1, ". ", titles[skill], " \u00B7 ", counts[skill].hit, "/", counts[skill].total] }), _jsx("p", { children: text }), train && _jsx("button", { onClick: () => train(task), children: "Jetzt \u00FCben" })] }, skill))), _jsx("h2", { children: "Deine Ergebnisse" }), _jsx("small", { children: "Treffer von auswertbaren Versuchen. Unklare und ausgelassene T\u00F6ne z\u00E4hlen nicht. Wechsel bewerten den gesungenen Abstand. Die letzte Zeile ist eine einzelne Stichprobe." }), Object.keys(titles).map((k) => (_jsxs("div", { className: "scoreLine", children: [_jsx("span", { children: titles[k] }), _jsx("b", { children: counts[k].total
                            ? counts[k].hit + " / " + counts[k].total
                            : "Offen" })] }, k))), _jsx("small", { children: "Eine Momentaufnahme. F\u00FCr eine \u00DCbungsempfehlung brauchen wir mindestens drei Messwerte und mehrere Fehler. F\u00FCr eine Empfehlung m\u00FCssen die Fehler in verschiedenen Aufgaben auftreten und die Trefferquote unter 75 % liegen." })] }));
}
export default function Assessment({ profile, start, single, save, exit, }) {
    const [stage, setStage] = useState("range");
    const [rows, setRows] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [takes, setTakes] = useState([]);
    const [practice, train] = useState();
    const [error, setError] = useState(false);
    const history = [...profile.history, ...rows];
    const { tasks, notes, verified, blocked } = exercises({ history, start }, start);
    const rest = blocked || rows.some((r) => r.rating === "Anstrengend");
    const index = practice ?? takes.length;
    const value = report(start, notes, single, answers, takes);
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [stage, index, practice]);
    if (stage === "range")
        return (_jsx(RangeGuide, { start: start, history: profile.history, skip: () => setStage("ear"), finish: (data) => {
                if (data) {
                    setRows(data);
                    setStage("ear");
                }
                else
                    exit();
                return true;
            } }));
    const practicing = practice !== undefined;
    const ear = stage === "ear" || practice === -1 || practice === -2;
    const done = stage === "report" && !practicing;
    const task = index === -3
        ? {
            ...tasks[0],
            title: "Startton halten",
            cues: tasks[0].cues.map((c) => ({ ...c, note: start })),
        }
        : tasks[index];
    return (_jsxs("main", { className: "guide assessment", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: practicing
                            ? "ÜBUNG"
                            : done
                                ? "AUSWERTUNG"
                                : ear
                                    ? "3/5 · GEHÖR"
                                    : index < 4
                                        ? "4/5 · MELODIEN"
                                        : "5/5 · TESTLIED" }), _jsx("button", { onClick: practicing ? () => train(undefined) : exit, children: practicing
                            ? "Zurück"
                            : done
                                ? "Ohne Speichern schließen"
                                : "Abbrechen" })] }), _jsx("article", { children: done ? (_jsxs(_Fragment, { children: [_jsx("h1", { children: "Deine Einstufung" }), rest && (_jsx("p", { children: "Bitte pausiere heute mit dem Singen. Die Gesangsaufgaben wurden ausgelassen." })), _jsx(ReportView, { value: value, train: rest ? undefined : train }), history.length > 0 && _jsx(Scale, { start: start, history: history }), _jsx("small", { children: "Speichert Startton, Bereich und die letzte Auswertung lokal auf diesem Ger\u00E4t. Audio wird nicht gespeichert." }), error && (_jsx("p", { role: "alert", children: "Speichern fehlgeschlagen. Pr\u00FCfe den Browserspeicher." })), _jsx("button", { className: "start", onClick: () => setError(!save({ ...profile, start, history, report: value })), children: "Im Stimmprofil speichern" })] })) : ear ? (_jsx(Ear, { practice: practice, finish: (a) => {
                        if (practicing)
                            return train(undefined);
                        setAnswers(a);
                        setStage(rest ? "report" : "sing");
                    } })) : (_jsxs(_Fragment, { children: [_jsx(ExercisePlayer, { practice: practicing, task: task, index: index, finish: (r, final) => {
                                if (practicing)
                                    return train(undefined);
                                setTakes([...takes, r]);
                                if (final || index === 7)
                                    setStage("report");
                            } }, index), !practicing && (_jsx(_Fragment, { children: _jsxs("small", { children: [span(notes), " \u00B7", " ", verified
                                        ? "In deiner gemessenen Lage"
                                        : "Vorläufige Lage nach Startton", ". Sing nur, wenn es bequem ist."] }) }))] })) })] }));
}
