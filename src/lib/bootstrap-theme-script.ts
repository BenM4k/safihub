/**
 * Inline synchronous bootstrap script executed in <head> before React hydration
 * so saved cookie locale (`NEXT_LOCALE`) and accessibility/theme classes apply
 * immediately without flash of unstyled content.
 */
export const BOOTSTRAP_THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/);var l=m?decodeURIComponent(m[1]):"";if(l==="fr"||l==="en"||l==="sw")document.documentElement.lang=l;var p=localStorage.getItem("safihub_preferences");var j=p?JSON.parse(p):null;var t=(j&&j.theme)||localStorage.getItem("safihub_theme")||"system";var d=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");if(j){if(j.textSize&&j.textSize!=="default")document.documentElement.classList.add("text-size-"+j.textSize);if(j.highContrast)document.documentElement.classList.add("high-contrast");if(j.calmMotion)document.documentElement.classList.add("reduce-motion");if(j.readingFocus)document.documentElement.classList.add("reading-focus");if(j.easierToSee)document.documentElement.classList.add("easier-to-see");}}catch(e){}})();`;
