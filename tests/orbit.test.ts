import { describe, expect, test } from "bun:test";
import { dragLook } from "../src/orbit";

describe("dragLook", () => {
  test("defaults reproduce the original drag feel", () => {
    expect(dragLook(100, 50)).toEqual({ horizontal: 0.6, vertical: -0.2 });
  });
  test("sensitivity scales both axes", () => {
    const fast = dragLook(100, 50, 2);
    expect(fast.horizontal).toBeCloseTo(1.2);
    expect(fast.vertical).toBeCloseTo(-0.4);
  });
  test("invertY flips only pitch", () => {
    const inv = dragLook(100, 50, 1, true);
    expect(inv.horizontal).toBeCloseTo(0.6);
    expect(inv.vertical).toBeCloseTo(0.2);
  });
});
