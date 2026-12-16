export const KUNCI_TEMA = "elevo.tema";

/**
 * Dijalankan di <head> sebelum halaman tampil, supaya tidak ada kilatan
 * tampilan terang saat mode gelap dipilih. Harus berdiri sendiri (tanpa import).
 */
export const SKRIP_TEMA = `(function(){try{var t=localStorage.getItem("${KUNCI_TEMA}")||"sistem";var g=t==="gelap"||(t==="sistem"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("gelap",g);}catch(e){}})();`;

