'use strict';
// Pictogrammes au trait, sur une grille de 24.
const icon=path=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const ICONS=Object.fromEntries(Object.entries({
 talk:'M3 4h18v13H10l-5 4v-4H3zM8 10.5h.01M12 10.5h.01M16 10.5h.01',
 hand:'M7 13V6a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-6a1.6 1.6 0 0 1 2.4-2L7 15z',
 door:'M6 21V3h12v18M3 21h18M14 12h.01',
 group:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2zM16 3.3a4 4 0 0 1 0 7.4M18 14.2a5 5 0 0 1 4 4.8v2h-3',
 box:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4',
 journal:'M5 3h15v18H5a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 5 3M8 3v18M11.5 8H17M11.5 12H15',
 gear:'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4M10 2.5h4l.6 2.7 1.9 1.1 2.6-.8 2 3.4-2 1.9v2.4l2 1.9-2 3.4-2.6-.8-1.9 1.1-.6 2.7h-4l-.6-2.7-1.9-1.1-2.6.8-2-3.4 2-1.9v-2.4l-2-1.9 2-3.4 2.6.8 1.9-1.1z',
 close:'M5 5l14 14M19 5L5 19',next:'M9 5l7 7-7 7',back:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',plus:'M12 5v14M5 12h14',check:'M5 12.5l4.5 4.5L19 7',diamond:'M12 4l8 8-8 8-8-8z',
 heart:'M12 20.5L3.5 12A5 5 0 0 1 12 6a5 5 0 0 1 8.5 6z',sword:'M21 3l-1 6-10 9-4-4 9-10zM5 12.5l6.5 6.5M7.5 16.5L3 21',
 shield:'M12 2.5L4 5.5V11q0 7 8 10.5 8-3.5 8-10.5V5.5z',target:'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14M12 2v6M12 16v6M2 12h6M16 12h6',
 dodge:'M3 20q1-9 15-10M14 5l6 5-6 5M12 19h8',initiative:'M4 5l7 7-7 7M12 5l7 7-7 7',
 cross:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',shirt:'M8 3L2 7l2.5 4.5L7 10v11h10V10l2.5 1.5L22 7l-6-4a4 4 0 0 1-8 0z',flag:'M5 22V3h15l-4 5 4 5H5',
 pin:'M12 22S4.5 14.5 4.5 9.5a7.5 7.5 0 0 1 15 0C19.5 14.5 12 22 12 22M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
 save:'M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-7h10v7',history:'M3.5 12a8.5 8.5 0 1 0 2.5-6L3 9M3 3v6h6M12 7v5.5l4 2',
 sound:'M3 9v6h4l5 4.5v-15L7 9zM16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',text:'M4 7V4h16v3M12 4v16M8.5 20h7',
 screen:'M2 4h20v13H2zM8 21h8M12 17v4M6 8h3M6 12h6',
 pad:'M7 6h10a4 4 0 0 1 4 3l1 7a2.5 2.5 0 0 1-4.5 2L15 15H9l-2.5 3A2.5 2.5 0 0 1 2 16l1-7a4 4 0 0 1 4-3M8 8.5v4M6 10.5h4M15.5 11.5h.01M18 9.5h.01',
 leave:'M10 3H3v18h7M8 12h13M16 7l5 5-5 5',
 lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2.5',trophy:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v1a4 4 0 0 0 4 4M17 5h4v1a4 4 0 0 1-4 4M12 14v4M8 21h8M9 21q0-3 3-3t3 3',
 broken:'M11 3L4 5.5V11q0 6.5 6 9.700l2-5-3-3 3-4zM14 3.300l6 2.200V11q0 6.5-7 10l2-6-3-3 3-3z',
 tool:'M21.5 6.5a5.5 5.5 0 0 1-7.5 6.5L7 20a2 2 0 0 1-3-3l7-7a5.5 5.5 0 0 1 6.5-7.5L14 6l4 4z'
}).map(([name,path])=>[name,icon(path)]));
// Symbole du crédit républicain, plein.
ICONS.credits='<svg class="icon credit-sign" viewBox="100 90 824 844" aria-hidden="true"><path d="M120 207H903V325L835 410 388 922H263V879L762 315H120zM214 102h84v312h-84zM360 102h87v312h-87z"/></svg>';
const symbol=(name,cls='symbol')=>{const el=node('span',cls);el.innerHTML=ICONS[name];return el};
