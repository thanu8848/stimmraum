import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Scale } from "./Scale";
import { nameOf, hz } from "./pitch";
import { summarize } from "./rangeAnalysis";
import { ReportView } from "./Placement";
import RangeGuide from "./RangeGuide";
import "./profile.css";
export default function ProfilePage({ profile, target, save, back, redo, home, }) {
    const [round, setRound] = useState();
    const [confirm, setConfirm] = useState(false);
    const [error, setError] = useState("");
    const { history, start } = profile;
    const [saved, setSaved] = useState(false);
    const training = start ? summarize(history, start).training : [];
    const neighbor = start && training.length > 1
        ? training.includes(start + 1)
            ? start + 1
            : start - 1
        : undefined;
    if (round && start)
        return (_jsx(RangeGuide, { neighbor: round === "phrase" ? neighbor : undefined, start: start, history: history, finish: (rows) => {
                if (rows &&
                    !save({ ...profile, start, history: [...history, ...rows] }))
                    return false;
                setRound(undefined);
                setSaved(!!rows);
                return true;
            } }));
    return (_jsxs("main", { className: "guide profile", children: [_jsxs("div", { className: "guideTop", children: [_jsx("label", { children: "MEINE STIMME" }), _jsx("button", { onClick: () => back(), children: home ? "Zur Startseite" : "Zur Übung" })] }), _jsxs("article", { children: [_jsx("h1", { children: "Mein Stimmprofil" }), saved && (_jsx("small", { role: "status", children: "Ergebnis auf diesem Ger\u00E4t gespeichert." })), !start ? (_jsxs(_Fragment, { children: [_jsx("p", { children: "Welcher Ton f\u00FChlt sich leicht an? Du kannst deinen aktuellen \u00DCbungston best\u00E4tigen oder durch Summen einen neuen finden." }), _jsxs("div", { className: "chosen", children: [nameOf(target), " ", _jsxs("em", { children: [Math.round(hz(target)), " Hz"] })] }), _jsx("button", { className: "start", onClick: () => {
                                    if (!save({ start: target, history: [] }))
                                        setError("Speichern nicht möglich. Prüfe deinen Browserspeicher.");
                                }, children: "Als Startton best\u00E4tigen" })] })) : (_jsxs(_Fragment, { children: [_jsxs("button", { className: "start", onClick: () => {
                                    setRound("range");
                                    setSaved(false);
                                }, children: ["Stimmbereich erkunden ", _jsx(ArrowRight, { size: 18 })] }), _jsx(Scale, { start: start, history: history }), !!profile.lessons?.length && (_jsxs("details", { className: "pastReport", children: [_jsxs("summary", { children: ["Trainingsverlauf \u00B7 ", profile.lessons.length, " Einheiten"] }), profile.lessons
                                        .slice()
                                        .reverse()
                                        .map((l, i) => (_jsxs("div", { className: "historyLine", children: [_jsxs("strong", { children: [l.day.split("-").reverse().join("."), " \u00B7", " ", nameOf(l.start), " \u00B7", " ", l.focus === "up" ? "Aufwärts" : "Abwärts"] }), _jsx("p", { children: l.feedback })] }, i)))] })), profile.report && (_jsxs("details", { className: "pastReport", children: [_jsxs("summary", { children: ["Letzte Einstufung \u00B7 ", profile.report.date] }), _jsx(ReportView, { value: profile.report })] })), training.length > 0 && (_jsxs("div", { className: "repeat", children: [_jsx("strong", { children: "Heute \u00FCben" }), neighbor !== undefined && (_jsxs("button", { className: "hear phrase", onClick: () => {
                                            setRound("phrase");
                                            setSaved(false);
                                        }, children: ["Tonfolge \u00FCben \u00B7 ", nameOf(start), " \u2013 ", nameOf(neighbor), " \u2013", " ", nameOf(start)] })), _jsx("p", { children: training.length > 1
                                            ? "Wähle einen angenehmen Ton für die Einzeltonübung."
                                            : "Beginne mit deinem Startton." }), _jsx("div", { className: "trainNotes", children: training.map((n) => (_jsxs("button", { onClick: () => back(n), children: [nameOf(n), " \u00FCben"] }, n))) })] })), history.length > 0 && (_jsxs("small", { children: [history.length, " Messungen \u00B7 Zuletzt am", " ", history.at(-1)?.day.split("-").reverse().join(".")] }))] })), _jsx("button", { onClick: redo, children: "Startton neu summen" }), start &&
                        (confirm ? (_jsxs(_Fragment, { children: [_jsx("p", { children: "Startton, Einstufung, Trainingsverlauf und alle Bereichsmessungen auf diesem Ger\u00E4t l\u00F6schen? Der \u00DCbungston bleibt erhalten." }), _jsxs("div", { className: "buttons", children: [_jsx("button", { onClick: () => setConfirm(false), children: "Behalten" }), _jsx("button", { onClick: () => {
                                                if (!save({ history: [] }))
                                                    setError("Löschen nicht möglich.");
                                                else {
                                                    setConfirm(false);
                                                    setSaved(false);
                                                }
                                            }, children: "Endg\u00FCltig l\u00F6schen" })] })] })) : (_jsx("button", { className: "plain", onClick: () => setConfirm(true), children: "Profil l\u00F6schen" }))), error && _jsx("p", { role: "alert", children: error })] })] }));
}
