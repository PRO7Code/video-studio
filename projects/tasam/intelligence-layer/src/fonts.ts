import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Same bundled fonts as core/remotion (offline rendering; headless Chrome can't reach Google Fonts).
const AR =
  "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0898-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC";
const LAT =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD, U+25CD";
export const arabic = "Readex Pro";
/** brand display face for Latin too (Readex Pro carries Latin glyphs); Space Grotesk kept loaded for other configs */
export const latin = "Readex Pro";
export const mono = "IBM Plex Mono";
/** TAWSAM text face (tokens: --tw-font-text); Readex Pro stays the display face */
export const text = "IBM Plex Sans Arabic";
loadFont({ family: arabic, url: staticFile("fonts/readex-arabic.woff2"), weight: "300 700", unicodeRange: AR });
loadFont({ family: arabic, url: staticFile("fonts/readex-latin.woff2"), weight: "300 700", unicodeRange: LAT });
loadFont({ family: "Space Grotesk", url: staticFile("fonts/grotesk.woff2"), weight: "300 700" });
for (const w of ["300", "400", "500"]) {
  loadFont({ family: text, url: staticFile(`fonts/plex-arabic-${w}-ar.woff2`), weight: w, unicodeRange: AR });
  loadFont({ family: text, url: staticFile(`fonts/plex-arabic-${w}-lat.woff2`), weight: w, unicodeRange: LAT });
}
for (const w of ["400", "500"]) loadFont({ family: mono, url: staticFile(`fonts/plex-mono-${w}.woff2`), weight: w });
