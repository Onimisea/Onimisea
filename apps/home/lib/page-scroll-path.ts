export type ScrollObstacle = {
  top: number
  bottom: number
  left: number
  right: number
  sidebar?: boolean
  gutter?: Gutter
}

type Gutter = "left" | "right"
type Point = { x: number; y: number; fixed?: boolean }
type Span = { top: number; bottom: number }
type GuideRow = Span & { x: number; y: number }
type TrailSegment = {
  offset: number
  start: Point
  end: Point
  bend?: ReturnType<typeof bendGeometry>
  arcLength: number
  straightLength: number
  length: number
}
type ScrollGuide = Span & {
  element: Element
  points: Point[]
  hasStops: boolean
}
type Band = Span & { obstacles: ScrollObstacle[]; guide?: ScrollGuide }
type Lane = Band & { gutter?: Gutter; x: number | undefined }

const edge = 5
const clearance = 9
const verticalClearance = 5

function bendRoom(distance: number) {
  return Math.min(120, Math.max(28, distance / 2))
}

function nearestOpenLane(
  obstacles: ScrollObstacle[],
  width: number,
  gutter?: Gutter,
  previousX?: number
) {
  const center = width / 2
  const rightEdge = width - edge
  if (gutter) {
    const inset = Math.max(edge, width * 0.02)
    const x = gutter === "left" ? inset : width - inset
    if (
      obstacles.every(
        ({ left, right }) => x <= left - clearance || x >= right + clearance
      )
    )
      return x
  }
  const innerLane = width * 0.15
  const gutterBias = width * 0.2
  let start = edge
  let closest: number | undefined
  let bestScore = Infinity

  function considerGap(end: number) {
    if (start > end) return
    const nearestCenter = Math.min(end, Math.max(start, center))
    const candidate =
      previousX !== undefined &&
      Math.abs(previousX - nearestCenter) < 40 &&
      nearestCenter !== center
        ? Math.min(end, Math.max(start, previousX))
        : nearestCenter
    const distance = Math.abs(candidate - center)
    const side = candidate < center ? "left" : "right"
    const transitionCost =
      distance && previousX !== undefined
        ? Math.abs(candidate - previousX) * 0.28
        : 0
    const score =
      distance +
      transitionCost +
      (gutter && distance > innerLane && side !== gutter ? gutterBias : 0)
    if (score < bestScore) {
      closest = candidate
      bestScore = score
    }
  }

  for (const obstacle of [...obstacles].sort((a, b) => a.left - b.left)) {
    considerGap(Math.min(rightEdge, obstacle.left - clearance))
    start = Math.max(start, obstacle.right + clearance)
  }
  considerGap(rightEdge)
  return closest
}

