import { useEffect, useRef, useState } from "react";
import {
  Box,
  Orbit,
  Info,
  Focus,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Timer,
} from "lucide-react";
import { apply, colorNames, faceColorName, inverse, names } from "./cube";
import { playbackConfig, type Face } from "./config";
import Model from "./Model";
import { Diagram, axes } from "./Diagrams";

const speeds = playbackConfig.speeds;

export { colorNames };
function center(state: string, face: Face) {
  return faceColorName(state, face);
}

export function CubePanel({
  state,
  move = null,
  duration = 0,
  onPaint,
  diagram: controlledDiagram,
  onDiagramChange,
  onOpenDiagramInfo,
}: {
  state: string;
  move?: string | null;
  duration?: number;
  onPaint?: (i: number) => void;
  diagram?: boolean;
  onDiagramChange?: (next: boolean) => void;
  onOpenDiagramInfo?: () => void;
}) {
  const [camera, reset] = useState(0);
  const [internalDiagram, setInternalDiagram] = useState(false);
  const diagram = controlledDiagram ?? internalDiagram;
  const setDiagram = onDiagramChange ?? setInternalDiagram;
  return (
    <article className="card view guide-model">
      <div className="bar row">
        <h2>
          {diagram ? <Orbit /> : <Box />}
          {diagram
            ? "Sơ đồ 9 vòng"
            : onPaint
              ? "Tô màu trên khối"
              : "Mô hình 3D"}
          {diagram && onOpenDiagramInfo && (
            <button
              className="icon"
              title="Cách đọc sơ đồ"
              aria-label="Cách đọc sơ đồ"
              onClick={onOpenDiagramInfo}
            >
              <Info />
            </button>
          )}
        </h2>
        <div className="actions">
          {!diagram && (
            <button
              className="icon"
              title="Đặt lại góc nhìn"
              aria-label="Đặt lại góc nhìn"
              onClick={() => reset((c) => c + 1)}
            >
              <Focus />
            </button>
          )}
          <div className="seg bar-seg" role="group" aria-label="Chế độ hiển thị">
            <button
              aria-pressed={!diagram}
              title="Xem mô hình 3D"
              onClick={() => setDiagram(false)}
            >
              <Box />
              3D
            </button>
            <button
              aria-pressed={diagram}
              title="Xem sơ đồ 9 vòng"
              onClick={() => setDiagram(true)}
            >
              <Orbit />
              Sơ đồ
            </button>
          </div>
        </div>
      </div>
      <div className="stage">
        {diagram ? (
          <Diagram
            state={state}
            selected={null}
            move={move}
            duration={duration}
            hover=""
            disabled
            onSelect={onPaint ?? (() => {})}
          />
        ) : (
          <Model
            state={state}
            selected={null}
            move={move}
            duration={duration}
            onSelect={onPaint ?? (() => {})}
            resetKey={camera}
          />
        )}
      </div>
      <div className={"foot" + (diagram && !onPaint ? " legend" : "")}>
        {diagram ? (
          onPaint ? (
            "Nhấn vào chấm màu trên sơ đồ để tô màu"
          ) : (
            [0, 1, 2].map((i) => (
              <span key={i}>
                <i style={{ background: axes[i] }} />
                Trục {"XYZ"[i]}
              </span>
            ))
          )
        ) : onPaint ? (
          "Kéo để xem các mặt · Nhấn vào ô để tô màu"
        ) : (
          "Kéo để xem các mặt · Giữ nguyên theo cầm Rubik thật"
        )}
      </div>
    </article>
  );
}

export default function MovePlayer({
  initial,
  moves,
  close,
  diagram,
  onDiagramChange,
  onOpenDiagramInfo,
}: {
  initial: string;
  moves: string[];
  close: () => void;
  diagram?: boolean;
  onDiagramChange?: (next: boolean) => void;
  onOpenDiagramInfo?: () => void;
}) {
  const [cursor, seek] = useState(0);
  const [playing, play] = useState(false);
  const [delta, step] = useState(0);
  const [speed, setSpeed] = useState<number>(playbackConfig.defaultSpeed);
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? playbackConfig.reducedMotionMs
    : Math.round(playbackConfig.playerTurnMs / speed);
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
      delta ? duration : Math.round(playbackConfig.playerStepDelayMs / speed),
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
        diagram={diagram}
        onDiagramChange={onDiagramChange}
        onOpenDiagramInfo={onOpenDiagramInfo}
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
                  {center(initial, next[0] as Face)})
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
