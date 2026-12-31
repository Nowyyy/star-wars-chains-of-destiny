'use strict';
// Libellés éditables de donnees/monde.json.
// Les libellés éditables sont chargés séparément des règles de jeu.
let donneesMonde=null;
function libelle(section,cle,repli){const value=donneesMonde?.[section]?.[cle];return typeof value==='string'&&value.trim()?value:repli}
function planeteCourante(){const m=donneesMonde;return m?.planetes?.[m.planete_active]||null}
function appliquerDonneesMonde(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Données du monde invalides');
 donneesMonde=data;
 if(scene==='walk'&&panel.querySelector('#pad'))refreshZoneControls();
}
async function rechargerDonneesMonde(){try{const response=await fetch('donnees/monde.json',{cache:'no-store'});if(!response.ok)throw new Error('Fichier indisponible');appliquerDonneesMonde(await response.json())}catch(error){console.warn('[Données du monde]',error.message)}}