export function pageScrollPath(
  width: number,
  height: number,
  obstacles: ScrollObstacle[],
  guides: ScrollGuide[] = []
) {
  const sidebars = obstacles.filter((obstacle) => obstacle.sidebar)
  const bands: Band[] = []
  // Keep the gaps between headings, columns, and follow-up copy available for turns.
  for (const obstacle of obstacles
    .filter(
      (obstacle) =>
        !obstacle.sidebar &&
        guides.every(
          ({ top, bottom }) => obstacle.bottom <= top || obstacle.top >= bottom
        )
    )
    .sort((a, b) => a.top - b.top)) {
    const top = Math.max(edge, obstacle.top - verticalClearance)
    const bottom = Math.min(height - edge, obstacle.bottom + verticalClearance)
    if (bottom <= top) continue
    const previous = bands.at(-1)
    if (previous && top <= previous.bottom) {
      previous.bottom = Math.max(previous.bottom, bottom)
      previous.obstacles.push(obstacle)
    } else {
      bands.push({ top, bottom, obstacles: [obstacle] })
    }
  }
  bands.push(
    ...guides.map((guide) => ({
      top: guide.top,
      bottom: guide.bottom,
      guide,
      obstacles: [],
    }))
  )
  bands.sort((a, b) => a.top - b.top)

  const center = width / 2

  function laneFor(band: Band, previous?: Lane): Lane {
    const { top, bottom, obstacles } = band
    if (band.guide) return { ...band, x: band.guide.points[0]?.x }
    const gutter = obstacles[0]?.gutter
    const x = nearestOpenLane(
      [
        ...obstacles,
        ...sidebars.filter(
          (sidebar) => sidebar.top < bottom && sidebar.bottom > top
        ),
      ],
      width,
      gutter,
      previous?.gutter === gutter
        ? (previous?.guide?.points.at(-1)?.x ?? previous?.x)
        : undefined
    )
    return { top, bottom, obstacles, gutter, x }
  }

  const lanes: Lane[] = []
  function hasCenterLane(lane: Lane) {
    return (
      lane.x !== undefined &&
      Math.abs(lane.x - center) <= width * 0.18 &&
      lane.bottom - lane.top >= 80
    )
  }
  for (const band of bands) {
    const previous = lanes.at(-1)
    const lane = laneFor(band, previous)
    if (
      previous?.x !== undefined &&
      lane.x !== undefined &&
      !previous.guide &&
      !lane.guide &&
      previous.gutter === lane.gutter &&
      previous.x !== lane.x &&
      lane.top - previous.bottom < bendRoom(Math.abs(lane.x - previous.x))
    ) {
      const combined = laneFor(
        {
          top: previous.top,
          bottom: lane.bottom,
          obstacles: [...previous.obstacles, ...lane.obstacles],
        },
        lanes.at(-2)
      )
      // Use a common lane when the gap is too short for a comfortable turn.
      if (
        combined.x !== undefined &&
        (hasCenterLane(combined) ||
          (!hasCenterLane(previous) && !hasCenterLane(lane)))
      ) {
        lanes[lanes.length - 1] = combined
        continue
      }
    }
    lanes.push(lane)
  }

  const paths: Point[][] = []
  let path: Point[] = [{ x: lanes[0]?.x ?? center, y: edge }]
  for (const { top, bottom, x, guide } of lanes) {
    if (guide) {
      path.push(...guide.points)
      continue
    }
    const previous = path.at(-1)
    if (x === undefined) {
      if (previous && top > previous.y) path.push({ x: previous.x, y: top })
      if (path.length > 1) paths.push(path)
      path = []
      continue
    }
    if (previous?.y === top) previous.x = x
    else path.push({ x, y: top })
    path.push({ x, y: bottom })
  }
  if (path.length) {
    const last = path.at(-1)!
    const end = height - edge
    if (last.y < end) {
      const crossesCenter = [...paths, path].some(
        (points) =>
          points.some(({ x }) => x <= center) &&
          points.some(({ x }) => x >= center)
      )
      const x =
        !crossesCenter &&
        !lanes.at(-1)?.gutter &&
        end - last.y >= 48 &&
        clearsContent(last, { x: center, y: end }, obstacles)
          ? center
          : last.x
      path.push({ x, y: end })
    }
    if (path.length > 1) paths.push(path)
  }

  return paths.map((points) => {
    const turns = points.filter(
      ({ x }, index) => points[index - 1]?.x !== x || points[index + 1]?.x !== x
    )
    return smoothBends(turns, obstacles)
  })
}

function bendGeometry(start: Point, end: Point) {
  const width = Math.abs(end.x - start.x)
  const height = end.y - start.y
  const direction = Math.sign(end.x - start.x)
  const radius = Math.min(width / 2, height * 0.45, 48)

  // The straight middle is tangent to both circles and both ends meet the vertical rails.
  const innerWidth = width - 2 * radius
  const angle =
    Math.atan2(innerWidth, height) +
    Math.asin((2 * radius) / Math.hypot(innerWidth, height))
  const offsetX = radius * (1 - Math.cos(angle))
  const offsetY = radius * Math.sin(angle)
  const entry = { x: start.x + direction * offsetX, y: start.y + offsetY }
  const exit = { x: end.x - direction * offsetX, y: end.y - offsetY }
  return { radius, angle, direction, entry, exit }
}

