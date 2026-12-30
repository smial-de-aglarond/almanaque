import React, { useEffect, useState } from "react";
import { PROFESSOR_TOAST_ORIGIN_YEAR } from "./ephemerides";

export interface ToastCountdownState {
    activeWindow: boolean;
    isToastTime: boolean;
    target: Date;
    remainingMs: number;
}

function localToastTime(year: number): Date {
    const target = new Date(0);
    target.setFullYear(year, 0, 3);
    target.setHours(21, 0, 0, 0);
    return target;
}

function localWindowStart(year: number): Date {
    const start = new Date(0);
    start.setFullYear(year, 0, 1);
    start.setHours(0, 0, 0, 0);
    return start;
}

function localWindowEnd(year: number): Date {
    const end = new Date(0);
    end.setFullYear(year, 0, 4);
    end.setHours(0, 0, 0, 0);
    return end;
}

export function getToastCountdownState(now: Date): ToastCountdownState {
    const year = now.getFullYear();
    const start = localWindowStart(year);
    const end = localWindowEnd(year);
    const currentTarget = localToastTime(Math.max(year, PROFESSOR_TOAST_ORIGIN_YEAR));
    const activeWindow = year >= PROFESSOR_TOAST_ORIGIN_YEAR
        && now.getTime() >= start.getTime()
        && now.getTime() < end.getTime();
    const isToastTime = activeWindow && now.getTime() >= currentTarget.getTime();
    const target = currentTarget.getTime() >= now.getTime()
        ? currentTarget
        : localToastTime(year + 1);

    return {
        activeWindow,
        isToastTime,
        target,
        remainingMs: Math.max(0, target.getTime() - now.getTime()),
    };
}

function countdownParts(remainingMs: number) {
    const seconds = Math.max(0, Math.floor(remainingMs / 1000));
    return {
        days: Math.floor(seconds / 86400),
        hours: Math.floor((seconds % 86400) / 3600),
        minutes: Math.floor((seconds % 3600) / 60),
        seconds: seconds % 60,
    };
}

function pad(value: number): string {
    return String(value).padStart(2, "0");
}

export function ToastCountdown({ mode = "home" }: { mode?: "home" | "compact" }) {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const refresh = () => setNow(new Date());
        const timer = window.setInterval(refresh, 1000);
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") refresh();
        };
        window.addEventListener("focus", refresh);
        window.addEventListener("pageshow", refresh);
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", refresh);
            window.removeEventListener("pageshow", refresh);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, []);

    const state = getToastCountdownState(now);
    if (mode === "home" && !state.activeWindow) return null;

    if (state.isToastTime) {
        return mode === "home"
            ? <section className="toast-countdown toast-countdown-home" aria-label="Brindis por Tolkien">
                <span className="eyebrow">3 DE ENERO · 21:00 EN TU HORA LOCAL</span>
                <h2>El mundo brinda por el Profesor</h2>
                <p className="toast-now">¡El Profesor!</p>
                <p>Levanta una copa con cualquier bebida y brinda en su memoria.</p>
            </section>
            : <p className="toast-countdown-compact">Hoy, a las 21:00 locales: <strong>¡El Profesor!</strong></p>;
    }

    const parts = countdownParts(state.remainingMs);
    const targetLabel = `3 de enero de ${state.target.getFullYear()}, 21:00 hora local`;
    const countdown = <span className="toast-clock" role="timer" aria-live="off" aria-label={`Faltan ${parts.days} días, ${parts.hours} horas, ${parts.minutes} minutos y ${parts.seconds} segundos`}>
        <span><strong>{parts.days}</strong><small>días</small></span>
        <span><strong>{pad(parts.hours)}</strong><small>horas</small></span>
        <span><strong>{pad(parts.minutes)}</strong><small>minutos</small></span>
        <span><strong>{pad(parts.seconds)}</strong><small>segundos</small></span>
    </span>;

    return mode === "home"
        ? <section className="toast-countdown toast-countdown-home" aria-label="Cuenta regresiva del brindis por Tolkien">
            <span className="eyebrow">3 DE ENERO · 21:00 EN TU HORA LOCAL</span>
            <h2>El mundo brinda por el Profesor</h2>
            <p>La tradición invita a levantar una copa con cualquier bebida y decir «¡El Profesor!».</p>
            {countdown}
            <span className="toast-target">Próximo brindis: {targetLabel}</span>
        </section>
        : <p className="toast-countdown-compact">Próximo brindis por el Profesor, {targetLabel}: {countdown}</p>;
}
