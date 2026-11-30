// @file: lotus-blossom.ts
// @desc: shape lotus petals and stamens
import * as T from "three";

const ivory = new T.Color("#ffeadc"),
  blush = new T.Color("#ce6e83");
const pollen = new T.Color("#f3c457"),
  filament = new T.Color("#e9bd78");
const olive = new T.Color("#999350"),
  gold = new T.Color("#daa849"),
  tipGold = new T.Color("#efcc68");
const heart = new T.Color("#f1cb88");
const foldReach = 0.32;

export type LotusVertex = (
  x: number,
  y: number,
  z: number,
  color: T.Color,
  u?: number,
  v?: number,
) => number;

export function lotusBlossom(
  vertex: LotusVertex,
  indices: number[],
  fold: number[],
  heading: number,
  size: number,
  detailed: boolean,
) {
  const age = 0.5 + 0.5 * Math.sin(3 * heading);
  const tint = new T.Color();
  const sides = detailed ? [-1, -0.52, 0, 0.52, 1] : [-1, 0, 1];
  const rows = detailed ? [0.15, 0.36, 0.58, 0.78, 0.92] : [0.29, 0.69];
  function setFold(index: number, radial: number, rise: number, angle: number) {
    fold[index * 3] = Math.round((255 * size * radial) / foldReach);
    fold[index * 3 + 1] = Math.round((255 * size * rise) / foldReach);
    fold[index * 3 + 2] = Math.round((255 * angle) / (Math.PI / 2));
  }
  for (let layer = 0; layer < (detailed ? 2 : 1); layer++) {
    const petals = layer ? 7 : detailed ? 9 : 7;
    for (let i = 0; i < petals; i++) {
      const seed = i * 2.4 + layer * 3.1 + heading;
      const a =
        (2 * Math.PI * (i + layer * 0.49)) / petals + 0.055 * Math.sin(seed);
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const axisX = Math.cos(a + heading),
        axisZ = Math.sin(a + heading);
      const spread =
        (0.08 + 0.135 * age - 0.03 * layer) * (1 + 0.09 * Math.sin(seed));
      const height =
        0.171 - 0.065 * age + 0.02 * layer + 0.012 * Math.cos(seed);
      const hinge = 0.016 - 0.006 * layer;
      // Older blooms keep a wider aperture after dusk.
      const angle = Math.max(
        0,
        Math.atan2(spread, height) -
          (0.017 + 0.23 * age ** 3 + 0.045 * Math.sin(seed) ** 2),
      );
      function point(t: number, side: number) {
        const belly = Math.sin(Math.PI * t);
        const width =
          (0.049 + 0.026 * age - 0.011 * layer) * Math.max(0, belly) ** 0.72;
        const radial = spread * t + belly * (0.052 - 0.012 * side * side);
        const rise =
          height * t ** 1.2 +
          belly *
            (0.019 * side * side + 0.013 * side * Math.sin(seed + 1.1 * t));
        const across = side * width + 0.011 * t * t * Math.sin(seed);
        tint
          .copy(ivory)
          .lerp(
            blush,
            0.05 +
              0.07 * layer +
              0.62 * t ** 2.7 +
              0.12 * side * side +
              0.08 * belly * (0.5 + 0.5 * Math.sin(seed)) +
              0.07 * belly * (1 - Math.abs(side)),
          );
        const p = vertex(
          dx * (radial + hinge) - dz * across,
          0.054 + rise,
          dz * (radial + hinge) + dx * across,
          tint,
          axisX,
          axisZ,
        );
        setFold(p, radial, rise, angle);
        return p;
      }
      const base = point(0, 0);
      let previous = base;
      for (const t of rows) {
        const row = point(t, sides[0]!);
        for (let col = 1; col < sides.length; col++) {
          const p = point(t, sides[col]!);
          if (previous === base) indices.push(base, p, p - 1);
          else
            indices.push(
              previous + col - 1,
              previous + col,
              p - 1,
              p - 1,
              previous + col,
              p,
            );
        }
        previous = row;
      }
      const tip = point(1, 0);
      for (let col = 1; col < sides.length; col++)
        indices.push(previous + col - 1, previous + col, tip);
    }
  }

  const segments = detailed ? 14 : 8;
  const base = vertex(0, 0.048, 0, olive);
  const center = vertex(0, 0.126, 0, tipGold);
  for (let i = 0; i < segments; i++) {
    const a = (2 * Math.PI * i) / segments,
      c = Math.cos(a),
      s = Math.sin(a);
    const lower = vertex(0.012 * c, 0.059, 0.012 * s, heart);
    const rim = vertex(0.044 * c, 0.122, 0.044 * s, gold);
    // Separate the flat seed face from the sloping sides.
    const face = vertex(0.044 * c, 0.122, 0.044 * s, tipGold);
    const next = i === segments - 1 ? center + 1 : lower + 3;
    indices.push(
      base,
      lower,
      next,
      lower,
      rim,
      next,
      next,
      rim,
      next + 1,
      center,
      next + 2,
      face,
    );
  }
  if (!detailed) return;
  for (let i = 0; i < 44; i++) {
    const a = (2 * Math.PI * i) / 44,
      c = Math.cos(a),
      s = Math.sin(a);
    const variation = 0.5 + 0.5 * Math.sin(2.39 * i + heading);
    const radius = 0.052 + 0.012 * variation;
    const height = 0.119 + 0.01 * Math.cos(i * 2.12 + heading);
    const axisX = Math.cos(a + heading),
      axisZ = Math.sin(a + heading);
    function stamen(r: number, y: number, side: number, color: T.Color) {
      const p = vertex(
        r * c - side * s,
        y,
        r * s + side * c,
        color,
        axisX,
        axisZ,
      );
      setFold(p, r - 0.016, y - 0.061, 0.54);
      return p;
    }
    const root = stamen(0.016, 0.061, 0, heart);
    stamen(radius - 0.004, height - 0.011, -0.0025, filament);
    stamen(radius, height, 0.0037, pollen);
    stamen(radius, height, -0.0037, pollen);
    stamen(radius + 0.003, height + 0.007, 0, tipGold);
    indices.push(
      root,
      root + 1,
      root + 2,
      root + 2,
      root + 1,
      root + 3,
      root + 2,
      root + 3,
      root + 4,
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.03 * Math.sqrt(i / 9),
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    const y = 0.127 - (0.004 * r) / 0.044;
    const p = vertex(x - 0.003, y, z - 0.002, olive);
    vertex(x + 0.003, y, z - 0.002, olive);
    vertex(x, y + 0.001, z + 0.003, gold);
    indices.push(p, p + 2, p + 1);
  }
}

export function foldLotusPetals(
  material: T.MeshStandardMaterial,
  dusk: { value: number },
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lotusDusk = dusk;
    shader.vertexShader =
      "attribute vec3 petalFold; uniform float lotusDusk;\n" +
      shader.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
      vec2 petalOffset = vec2(0.);
      if (petalFold.z > 0. && lotusDusk > 0.) {
        float angle = petalFold.z * 1.5707963 * lotusDusk;
        float s = sin(angle), d = cos(angle) - 1.;
        vec2 radialHeight = petalFold.xy * ${foldReach.toFixed(2)};
        petalOffset = d * radialHeight + s * vec2(-radialHeight.y,radialHeight.x);
        float radialNormal = dot(objectNormal.xz,uv);
        objectNormal.xz += uv * (d * radialNormal - s * objectNormal.y);
        objectNormal.y += s * radialNormal + d * objectNormal.y;
      }`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
      transformed.xz += uv * petalOffset.x;
      transformed.y += petalOffset.y;`,
        );
  };
}
