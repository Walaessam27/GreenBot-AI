import type { PlantBed } from '../types/perceptron'

export type Point = Readonly<{ x: number; z: number }>
export type Bed = Readonly<{ id: string; position: Point; crop: 'Tomatoes' | 'Lettuce' | 'Chard'; readings: PlantBed }>
export type Waypoint = Point & { bedId?: string }
export type Speed = 0.5 | 1 | 2 | 4
export type Phase = 'IDLE' | 'MOVING' | 'WATERING' | 'PAUSED' | 'RETURNING' | 'COMPLETED'
export type Mission = Readonly<{
  beds: readonly Bed[]
  predictions: Readonly<Record<string, { label: 1 | -1 }>>
  waypoints: readonly Waypoint[]
  dock: Point
}>
export const BED_WIDTH = 2.05
export const BED_LENGTH = 2.36
export const ROBOT_RADIUS = 0.76
export const DRIVE_SPEED = 0.78
export const TURN_SPEED = 2.8
export const WATER_TIME = 4.8
export const DOCK_YAW = Math.PI
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

export function routeDistance(points: readonly Point[]) {
  return points.reduce((sum, point, index) => index ? sum + distance(points[index - 1], point) : sum, 0)
}

export function routeTime(points: readonly Point[], wateringStops: number) {
  let heading = DOCK_YAW
  let turns = 0
  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1]
    const point = points[index]
    if (distance(previous, point) === 0) continue
    const next = Math.atan2(point.x - previous.x, point.z - previous.z)
    turns += Math.abs(angleDelta(heading, next))
    heading = next
  }
  turns += Math.abs(angleDelta(heading, DOCK_YAW))
  return routeDistance(points) / DRIVE_SPEED + turns / TURN_SPEED + wateringStops * WATER_TIME
}

function intersectsBed(from: Point, to: Point, bed: Bed) {
  let enter = 0
  let exit = 1
  const halfSizes = { x: BED_WIDTH / 2 + ROBOT_RADIUS, z: BED_LENGTH / 2 + ROBOT_RADIUS }
  for (const axis of ['x', 'z'] as const) {
    const offset = from[axis] - bed.position[axis]
    const delta = to[axis] - from[axis]
    const half = halfSizes[axis]
    if (delta === 0) {
      if (Math.abs(offset) > half) return false
      continue
    }
    const first = (-half - offset) / delta
    const last = (half - offset) / delta
    enter = Math.max(enter, Math.min(first, last))
    exit = Math.min(exit, Math.max(first, last))
    if (enter > exit) return false
  }
  return true
}

export function validateMission(mission: Mission) {
  const targets = new Set<string>()
  let previous = mission.dock
  for (const point of [mission.dock, ...mission.waypoints, mission.dock]) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.z) ||
        Math.abs(point.x) > 4.6 - ROBOT_RADIUS || Math.abs(point.z) > 6.5 - ROBOT_RADIUS) {
      throw new Error('The route crosses the greenhouse boundary.')
    }
    if (mission.beds.some((bed) => intersectsBed(previous, point, bed))) {
      throw new Error('The route crosses a raised bed.')
    }
    if ('bedId' in point && point.bedId) {
      const bed = mission.beds.find(({ id }) => id === point.bedId)
      if (!bed || targets.has(bed.id) || distance(point, bed.position) > 2.35) {
        throw new Error('The route has an invalid watering stop.')
      }
      targets.add(bed.id)
    }
    previous = point
  }
  if (mission.beds.some(({ id }) => mission.predictions[id]?.label === 1 && !targets.has(id))) {
    throw new Error('A bed marked Water is missing from the route.')
  }
}

export class Simulation {
  phase: Phase = 'IDLE'
  position: { x: number; z: number }
  yaw = DOCK_YAW
  wheelTravel = 0
  turnTravel = 0
  elapsed = 0
  wateringElapsed = 0
  private speed: Speed = 1
  tank = 100
  watered = new Set<string>()
  target: Bed | undefined
  events = [{ time: 0, message: 'Robot ready at the docking station.' }]
  private resumePhase: Phase = 'IDLE'
  private index = 0
  private readings = new Map<string, PlantBed>()

  readonly mission: Mission

  constructor(mission: Mission) {
    validateMission(mission)
    this.mission = mission
    this.position = { ...mission.dock }
  }

  private log(message: string) {
    this.events = [...this.events, { time: this.elapsed, message }].slice(-30)
  }

