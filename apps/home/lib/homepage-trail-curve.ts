export type TrailCurveShape = "hero" | "curve" | "about"
export type TrailCurveControls = readonly [number, number, number, number]

export function trailCurveControls(
  shape: TrailCurveShape,
  width = 6,
  height = 1
): TrailCurveControls {
  if (shape === "hero") return [1, 0, 1, 0.12]
  if (shape === "about") return [0, 0.88, 0, 1]

  // Scale the bend to the available height, keeping the midpoint tangent continuous.
  const bend = Math.min(0.8, Math.max(0.1, (1.3 * height) / width))
  const rise = 0.95
  return [0, rise, bend, rise + bend * (1 - rise)]
}

export function trailCurvePath(
  shape: TrailCurveShape,
  controls = trailCurveControls(shape)
) {
  if (shape === "curve") {
    const [, y1, x2, y2] = controls
    return `M 0 0 C 0 ${y1 / 2} ${x2 / 2} ${y2 / 2} 0.5 0.5 S 1 ${1 - y1 / 2} 1 1`
  }

  return `M 0 0 C ${controls.join(" ")} 1 1`
}

function interpolate(t: number, first: number, second: number) {
  return 3 * (1 - t) ** 2 * t * first + 3 * (1 - t) * t ** 2 * second + t ** 3
}

function solveCubicX(controls: TrailCurveControls, progress: number) {
  const [x1, y1, x2, y2] = controls
  let lower = 0
  let upper = 1

  for (let iteration = 0; iteration < 18; iteration++) {
    const t = (lower + upper) / 2
    if (interpolate(t, y1, y2) < progress) lower = t
    else upper = t
  }

  return interpolate((lower + upper) / 2, x1, x2)
}

// Follow the same cubic as the rendered path at the current vertical progress.
export function trailCurveX(
  shape: TrailCurveShape,
  progress: number,
  controls: TrailCurveControls
) {
  if (shape !== "curve") return solveCubicX(controls, progress)

  if (progress <= 0.5) {
    return solveCubicX(controls, progress * 2) / 2
  }
  return 1 - solveCubicX(controls, (1 - progress) * 2) / 2
}