function bendX(
  start: Point,
  end: Point,
  y: number,
  { radius, direction, entry, exit } = bendGeometry(start, end)
) {
  if (start.x === end.x) return start.x
  if (y < entry.y) {
    const height = y - start.y
    return (
      start.x +
      direction * (radius - Math.sqrt(Math.max(0, radius ** 2 - height ** 2)))
    )
  }
  if (y > exit.y) {
    const height = end.y - y
    return (
      end.x -
      direction * (radius - Math.sqrt(Math.max(0, radius ** 2 - height ** 2)))
    )
  }
  const progress = (y - entry.y) / (exit.y - entry.y)
  return entry.x + (exit.x - entry.x) * progress
}

function clearsContent(start: Point, end: Point, obstacles: ScrollObstacle[]) {
  const bend = bendGeometry(start, end)
  return obstacles.every(({ top, bottom, left, right }) => {
    const firstY = Math.max(start.y, top - verticalClearance)
    const lastY = Math.min(end.y, bottom + verticalClearance)
    if (firstY > lastY) return true
    const firstX = bendX(start, end, firstY, bend)
    const lastX = bendX(start, end, lastY, bend)
    return (
      Math.max(firstX, lastX) <= left - clearance ||
      Math.min(firstX, lastX) >= right + clearance
    )
  })
}

function smoothBends(points: Point[], obstacles: ScrollObstacle[]) {
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1]!
    const end = points[index]!
    const before = points[index - 2]
    const after = points[index + 1]
    const targetHeight = Math.min(210, Math.abs(end.x - start.x) * 0.72)

    // Start or finish the bend inside the neighboring gutter when it clears the content.
    for (const step of [64, 32, 16, 8, 4]) {
      if (end.y - start.y >= targetHeight) break
      if (
        !start.fixed &&
        before?.x === start.x &&
        before.y + 1 <= start.y - step
      ) {
        const earlier = { x: start.x, y: start.y - step }
        if (clearsContent(earlier, end, obstacles)) start.y = earlier.y
      }
      if (!end.fixed && after?.x === end.x && end.y + step <= after.y - 1) {
        const later = { x: end.x, y: end.y + step }
        if (clearsContent(start, later, obstacles)) end.y = later.y
      }
    }
  }
  return points
}

function measureGridGuideRows(
  section: Element,
  pageTop: number,
  trailLeft: number,
  trailWidth: number,
  obstacles: ScrollObstacle[]
) {
  const grid = section.querySelector("[data-scroll-trail-grid]")
  if (!grid) return []

  const cardRows: DOMRect[][] = []
  for (const card of grid.children) {
    const bounds = card.getBoundingClientRect()
    const previous = cardRows.at(-1)
    if (previous?.[0] && Math.abs(previous[0].top - bounds.top) < 1) {
      previous.push(bounds)
    } else {
      cardRows.push([bounds])
    }
  }

  const middle = Math.floor(cardRows.length / 2)
  const rows = cardRows.map((cards, index): GuideRow => {
    const right = index < middle
    const first = cards[0]!
    const last = cards.at(-1)!
    let x: number
    if (cards.length >= 3 || (cards.length === 2 && index === middle)) {
      const leftCard = right ? cards[cards.length - 2]! : first
      const rightCard = right ? last : cards[1]!
      x = (leftCard.right + rightCard.left) / 2 - trailLeft
    } else {
      x = right
        ? Math.min(trailWidth - edge, last.right - trailLeft + clearance + 1)
        : Math.max(edge, first.left - trailLeft - clearance - 1)
    }
    const top = first.top - pageTop
    const bottom = Math.max(...cards.map((card) => card.bottom)) - pageTop
    return { x, top, bottom, y: (top + bottom) / 2 }
  })

  const first = rows[0]
  const top = section.getBoundingClientRect().top - pageTop
  if (
    first &&
    clearsContent(
      { x: first.x, y: top },
      { x: first.x, y: first.top },
      obstacles
    )
  ) {
    first.top = top
  }
  return rows
}

