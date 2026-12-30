const paths={
 swords:'M1 1h4v1h1v1h1v1h1v1h1V4h1V3h1V2h1V1h4v4h-1v1h-1v1h-1v1h-1v1h1v1h2v2h-2v1h1v1h2v2h-3v-1h-1v-2h-1v2H8v-2h1v-2H7v2h1v2H6v-2H5v2H4v1H1v-2h2v-1h1v-1H2v-2h2V9h1V8H4V7H3V6H2V5H1zM3 3v1h1v1h1v1h1v1h1V6H6V5H5V4H4V3zM14 3h-1v1h-1v1h-1v1h-1v1h1V6h1V5h1V4h1z',
 quill:'M10 1h6v5h-1v1h-1v1h-3v1h1v1h-2v1H9v1H5v1H4v1H3v1H2v1H0v-2h1v-1h1v-1h1V9h1V7h1V6h1V5h1V4h1V3h2zM5 11h1v-1h1V9h1V8h1V7h1V6h1V5h1V4h-1v1h-1v1H9v1H8v1H7v1H6v1H5z',
 book:'M0 3h2V2h4v1h4V2h4v1h2v11h-6v1H6v-1H0zM2 4v8h4v1h1V5H6V4zM14 4h-4v1H9v8h1v-1h4z',
 volume:'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zM10 5h1v1h1v4h-1v1h-1zM12 2h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1z',
 mute:'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
 help:'M4 0h8v1h2v1h1v2h1v8h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2zM4 2v1H3v1H2v8h1v1h1v1h8v-1h1v-1h1V4h-1V3h-1V2zM6 4h4v1h1v3H9v2H7V7h2V6H7v1H5V5h1zM7 11h2v2H7z',
 x:'M2 2h2v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h2v2h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H2v-2h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2z',
 swap:'M10 1h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-2V7h1V6H2V4h9V3h-1zM4 7h2v2H5v1h9v2H5v1h1v2H4v-1H3v-1H2v-1H1v-2h1V9h1V8h1z',
 bulb:'M5 0h6v1h2v2h1v5h-1v1h-1v1h-1v2H5v-2H4V9H3V8H2V3h1V1h2zM5 2v1H4v4h1v1h1v2h1V6h2v4h1V8h1V7h1V3h-1V2zM5 13h6v2h-1v1H6v-1H5z',
 skip:'M1 3h2v1h2v1h2v1h2v1h2v2H9v1H7v1H5v1H3v1H1zM12 3h2v10h-2z',
 search:'M3 1h6v1h2v2h1v5h-1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1H9v1H4v-1H2V9H1V4h1V2h1zM4 3v1H3v5h1v1h5V9h1V4H9V3z',
 grid:'M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z',
 list:'M1 2h3v3H1zM6 2h9v3H6zM1 7h3v3H1zM6 7h9v3H6zM1 12h3v3H1zM6 12h9v3H6z',
 trophy:'M3 1h10v1h3v6h-2v1h-2v1h-2v1H9v2h3v2H4v-2h3v-2H6v-1H4V9H2V8H0V2h3zM2 4v2h1V4zM14 4h-1v2h1zM5 3v3h1V3z',
 check:'M1 8h2v1h1v1h1v1h1v-1h1V9h1V8h1V7h1V6h1V5h1V4h1V3h2v3h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H5v-1H4v-1H3v-1H2v-1H1z',
 play:'M3 2h2v1h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1H9v1H7v1H5v1H3z',
 wave:'M0 7h2v2H0zM3 4h2v8H3zM6 1h2v14H6zM9 5h2v6H9zM12 3h2v10h-2zM15 7h1v2h-1z'
};
const attrs=[
['Сила','#f76459','M1 6h2V3h3V2h3V1h3v2h2v3h1v5h-2v3h-1v1H6v-1H4v-2H2v-2H1Z','M3 6h1V4h1v3H3zM6 3h1v3H6zM9 2h1v4H9zM12 4h1v2h-1zM6 7h7v1H8v2H6z'],
['Ловкость','#7dce68','M0 2h6v1h3v1h3v1h2v2h1v7h-2v-2h-2v1H8v-2H5V9h3V8H4V7H2V5H1Z','M2 3h4v1h3v1h2v1h1v1H9V6H7V5H4V4H2zM6 9h4v1H6z'],
['Интеллект','#63b6ff','M7 0h2v2h2v2h2v2h1v2h1v4h-2v2h-2v1H5v-1H3v-2H1V8h1V6h2V4h2V2h1z','M8 2h1v3h1v2h1v2H9v2H7V8H6V6h1V4h1zM3 8h1v3h2v2H4v-1H3z'],
['Универсалы','#ba8aff','M6 1h4v2h1v3H9v1H7V6H5V3h1zM2 8h3v1h1v1h1v3H6v1H2v-1H1V9h1zM11 8h3v1h1v4h-1v1h-4v-1H9v-3h1V9h1z','M7 2h2v2H7zM2 10h2v2H2zM11 10h2v2h-2z']
];
function icon(key){
 const svg='<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges" fill="currentColor">';
 if(typeof key==='number')return svg+'<path d="'+attrs[key][2]+'"/><path fill="#fff" opacity=".52" d="'+attrs[key][3]+'"/></svg>';
 return svg+'<path fill-rule="evenodd" d="'+paths[key]+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
