/* page d'essai, provisoire : déconnecté, on ne montre rien et on revient à l'accueil */
if (window.LOC && !LOC.uid()) { document.documentElement.style.visibility = 'hidden'; location.replace('./'); }
