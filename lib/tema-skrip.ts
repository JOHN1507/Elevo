export const KUNCI_TEMA = "elevo.tema";

/**
 * Dijalankan di <head> sebelum halaman tampil, supaya tidak ada kilatan
 * tampilan terang saat mode gelap dipilih. Harus berdiri sendiri (tanpa import).
 */
export const SKRIP_TEMA = `(function(){try{var t=localStorage.getItem("${KUNCI_TEMA}")||"sistem";var g=t==="gelap"||(t==="sistem"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("gelap",g);}catch(e){}})();`;


export const KUNCI_SAMBUT = "elevo.sambut";

/**
 * Layar sambutan: tampil sekali setiap aplikasi dibuka (per tab), bukan setiap pindah halaman.
 * Skrip ini memilih sapaan sesuai jam dan menyalakan kelas html.sambut sebelum halaman tampil,
 * supaya sambutan sudah ada di layar sejak awal tanpa kedip.
 */
export const SKRIP_SAMBUT = `(function(){try{if(sessionStorage.getItem("${KUNCI_SAMBUT}"))return;sessionStorage.setItem("${KUNCI_SAMBUT}","1");var j=new Date().getHours();var d=document.documentElement;d.dataset.sapa=j<4||j>=18?"malam":j<11?"pagi":"siang";d.classList.add("sambut");}catch(e){}})();`;
