/** Introducción de Ororumer, aportada por el usuario. Contenido editorial ajeno al motor. */
import React from "react";

export default function Introduction() {
    return (
        <details className="introduction">
            <summary>
                <span>Antes de mirar el calendario</span>
                <span className="introduction-hint">
                    Una invitación desde Aglarond
                </span>
            </summary>
            <div className="introduction-copy">
                <p>
                    Cuando empecé a leer <em>El Señor de los Anillos</em>, me
                    llamaban la atención las fechas. Ahí estaban, familiares y
                    cómodas: diciembre, enero, el 25 de marzo. Yo las leía como
                    si fueran las nuestras. Pero algo no terminaba de encajar.
                    ¿Cómo podían coincidir nuestros meses con los de la Comarca?
                    ¿Qué calendario usaban los hobbits? ¿Y por qué Tolkien había
                    puesto fechas tan precisas en una historia que parecía venir
                    de un mundo tan remoto?
                </p>
                <p>
                    La respuesta estaba al final del camino, en los apéndices.
                    Allí descubrí que las fechas de la narración pertenecen al
                    calendario de la Comarca, aunque Tolkien las presenta con
                    nombres que nosotros reconocemos. En su juego de traductor
                    del Libro Rojo de la Frontera del Oeste, los días y los
                    meses también pasan por una traducción: el lector recibe
                    nombres modernos donde hobbits, elfos y hombres usaban
                    otros. Y esa equivalencia no siempre es exacta. Por
                    ejemplo, el 25 de Rethe, la fecha de la caída de Barad-dûr,
                    no tiene por qué ser nuestro 25 de marzo. Si hiciéramos
                    coincidir el primer día del año hobbit con nuestro 1 de
                    enero, correspondería al 27 de marzo en un año gregoriano
                    ordinario y al 26 en uno bisiesto. Todo depende del punto
                    de partida que elijamos para relacionar los dos calendarios.
                </p>
                <p>
                    <a href="#guia/1">¿Por qué cambia esa fecha?</a>
                </p>
                <p>
                    A mí me tomó tiempo descubrirlo. Este sitio nace de aquella
                    curiosidad y se apoya en el trabajo original de{" "}
                    <strong><a href="https://github.com/psarando" target="_blank" rel="noopener noreferrer">Paul Sarando<span aria-hidden="true"> ↗</span><span className="sr-only"> (abre en una pestaña nueva)</span></a></strong>, quien creó el código que
                    permite calcular y visualizar estos calendarios. Con su
                    autorización y dándole el crédito que merece, queremos
                    acercar esa herramienta a lectores hispanohablantes y
                    aportar nuestra propia mirada desde el Smial de Aglarond y
                    la Sociedad Tolkiendili de México, A.C.
                </p>
                <p className="introduction-resources">
                    Puedes conocer más sobre su trabajo en el{" "}
                    <a href="https://shirereckoningproject.wordpress.com/" target="_blank" rel="noopener noreferrer">
                        blog The Shire Reckoning Project (en inglés) ↗
                        <span className="sr-only"> (abre en una pestaña nueva)</span>
                    </a>{" "}
                    y consultar la{" "}
                    <a href="https://psarando.github.io/shire-reckoning/" target="_blank" rel="noopener noreferrer">
                        aplicación original Shire Reckoning ↗
                        <span className="sr-only"> (abre en una pestaña nueva)</span>
                    </a>.
                </p>
                <p>
                    Te invitamos a recorrer los calendarios de la Comarca,
                    Rivendel y Gondor, y a descubrir la historia que se esconde
                    detrás de cada día. Porque a veces una fecha familiar puede
                    ser la puerta de entrada a un mundo mucho más grande.
                </p>
                <p>
                    <strong>
                        ¿Te gustaría averiguar qué fecha sería hoy en la
                        Comarca?
                    </strong>
                </p>
                <p className="introduction-author">Ororumer</p>
                <p className="introduction-signature">
                    <em>
                        Calendarios de la Tierra Media · Una exploración de
                        Aglarond
                    </em>
                </p>
            </div>
        </details>
    );
}
