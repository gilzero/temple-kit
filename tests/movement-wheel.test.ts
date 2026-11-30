import { expect, test } from "bun:test";
import {
  bindMovementWheel,
  movementWheelAnchor,
  movementWheelGrip,
  movementWheelInput,
} from "../src/movement-wheel";
import { withGlobals } from "./browser-storage";

test("grip keeps thumb touches inside the cap", () => {
  expect(movementWheelGrip(5, -4, 18)).toEqual({ x: 5, y: -4 });
  expect(movementWheelGrip(30, 0, 18)).toEqual({ x: 0, y: 0 });
});

test("wheel floats to a nearby thumb while staying on screen", () => {
  const home = { left: 20, top: 680, width: 100, height: 100 };
  expect(movementWheelAnchor(130, 690, home, 390, 844)).toEqual({
    x: 60,
    y: -40,
  });
  expect(movementWheelAnchor(10, 830, home, 390, 844)).toEqual({
    x: -20,
    y: 64,
  });
  expect(movementWheelAnchor(280, 400, home, 390, 844)).toBeUndefined();
});

test("input respects the deadzone and scales to the rim", () => {
  expect(movementWheelInput(2, 0, 40)).toMatchObject({ right: 0, forward: 0 });
  const full = movementWheelInput(0, -60, 40);
  expect(full.forward).toBeCloseTo(1);
  expect(full.right).toBeCloseTo(0);
});

class FakeElement extends EventTarget {
  dataset: Record<string, string> = {};
  captured = new Set<number>();
  style = {
    translate: "",
    setProperty: () => undefined,
    removeProperty: () => undefined,
  };
  constructor(
    private readonly box = { left: 20, top: 680, width: 100, height: 100 },
  ) {
    super();
  }
  getBoundingClientRect() {
    return this.box;
  }
  toggleAttribute() {
    return true;
  }
  setPointerCapture(id: number) {
    this.captured.add(id);
  }
  hasPointerCapture(id: number) {
    return this.captured.has(id);
  }
  releasePointerCapture(id: number) {
    this.captured.delete(id);
  }
}

class FakePointerEvent extends Event {
  readonly pointerId: number;
  readonly pointerType: string;
  readonly button: number;
  readonly clientX: number;
  readonly clientY: number;
  constructor(
    type: string,
    init: {
      pointerId: number;
      pointerType: string;
      button?: number;
      clientX: number;
      clientY: number;
    },
  ) {
    super(type, { cancelable: true });
    this.pointerId = init.pointerId;
    this.pointerType = init.pointerType;
    this.button = init.button ?? 0;
    this.clientX = init.clientX;
    this.clientY = init.clientY;
  }
}

test("setSurround rebinds directly so replacement canvas events are cancelled in place", () => {
  const win = Object.assign(new EventTarget(), {
    innerWidth: 390,
    innerHeight: 844,
  });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const wheel = new FakeElement({
    left: 20,
    top: 680,
    width: 100,
    height: 100,
  });
  const thumb = new FakeElement({ left: 50, top: 710, width: 40, height: 40 });
  const firstCanvas = new FakeElement();
  const secondCanvas = new FakeElement();

  withGlobals({ window: win, document: doc }, () => {
    const bound = bindMovementWheel(
      wheel as unknown as HTMLElement,
      thumb as unknown as HTMLElement,
      () => undefined,
      firstCanvas as unknown as HTMLElement,
    );
    bound.setEnabled(true);
    bound.setSurround(secondCanvas as unknown as HTMLElement);

    // An orbit listener attached after setSurround on secondCanvas must see defaultPrevented === true.
    let orbitClaimed = false;
    secondCanvas.addEventListener("pointerdown", (e) => {
      if (!e.defaultPrevented) orbitClaimed = true;
    });

    const oldTouch = new FakePointerEvent("pointerdown", {
      pointerId: 1,
      pointerType: "touch",
      clientX: 130,
      clientY: 690,
    });
    firstCanvas.dispatchEvent(oldTouch);
    expect(oldTouch.defaultPrevented).toBe(false);
    expect(wheel.captured.size).toBe(0);

    const newTouch = new FakePointerEvent("pointerdown", {
      pointerId: 2,
      pointerType: "touch",
      clientX: 130,
      clientY: 690,
    });
    secondCanvas.dispatchEvent(newTouch);
    expect(newTouch.defaultPrevented).toBe(true);
    expect(orbitClaimed).toBe(false);
    expect(wheel.captured.has(2)).toBe(true);

    bound.unbind();
    expect(wheel.captured.size).toBe(0);
  });
});
