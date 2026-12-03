// pdfmake 0.3's browser build ships no type declarations; its shape is checked at runtime
// (packages/render-pdf/src/browser.ts). Same declaration as packages/render-pdf/src/pdfmake-browser.d.ts,
// which only the packages' own type check sees.
declare module 'pdfmake/build/pdfmake.js' {
  const pdfMake: unknown;
  export default pdfMake;
}
