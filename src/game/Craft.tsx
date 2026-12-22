import type { Enemy } from "./orbit";

export default function Craft(props: { kind: Enemy["kind"] | "pilot" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" class={props.kind}>
      {props.kind === "pilot" && <>
        <path fill="#2070fb" d="M34 68h32l-16 32z"/>
        <path fill="#7bffff" d="M41 69h18l-9 24z"/>
        <path fill="#244191" d="M50 1 34 36 7 60 1 86l30-12 6 8h26l6-8 30 12-6-26-27-24z"/>
        <path fill="#62bfff" d="M38 35 6 63 4 78l31-15zm24 0 32 28 2 15-31-15z"/>
        <path fill="#e6fbff" d="M50 0 39 28 29 72 50 60 71 72 61 28zM13 44h5v22h-5zm69 0h5v22h-5z"/>
        <path fill="#487add" d="M50 0v60l21 12-10-44z"/>
        <path fill="#10275c" d="M50 17 40 44l10 9 10-9zM38 61h24l-2 12H40z"/>
        <path fill="#5dfaff" d="M50 22 44 41l6 5 6-5zM39 71h22v5H39zM10 64l14-8v5l-14 8zm80 0-14-8v5l14 8z"/>
      </>}
      {props.kind === "rock" && <>
        <path fill="#584667" d="M6 33 30 8l35-4 27 24 6 36-23 26-40 6L3 69z"/>
        <path fill="#cf9984" d="M6 33 30 8l35-4 17 22-5 37-31 17L3 69z"/>
        <path fill="#f9cb96" d="M6 33 30 8l35-4-18 21-27 8L3 69z"/>
        <path fill="#906477" d="m3 69 26-7 17 18 31-17 5-37 10 2-5 33-17 20-35 9zM24 39l12-9 16 6-2 15-17 6-10-7zM60 19l9-3 7 10-8 6-9-4z"/>
        <path fill="#64475b" d="m24 39 12-9 16 6-14 2-15 12zM57 57l11-8 6 9-10 5z"/>
      </>}
      {props.kind === "scout" && <>
        <path fill="#913350" d="M7 21 34 42 50 13l16 29 27-21-4 38-21 25-18-8-18 8L11 59z"/>
        <path fill="#ff6c73" d="M7 17 29 41 18 66 9 52zm86 0L71 41l11 25 9-14zM48 15 22 52l28 25 28-25z"/>
        <path fill="#ffb28b" d="M50 15 32 46l18-6 18 6zM7 17l22 24-9-2zm86 0L71 41l9-2z"/>
        <path fill="#381937" d="M27 48h46L50 69z"/>
        <path fill="#ffe393" d="M36 51h28l-14 9zM13 59l9 8-5 14zm74 0-9 8 5 14z"/>
      </>}
      {props.kind === "fighter" && <>
        <path fill="#542796" d="m1 68 12-36 24 4L50 9l13 27 24-4 12 36-27-10-22 34-22-34z"/>
        <path fill="#bc83ff" d="M18 24 2 68l22-21 20 14-9-29zm64 0 16 44-22-21-20 14 9-29z"/>
        <path fill="#f2beff" d="M50 14 33 49l17 35 17-35z"/>
        <path fill="#542796" d="M50 30 38 48l12 12 12-12z"/>
        <path fill="#fd62c0" d="M50 36 43 47l7 6 7-6zM23 43l7 6-7 29-6-26zm54 0-7 6 7 29 6-26z"/>
      </>}
    </svg>
  );
}
