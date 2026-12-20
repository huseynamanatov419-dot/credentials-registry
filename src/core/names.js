/* Azerbaijani letters -> the official English spelling of a name, so every certificate font can draw it:
   Ə→E, Ş→Sh, Ç→Ch, Ğ→Gh, Ü→U, Ö→O, İ→I, ı→i (lower case alike). Spaces are tidied; nothing else changes. */
const MAP = { Ə: "E", ə: "e", Ş: "Sh", ş: "sh", Ç: "Ch", ç: "ch", Ğ: "Gh", ğ: "gh", Ü: "U", ü: "u", Ö: "O", ö: "o", İ: "I", ı: "i" };
const RE = /[ƏəŞşÇçĞğÜüÖöİı]/g;

export const latinName = (s) => String(s ?? "").normalize("NFC").replace(RE, (ch) => MAP[ch]).replace(/\s+/g, " ").trim();
export const hasAzLetters = (s) => /[ƏəŞşÇçĞğÜüÖöİı]/.test(String(s ?? "").normalize("NFC"));
