/**
 * The characters the PDF's body font (Carlito, all four styles) can draw. Anything else is printed as a box, and
 * boxes can overlap the text around them (found 2026-12-29 with Hindi). pdfmake cannot fall back to another font for
 * single characters. Hexadecimal code points and ranges; tests/documents/pdf-characters.test.ts compares this list
 * with the font files.
 */
export const PDF_CHARACTER_RANGES =
  '20-7e a0-ac ae-2b9 2bb-2c8 2cb-2f3 2f5 2f7-2ff 305 30d-311 313-315 318-322 325 329-32b 32f 332-333 336 ' +
  '339-33f 343 346-357 359-36f 374-375 37a-37e 384-38a 38c 38e-3a1 3a3-3ce 3d0-475 477-486 488-513 e3f ' +
  '1d00-1d07 1d09-1d58 1d5a-1dca 1dfe-1e9b 1e9e 1ea0-1ef9 1f00-1f15 1f18-1f1d 1f20-1f45 1f48-1f4d 1f50-1f57 ' +
  '1f59 1f5b 1f5d 1f5f-1f7d 1f80-1fb4 1fb6-1fbd 1fbf-1fc4 1fc6-1fd3 1fd6-1fdb 1fdd-1fef 1ff2-1ff4 1ff6-1ffe ' +
  '2000-200f 2012-2022 2026 202f-2030 2033-2034 2039-203a 203c-203e 2044 205e-205f 2070-2071 2074-2094 ' +
  '20a0-20b5 20b8-20b9 20dd 2105 2113 2116-2117 2120 2122 2126 212e 2132 214d-214e 2153-215f 2183-2184 ' +
  '2190-2199 21a8 2202 2206 220f 2211-2212 2215 221a 221e-221f 2229 222b 2248 2260-2261 2264-2265 2302 2310 ' +
  '2320-2321 2460-2473 24ea-24f4 24ff-2500 2502 250c 2510 2514 2518 25a1 25aa-25ab 25ca-25cc 25cf 25e6 2600 ' +
  '263c 2669 2776-277f 2c60-2c6c 2c74-2c77 2e17 a717-a71a a720-a721 f8ff fb00-fb04 fe20-fe23 feff';

/** The same for the serif font of names and headings (Caladea, regular and bold), which has far fewer characters. */
const SERIF_CHARACTER_RANGES =
  '20-7e a0-161 164-17f 192 1fa-1ff 218-21b 237 2c6-2c7 2c9 2d8-2dd 300-304 306-308 30a-30c 326-328 ' +
  '1e80-1e85 1ebc-1ebd 1ef2-1ef3 1ef8-1ef9 2013-2015 2017-201e 2020-2022 2026 2030 2032-2033 2039-203a 203c ' +
  '203e 2044 2074 207f 20a3-20a4 20a7 20ac 2105 2113 2116 2122 2126 212e 215b-215e 2190-2195 21a8 2202 2206 ' +
  '220f 2211-2212 2215 2219-221a 221e-221f 2229 222b 2248 2260-2261 2264-2265 2302 2310 2320-2321 f6c3 ' +
  'fb01-fb02';

type Ranges = (readonly [first: number, last: number])[];
const parse = (list: string): Ranges =>
  list.split(' ').map((range) => {
    const [first = '', last = first] = range.split('-');
    return [parseInt(first, 16), parseInt(last, 16)] as const;
  });
const MAIN = parse(PDF_CHARACTER_RANGES);
const SERIF = parse(SERIF_CHARACTER_RANGES);

/** Spaces and line breaks always count as supported. */
function has(font: Ranges, char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return /\s/.test(char) || font.some(([first, last]) => code >= first && code <= last);
}

const isPlain = (text: string) => /^[\s -~]*$/.test(text); // most text: skip the search

/** True if the PDF can show every character of `text`. */
export function pdfCanShow(text: string): boolean {
  return isPlain(text) || Array.from(text).every((char) => has(MAIN, char));
}

/** True if `text` has a character that the main font can draw and the serif font cannot, such as ₹ or Cyrillic. */
export function serifLacks(text: string): boolean {
  return !isPlain(text) && Array.from(text).some((char) => !has(SERIF, char) && has(MAIN, char));
}
