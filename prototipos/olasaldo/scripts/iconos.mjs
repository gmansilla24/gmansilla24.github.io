// Genera js/iconos.js: un sprite SVG con los íconos de Tabler (MIT) que usa el prototipo.
// Son los mismos que el archivo de Figma (Icon/<nombre>). Para sumar uno: agregarlo a la lista y correr npm run build:iconos.
import { readFileSync, writeFileSync } from "node:fs";

const ICONOS = [
  // Los del sistema de diseño de Figma
  "send", "chevron-left", "alert-circle", "x", "wallet", "receipt", "currency-dollar", "tools-kitchen-2", "menu-2",
  "chevron-right", "message-chatbot", "chevron-down", "users", "speakerphone", "chevron-up", "settings", "apps", "bell",
  "headset", "bolt", "alert-triangle", "info-circle", "qrcode", "credit-card", "circle-check", "messages", "mail", "layout-sidebar",
  "dots-vertical", "trash", "pencil", "home", "basket",
  // Propios del prototipo (panel de Probar estados y piezas de código)
  "adjustments-horizontal", "refresh", "brand-whatsapp", "check", "copy", "clock", "player-play", "arrow-left"
];

const simbolos = ICONOS.map((n) => {
  const svg = readFileSync(`node_modules/@tabler/icons/icons/outline/${n}.svg`, "utf8");
  const cuerpo = svg
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/, "")
    .replace(/\s+/g, " ")
    .trim();
  return `<symbol id="i-${n}" viewBox="0 0 24 24">${cuerpo}</symbol>`;
}).join("");

const js = `/* Generado por scripts/iconos.mjs: no editar a mano. Íconos de Tabler Icons (MIT, ver fonts/LICENSE-Tabler.txt). */
(function () {
  var s = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${simbolos.replace(/'/g, "\\'")}</svg>';
  var d = document.createElement("div"); d.innerHTML = s; document.body.insertBefore(d.firstChild, document.body.firstChild);
})();
`;
writeFileSync("js/iconos.js", js);
console.log(`js/iconos.js: ${ICONOS.length} íconos`);
