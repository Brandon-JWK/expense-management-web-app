// Small, local line icons. Text labels carry the meaning.
window.icon = function icon(key, size = 20) {
  const paths = {
    overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    transactions:'M3 7h17l-4-4M21 17H4l4 4',
    budgets:'M21 12a9 9 0 1 1-9-9v9zM16 2v6h6q-1-5-6-6z',
    categories:'M3 3h9l9 9-9 9-9-9zM8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
    insights:'M3 3v18h18M8 16v-5M13 16V6M18 16v-8',
    trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',
    wallet:'M20 8V6H5q-2 0-2 2v10q0 2 2 2h15V8zM3 9V6q0-1.5 2-2l12-2v4M21 11h-6a2 2 0 0 0 0 4h6z',
    receipt:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 9h6M9 14h4',
    calendar:'M4 5h16a1 1 0 0 1 1 1v14H3V6q0-1 1-1M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M19 5 5 19',
    left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',arrow:'M4 12h16m-6-6 6 6-6 6',
    drop:'M6 6l12 12m0-10v10H8',rise:'M6 18 18 6M8 6h10v10',
    menu:'M3 6h18M3 12h18M3 18h18',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
    restore:'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
    food:'M4 3v5q0 3 3 3t3-3V3M7 3v18m11 0V3q-5 3-4 11h4',
    train:'M5 5q0-2 3-2h8q3 0 3 2v10q0 2-3 2H8q-3 0-3-2zM5 10h14m-7-7v7M8 14h1m6 0h1M9 17l-3 4m9-4 3 4',
    bag:'M5 8h14l2 13H3zM9 10V6a3 3 0 0 1 6 0v4',
    home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9',
    film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10',
    heart:'M12 21 4 13C-2 5 7 0 12 7 17 0 26 5 20 13z',
    cart:'M2 4h3l3 12h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M19 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
    coffee:'M4 9h13v6a5 5 0 0 1-5 5H9q-5 0-5-5zM17 10q8 0 0 6M7 3v2m4-2v2m4-2v2',
    book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    bolt:'M14 2 4 14h7l-1 8 10-12h-7z',plane:'M10 10V4q2-5 4 0v6l7 5v2l-7-2v4l2 2H8l2-2v-4l-7 2v-2z',
    tag:'M3 3h9l9 9-9 9-9-9zM8 8h.1',
    user:'M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21v-2q0-5 8-5t8 5v2',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.1',
    check:'m5 12 4 4L19 6',layers:'m3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4'
  };
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
};
