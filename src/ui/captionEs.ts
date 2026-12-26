/** Solo rótulos de presentación; no interviene en fechas ni reglas. */
import React from "react";

export function captionEs(value: React.ReactNode): React.ReactNode {
    if (Array.isArray(value)) return value.map(captionEs);
    if (React.isValidElement(value)) {
        const element = value as React.ReactElement<{ children?: React.ReactNode }>;
        return element.props.children === undefined ? element
            : React.cloneElement(element, {}, captionEs(element.props.children));
    }
    if (typeof value !== "string") return value;
    return value
        .replace(/New Year's Day Sync:/gi, "Sincronización del Año Nuevo:")
        .replace(/Shire Reckoning/gi, "Cómputo de la Comarca")
        .replace(/Bree Reckoning/gi, "Cómputo de Bree")
        .replace(/Kings' Reckoning/gi, "Cómputo de los Reyes")
        .replace(/Stewards' Reckoning/gi, "Cómputo de los Senescales")
        .replace(/New Reckoning/gi, "Nuevo Cómputo")
        .replace(/Gondor Reckoning/gi, "Cómputo de Gondor")
        .replace(/Rivendell Reckoning/gi, "Cómputo de Rivendel")
        .replace(/The Calendar of Imladris/gi, "El calendario de Imladris")
        .replace(/Potential calendar/gi, "Calendario posible")
        .replace(/of the Second Age/gi, "de la Segunda Edad")
        .replace(/of the Third Age/gi, "de la Tercera Edad")
        .replace(/the year Rivendell was founded/gi, "año de la fundación de Rivendel")
        .replace(/the year Bilbo finds the One Ring, of the death of Smaug, and of The Battle of Five Armies/gi,
            "año en que Bilbo encuentra el Anillo Único, muere Smaug y ocurre la Batalla de los Cinco Ejércitos")
        .replace(/"The Great Years" of the War of the Ring and the downfall of Barad-dûr/gi,
            "los Grandes Años de la Guerra del Anillo y la caída de Barad-dûr")
        .replace(/year view/gi, "vista anual")
        .replace(/with defaults/gi, "con valores iniciales")
        .replace(/Traditional Rules/gi, "reglas tradicionales")
        .replace(/Reformed Rules/gi, "reglas reformadas")
        .replace(/starting from March (\d+)(?:st|nd|rd|th)/gi, "desde el $1 de marzo")
        .replace(/for T\.A\./gi, "para T. E.")
        .replace(/for S\.A\./gi, "para S. E.")
        .replace(/the year Hobbits first settled in Bree/gi, "año en que los hobbits se asentaron por primera vez en Bree")
        .replace(/the year Hobbits first colonized the Shire/gi, "año en que los hobbits colonizaron la Comarca")
        .replace(/date of the destruction of the One Ring/gi, "año de la destrucción del Anillo Único")
        .replace(/horizontal view/gi, "vista horizontal")
        .replace(/with Tolkien month and weekday names/gi, "con nombres narrativos de meses y días")
        .replace(/with Shire month and weekday names/gi, "con nombres hobbits de meses y días")
        .replace(/with Bree month and weekday names/gi, "con nombres de Bree para meses y días")
        .replace(/in English/gi, "en inglés")
        .replace(/in Quenya/gi, "en quenya")
        .replace(/in Sindarin/gi, "en sindarin")
        .replace(/in T\.A\./gi, "en T. E.")
        .replace(/in S\.A\./gi, "en S. E.")
        .replace(/\(maybe\)/gi, "(reconstrucción posible)");
}
