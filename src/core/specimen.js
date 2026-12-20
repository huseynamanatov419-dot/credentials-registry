/* The museum and home-page certificates are blank templates. They are shown with a SPECIMEN watermark,
   the ID "SPECIMEN-SAMPLE" and a QR code to /c/SPECIMEN baked into the image files themselves, so a copy of
   the file still says what it is. The handlers below only make casual saving harder; a screenshot still works,
   which is why the watermark lives in the pixels. */
export const isSpecimen = (id) => /^SPECIMEN(-?SAMPLE)?$/i.test(String(id || "").trim());
const stop = (e) => e.preventDefault();
export const guard = { onContextMenu: stop, onDragStart: stop, draggable: false };