  private nextLeg() {
    this.target = undefined
    const point = this.mission.waypoints[this.index]
    if (point) {
      const nextTarget = this.mission.waypoints.slice(this.index).find(({ bedId }) =>
        bedId && this.mission.predictions[bedId]?.label === 1 && !this.watered.has(bedId))
      this.target = this.mission.beds.find(({ id }) => id === nextTarget?.bedId)
      this.phase = 'MOVING'
    } else {
      this.phase = 'RETURNING'
      this.log('Returning to the docking station.')
    }
  }

  setSpeed(speed: Speed) {
    this.speed = speed
  }

  updateReadings(id: string, readings: PlantBed) {
    this.readings.set(id, readings)
  }

  start() {
    if (this.phase !== 'IDLE') return
    this.log('Robot started the watering mission.')
    this.nextLeg()
  }

  pause() {
    if (this.phase !== 'MOVING' && this.phase !== 'RETURNING' && this.phase !== 'WATERING') return
    this.resumePhase = this.phase
    this.phase = 'PAUSED'
    this.log('Mission paused.')
  }

  resume() {
    if (this.phase !== 'PAUSED') return
    this.phase = this.resumePhase
    this.log('Mission resumed.')
  }

  stop() {
    if (this.phase === 'IDLE' || this.phase === 'COMPLETED' || this.phase === 'RETURNING') return
    if (this.phase === 'PAUSED' && this.resumePhase === 'RETURNING') {
      this.resume()
      return
    }
    this.wateringElapsed = 0
    this.target = undefined
    this.phase = 'RETURNING'
    // Finish the current safe segment, then retrace completed segments to the dock.
    this.returnPath = [...this.mission.waypoints.slice(0, this.index + 1).reverse(), this.mission.dock]
    this.log('Mission stopped. Returning along the route to the dock.')
  }

  private returnPath: Point[] | undefined

  private turnToward(yaw: number, dt: number) {
    const offset = angleDelta(this.yaw, yaw)
    const turn = Math.sign(offset) * Math.min(Math.abs(offset), dt * TURN_SPEED)
    this.yaw += turn
    this.turnTravel += turn
    return Math.abs(offset) <= dt * TURN_SPEED
  }

  get spraying() {
    return this.phase === 'WATERING' || (this.phase === 'PAUSED' && this.resumePhase === 'WATERING')
  }

  tick(delta: number) {
    if (this.phase === 'PAUSED' || this.phase === 'IDLE' || this.phase === 'COMPLETED' || delta <= 0 || !Number.isFinite(delta)) return
    const dt = Math.min(delta, 0.1) * this.speed
    this.elapsed += dt

    if (this.phase === 'WATERING' && this.target) {
      this.wateringElapsed += dt
      if (this.wateringElapsed >= WATER_TIME) {
        this.watered.add(this.target.id)
        this.tank = Math.max(0, this.tank - 11)
        this.log(`${this.target.id} watered.`)
        this.wateringElapsed = 0
        this.index++
        this.nextLeg()
      }
      return
    }

    const point = this.phase === 'RETURNING'
      ? this.returnPath?.[0] ?? this.mission.dock
      : this.mission.waypoints[this.index]
    const remaining = distance(this.position, point)
    if (remaining > 0.00001) {
      const heading = Math.atan2(point.x - this.position.x, point.z - this.position.z)
      if (Math.abs(angleDelta(this.yaw, heading)) > 0.00001) {
        this.turnToward(heading, dt)
        return
      }
      const travel = Math.min(dt * DRIVE_SPEED, remaining)
      this.position.x += (point.x - this.position.x) * travel / remaining
      this.position.z += (point.z - this.position.z) * travel / remaining
      this.wheelTravel += travel
      return
    }

    if (this.phase === 'RETURNING') {
      if (this.returnPath && this.returnPath.length > 1) {
        this.returnPath.shift()
      } else if (this.turnToward(DOCK_YAW, dt)) {
        this.phase = 'COMPLETED'
        this.log('Robot docked. Mission ended.')
      }
      return
    }

    const bedId = this.mission.waypoints[this.index].bedId
    if (bedId && this.mission.predictions[bedId]?.label === 1) {
      this.target = this.mission.beds.find(({ id }) => id === bedId)
      this.phase = 'WATERING'
      const readings = this.readings.get(bedId) ?? this.target?.readings
      this.log(`Watering ${bedId} (${readings?.soilMoisture}% soil moisture).`)
    } else {
      this.index++
      this.nextLeg()
    }
  }
}
