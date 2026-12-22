const paths = {
  rocket: "M8 13Q11 3 22 2q-1 11-11 14zM9 10H5l-3 4 6-1m6 2v4l-4 3 1-6M6 16l-3 5 5-3M16 7a1 1 0 1 0 1 1z",
  chart: "M3 3v18h18M7 15l4-5 4 3 6-8",
  time: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  repeat: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  play: "M9 7v10l8-5z M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  lock: "M6 10h12v11H6z M8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
  down: "m6 9 6 6 6-6",
  check: "m4 12 5 5L20 6",
  keyboard: "M2 5h20v14H2z M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8",
  layers: "m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  target: "M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5m0 5 9-9m-4 4V3l3-2v3h3l-2 3z",
  speed: "M3 19a10 10 0 1 1 18 0H3zm9-4 5-6M5 13h1m12 0h1M8 8l1 1m3-3v1",
};
export default function Icon(props: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={props.size ?? 20} height={props.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path d={paths[props.name]} />
  </svg>;
}
