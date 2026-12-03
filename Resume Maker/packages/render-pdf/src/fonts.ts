/**
 * PDF font registry (TD-007). Files live in packages/render-pdf/fonts (SIL OFL 1.1).
 * Logical family names here must match FontPair['pdf'] in the layout IR.
 */
export const PDF_FONT_FILES = {
  Carlito: {
    normal: 'Carlito-Regular.ttf',
    bold: 'Carlito-Bold.ttf',
    italics: 'Carlito-Italic.ttf',
    bolditalics: 'Carlito-BoldItalic.ttf',
  },
  Caladea: {
    normal: 'Caladea-Regular.ttf',
    bold: 'Caladea-Bold.ttf',
    italics: 'Caladea-Italic.ttf',
    bolditalics: 'Caladea-BoldItalic.ttf',
  },
} as const;

export const ALL_FONT_FILES: string[] = Object.values(PDF_FONT_FILES).flatMap((f) => Object.values(f));
