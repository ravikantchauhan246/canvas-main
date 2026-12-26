import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { bankSize, type Skill } from "@/lib/portfolio";
import { dialIndex, rotaryDrag, stepsTo } from "@/lib/rotary";

export function SkillDial({
  skills,
  position,
  turn,
}: {
  skills: Skill[];
  position: number;
  turn: (steps: number) => void;
}) {
  const count = skills.length;
  const index = dialIndex(position, count);
  const drag = useRef<{
    id: number;
    move: ReturnType<typeof rotaryDrag>;
  } | null>(null);
  const [offset, setOffset] = useState<number | null>(null);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (drag.current || event.button !== 0 || !event.isPrimary) return;
    const knob = event.currentTarget;
    knob.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      move: rotaryDrag(
        bankSize,
        knob.getBoundingClientRect(),
        event.clientX,
        event.clientY,
      ),
    };
    setOffset(0);
  }

  function rotate(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    const { steps, offset } = drag.current.move(event.clientX, event.clientY);
    if (steps) turn(steps);
    setOffset(offset);
  }

  function reset() {
    drag.current = null;
    setOffset(null);
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) reset();
  }

  useEffect(() => {
    window.addEventListener("blur", reset);
    return () => window.removeEventListener("blur", reset);
  }, []);

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case "ArrowUp":
      case "ArrowRight":
        turn(1);
        break;
      case "ArrowDown":
      case "ArrowLeft":
        turn(-1);
        break;
      case "Home":
        turn(stepsTo(position, 0, count));
        break;
      case "End":
        turn(stepsTo(position, count - 1, count));
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div
      className="dial"
      role="slider"
      tabIndex={0}
      aria-label="Skill dial"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={`${skills[index].name}, ${index + 1} of ${count}`}
      title="Turn clockwise for the next skill or counterclockwise for the previous one"
      data-turning={offset !== null ? "" : undefined}
      onPointerDown={start}
      onPointerMove={rotate}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={keyDown}
    >
      <i
        style={{
          transform: `rotate(${((position + (offset ?? 0)) * 360) / bankSize}deg)`,
        }}
      />
    </div>
  );
}
