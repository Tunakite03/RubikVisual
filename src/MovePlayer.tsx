import { useEffect, useRef, useState } from "react";
import {
  Focus,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Timer,
} from "lucide-react";
import { apply, inverse, names, faces } from "./cube";
import Model from "./Model";

const speeds = [0.5, 1, 1.5, 2];

export const colorNames: Record<string, string> = {
  U: "Trắng",
  R: "Đỏ",
  F: "Xanh lá",
  D: "Vàng",
  L: "Cam",
  B: "Xanh dương",
};
function center(state: string, face: string) {
  return colorNames[state[faces.indexOf(face) * 9 + 4]].toLowerCase();
}

export function CubePanel({
  state,
  move = null,
  duration = 0,
  onPaint,
}: {
  state: string;
  move?: string | null;
  duration?: number;
  onPaint?: (i: number) => void;
}) {
  const [camera, reset] = useState(0);
  return (
    <article className="card view guide-model">
      <div className="bar row">
        <h2>{onPaint ? "Tô màu trên khối" : "Mô hình 3D"}</h2>
        <button
          className="icon"
          title="Đặt lại góc nhìn"
          aria-label="Đặt lại góc nhìn"
          onClick={() => reset((c) => c + 1)}
        >
          <Focus />
        </button>
      </div>
      <div className="stage">
        <Model
          state={state}
          selected={null}
          move={move}
          duration={duration}
          onSelect={onPaint ?? (() => {})}
          resetKey={camera}
        />
      </div>
      <div className="foot">
        {onPaint
          ? "Kéo để xem các mặt · Nhấn vào ô để tô màu"
          : "Kéo để xem các mặt · Giữ nguyên theo cầm Rubik thật"}
      </div>
    </article>
  );
}

export default function MovePlayer({
  initial,
  moves,
  close,
}: {
  initial: string;
  moves: string[];
  close: () => void;
}) {
  const [cursor, seek] = useState(0);
  const [playing, play] = useState(false);
  const [delta, step] = useState(0);
  const [speed, setSpeed] = useState(1);
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 30
    : Math.round(340 / speed);
  const done = cursor === moves.length;
  const next = moves[cursor];
  const state = apply(initial, moves.slice(0, cursor).join(" "));
  const stripRef = useRef<HTMLDivElement>(null)
  const pct = moves.length ? Math.round((cursor / moves.length) * 100) : 100

  useEffect(() => {
    const activeEl = stripRef.current?.querySelector<HTMLElement>('[aria-current="step"]')
    activeEl?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [cursor]);

  useEffect(() => {
    if (!delta && (!playing || done)) return;
    const id = setTimeout(
      () => {
        if (delta) {
          seek(cursor + delta);
          if (cursor + delta === moves.length) play(false);
          step(0);
        } else step(1);
      },
      delta ? duration : Math.round(950 / speed),
    );
    return () => clearTimeout(id);
  }, [delta, playing, done, cursor, duration, moves.length, speed]);
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (
        delta ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        document.querySelector('[role="dialog"],dialog[open]')
      )
        return;
      if (
        event.code === "Space" &&
        !done &&
        !(event.target instanceof HTMLButtonElement)
      ) {
        event.preventDefault();
        play((p) => !p);
        return;
      }
      const back = event.key === "ArrowLeft";
      if (back ? cursor === 0 : event.key !== "ArrowRight" || done) return;
      event.preventDefault();
      play(false);
      step(back ? -1 : 1);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [cursor, done, delta]);
  function jump(index: number) {
    play(false);
    seek(index);
  }
  return (
    <div className="visuals move-player">
      <CubePanel
        state={state}
        duration={duration}
        move={
          delta === 1 ? next : delta === -1 ? inverse(moves[cursor - 1]) : null
        }
      />
      <section className="card guide-panel">
        <div className="row">
          <h2>
            Lời giải · {cursor}/{moves.length} bước
          </h2>
          <div className="actions">
            <label className="speed" title="Tốc độ phát">
              <Timer />
              <select
                aria-label="Tốc độ phát"
                value={speed}
                onChange={(e) => setSpeed(+e.target.value)}
              >
                {speeds.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
            <button onClick={close}>Sửa màu</button>
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: pct + "%" }} />
        </div>
        <p>
          Giữ tâm {center(initial, "U")} ở trên, {center(initial, "F")} phía
          trước và {center(initial, "R")} bên phải. Xác định chiều xoay khi nhìn
          thẳng vào mặt cần xoay.
        </p>
        <div className="instruction" aria-live="polite">
          {done ? (
            <strong>Đã giải xong Rubik!</strong>
          ) : (
            <>
              <b>{next}</b>
              <div>
                <strong>
                  Bước {cursor + 1} · Mặt {names[next[0]].toLowerCase()} (tâm{" "}
                  {center(initial, next[0])})
                </strong>
                <p>
                  {next.endsWith("2")
                    ? "Xoay 180° (nửa vòng)."
                    : next.endsWith("'")
                      ? "Xoay 90° ngược chiều kim đồng hồ."
                      : "Xoay 90° theo chiều kim đồng hồ."}
                </p>
              </div>
            </>
          )}
        </div>
        <div className="actions player-controls">
          <button
            title="Về đầu"
            aria-label="Về đầu"
            disabled={!!delta || !cursor}
            onClick={() => jump(0)}
          >
            <RotateCcw />
          </button>
          <button
            disabled={!!delta || !cursor}
            onClick={() => {
              play(false);
              step(-1);
            }}
          >
            <ChevronLeft />
            Lùi
          </button>
          <button disabled={done} onClick={() => play(!playing)}>
            {playing ? (
              <>
                <Pause />
                Dừng
              </>
            ) : (
              <>
                <Play />
                Phát
              </>
            )}
          </button>
          <button
            className="primary"
            disabled={!!delta || done}
            onClick={() => {
              play(false);
              step(1);
            }}
          >
            Tiếp
            <ChevronRight />
          </button>
        </div>
        <div className="move-strip" ref={stripRef}>
          {moves.map((m, i) => (
            <button
              key={i}
              aria-label={"Bước " + (i + 1) + " · " + m}
              disabled={!!delta}
              aria-current={cursor === i ? "step" : undefined}
              className={i < cursor ? "passed" : ""}
              onClick={() => jump(i)}
            >
              {m}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