export function measureScrollGuides(
  page: HTMLElement,
  pageTop: number,
  trailLeft: number,
  trailWidth: number,
  obstacles: ScrollObstacle[]
) {
  const guides: ScrollGuide[] = []
  const stops: { element: HTMLElement; visibleAfter: number }[] = []

  for (const list of page.querySelectorAll("[data-scroll-trail-guide]")) {
    const markerRows = Array.from(list.children).flatMap((row) => {
      const element = row.querySelector<HTMLElement>("[data-scroll-trail-stop]")
      if (!element) return []
      const bounds = row.getBoundingClientRect()
      const marker = element.getBoundingClientRect()
      return [
        {
          element,
          top: bounds.top - pageTop,
          bottom: bounds.bottom - pageTop,
          x: marker.left + marker.width / 2 - trailLeft,
          y: marker.top + marker.height / 2 - pageTop,
          visibleAfter: marker.bottom - pageTop,
        },
      ]
    })
    const rows =
      list.getAttribute("data-scroll-trail-guide") === "right-to-left"
        ? measureGridGuideRows(list, pageTop, trailLeft, trailWidth, obstacles)
        : markerRows
    const first = rows[0]
    const last = rows.at(-1)
    if (!first || !last) continue

    const points: Point[] = [{ x: first.x, y: first.top, fixed: true }]
    let complete = true
    for (const [index, row] of rows.entries()) {
      const next = rows[index + 1]
      if (!next || row.x === next.x) continue
      const y = (row.bottom + next.top) / 2

      // Widen the turn into the side gutters while keeping its middle between rows.
      let min = 0
      let max = Math.min(y - row.y, next.y - y)
      for (let attempt = 0; attempt < 10; attempt++) {
        const halfHeight = (min + max) / 2
        if (
          clearsContent(
            { x: row.x, y: y - halfHeight },
            { x: next.x, y: y + halfHeight },
            obstacles
          )
        )
          min = halfHeight
        else max = halfHeight
      }
      if (min < 1) {
        complete = false
        break
      }
      points.push(
        { x: row.x, y: y - min, fixed: true },
        { x: next.x, y: y + min, fixed: true }
      )
    }

    if (!complete) continue
    points.push({ x: last.x, y: last.bottom, fixed: true })
    guides.push({
      element: list,
      top: first.top,
      bottom: last.bottom,
      points,
      hasStops: markerRows.length > 0,
    })
    stops.push(
      ...markerRows.map(({ element, visibleAfter }) => ({
        element,
        visibleAfter,
      }))
    )
  }
  return { guides, stops }
}

export function measureTrailSegments(paths: Point[][]) {
  const segments: TrailSegment[] = []
  let offset = 0
  for (const points of paths) {
    for (let index = 1; index < points.length; index++) {
      const start = points[index - 1]!
      const end = points[index]!
      const bend = start.x === end.x ? undefined : bendGeometry(start, end)
      const arcLength = bend ? bend.radius * bend.angle : 0
      const straightLength = bend
        ? Math.hypot(bend.exit.x - bend.entry.x, bend.exit.y - bend.entry.y)
        : end.y - start.y
      const length = 2 * arcLength + straightLength
      segments.push({
        offset,
        start,
        end,
        bend,
        arcLength,
        straightLength,
        length,
      })
      offset += length
    }
  }
  return segments
}

export function trailDistanceAtY(segments: TrailSegment[], y: number) {
  const segment = segments.find(({ end }) => y <= end.y)
  if (!segment) {
    const last = segments.at(-1)
    return last ? last.offset + last.length : 0
  }
  const { offset, start, end, bend, arcLength, straightLength, length } =
    segment
  if (y <= start.y) return offset
  if (!bend) return offset + y - start.y
  if (y <= bend.entry.y) {
    return offset + bend.radius * Math.asin((y - start.y) / bend.radius)
  }
  if (y >= bend.exit.y) {
    return offset + length - bend.radius * Math.asin((end.y - y) / bend.radius)
  }
  const progress = (y - bend.entry.y) / (bend.exit.y - bend.entry.y)
  return offset + arcLength + progress * straightLength
}

