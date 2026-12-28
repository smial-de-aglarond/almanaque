// Publish only the editorial chapters and bibliography from the working manuscript.
// The development note and integration checklist must stay out of the website bundle.
module.exports = function markdownPublicLoader(source) {
    const firstChapter = source.indexOf("# Guía · Comprender el tiempo de la Tierra Media");
    const internalChecklist = source.indexOf("## Verificaciones de integración (no publicar)");
    if (firstChapter < 0 || (internalChecklist >= 0 && internalChecklist <= firstChapter)) {
        throw new Error("Theoretical manuscript boundaries were not found; refusing to publish unchecked notes.");
    }
    // The local manuscript may contain an internal checklist. The public source
    // ZIP omits that section entirely, so both forms must build the same site.
    const content = source.slice(firstChapter, internalChecklist < 0 ? undefined : internalChecklist).trimEnd();
    return `module.exports = ${JSON.stringify(content)};`;
};
