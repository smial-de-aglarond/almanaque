import React, { useState } from "react";
import { createShareUrl, ShareableCalendarState } from "./shareQuery";

export function ShareQueryControl({ state, initialError = false }: { state: ShareableCalendarState; initialError?: boolean }) {
    const [link, setLink] = useState("");
    const [message, setMessage] = useState(initialError ? "El enlace compartido no era válido; se abrió la consulta local de forma segura." : "");

    const copyLink = async () => {
        const nextLink = createShareUrl(window.location.href, state);
        if (!nextLink) {
            setMessage("No se pudo crear el enlace con esta configuración. Revisa la fecha y el origen personalizado.");
            return;
        }
        setLink(nextLink);
        if (!navigator.clipboard?.writeText) {
            setMessage("El enlace está listo para copiarse manualmente.");
            return;
        }
        try {
            await navigator.clipboard.writeText(nextLink);
            setMessage("Enlace de esta consulta copiado. Al abrirlo, la fecha se carga como consulta manual sin reemplazar las preferencias guardadas.");
        } catch {
            setMessage("El navegador no permitió copiarlo. Puedes seleccionar y copiar el enlace que aparece abajo.");
        }
    };

    return <section className="share-query-control" aria-label="Compartir consulta">
        <button type="button" className="text-button" onClick={copyLink}>Compartir esta consulta · Copiar enlace</button>
        {link && <label className="share-query-link">Enlace reproducible<input type="url" readOnly value={link} onFocus={(event) => event.currentTarget.select()} /></label>}
        {message && <p role="status">{message}</p>}
    </section>;
}