export function trailYAtDistance(segments: TrailSegment[], distance: number) {
  const segment = segments.find(
    ({ offset, length }) => distance <= offset + length
  )
  if (!segment) return segments.at(-1)?.end.y ?? 0
  const { offset, start, end, bend, arcLength, straightLength, length } =
    segment
  const local = Math.max(0, distance - offset)
  if (!bend) return start.y + local
  if (local <= arcLength)
    return start.y + bend.radius * Math.sin(local / bend.radius)
  if (local >= arcLength + straightLength) {
    return end.y - bend.radius * Math.sin((length - local) / bend.radius)
  }
  const progress = (local - arcLength) / straightLength
  return bend.entry.y + (bend.exit.y - bend.entry.y) * progress
}

export function drawPageScrollTrail(paths: Point[][], limit: number) {
  const commands: string[] = []
  let tip: Point | undefined

  for (const [first, ...points] of paths) {
    if (!first || first.y >= limit) break
    commands.push(`M ${first.x} ${first.y}`)
    tip = first

    for (const end of points) {
      if (tip.y >= limit) break
      const start: Point = tip
      const y = Math.min(end.y, limit)
      if (start.x === end.x) {
        tip = { x: end.x, y }
        commands.push(`L ${tip.x} ${tip.y}`)
        continue
      }

      const bend = bendGeometry(start, end)
      const { radius, direction, entry, exit } = bend
      const sweep = direction < 0 ? 1 : 0
      tip = y === end.y ? end : { x: bendX(start, end, y, bend), y }

      const firstArc = y <= entry.y ? tip : entry
      commands.push(
        `A ${radius} ${radius} 0 0 ${sweep} ${firstArc.x} ${firstArc.y}`
      )
      if (y <= entry.y) break

      const straight = y <= exit.y ? tip : exit
      commands.push(`L ${straight.x} ${straight.y}`)
      if (y <= exit.y) break

      commands.push(`A ${radius} ${radius} 0 0 ${1 - sweep} ${tip.x} ${tip.y}`)
    }
  }
  return { d: commands.join(" "), tip }
}

const contentSelector = [
  "[data-scroll-content]",
  "[data-scroll-sidebar]",
  "h1",
  "h2",
  "h3",
  "h4",
  "p",
  "li:not([data-scroll-layout])",
  "blockquote",
  "table",
  "img",
  "button",
  "a",
].join(", ")

export function measureScrollObstacles(
  page: HTMLElement,
  pageTop: number,
  trailLeft: number
) {
  const obstacles: ScrollObstacle[] = []
  const textRange = document.createRange()
  const gutters = new Map<Element, Gutter | undefined>()
  for (const region of [
    page,
    ...page.querySelectorAll("[data-scroll-gutter]"),
  ]) {
    const value = getComputedStyle(region)
      .getPropertyValue("--scroll-trail-gutter")
      .trim()
    gutters.set(
      region,
      value === "left" || value === "right" ? value : undefined
    )
  }

  for (const element of page.querySelectorAll<HTMLElement>(contentSelector)) {
    const contentGroup = element.closest(
      "[data-scroll-content], [data-scroll-sidebar]"
    )
    if (contentGroup && contentGroup !== element) continue
    if (element.closest("[hidden], [aria-hidden='true']")) continue

    let bounds = element.getBoundingClientRect()
    if (!bounds.width || !bounds.height) continue

    if (!contentGroup && element.matches("h1, h2, h3, h4, p, li, blockquote")) {
      textRange.selectNodeContents(element)
      const textBounds = textRange.getBoundingClientRect()
      if (textBounds.width && textBounds.height) bounds = textBounds
    }

    const sidebar = element.hasAttribute("data-scroll-sidebar")
    const verticalBounds = sidebar
      ? (element.parentElement?.getBoundingClientRect() ?? bounds)
      : bounds

    obstacles.push({
      top: verticalBounds.top - pageTop,
      bottom: verticalBounds.bottom - pageTop,
      left: bounds.left - trailLeft,
      right: bounds.right - trailLeft,
      sidebar,
      gutter: gutters.get(element.closest("[data-scroll-gutter]") ?? page),
    })
  }
  return obstacles
}
