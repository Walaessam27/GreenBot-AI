import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as T from 'three'
import { randomizer, type useSurfaces } from './materials'
import { BED_LENGTH, BED_WIDTH, distance, WATER_TIME, type Bed, type Point, type Simulation } from './simulation'

function Beam({ from, to, size = 0.07 }: { from: T.Vector3Tuple; to: T.Vector3Tuple; size?: number }) {
  const a = new T.Vector3(...from)
  const b = new T.Vector3(...to)
  const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  return <mesh position={a.clone().lerp(b, 0.5)} quaternion={rotation} castShadow>
    <boxGeometry args={[size, a.distanceTo(b), size]} />
    <meshStandardMaterial color="#657575" metalness={0.55} roughness={0.35} />
  </mesh>
}

function Glass({ position, rotation, width, height }: {
  position: T.Vector3Tuple; rotation: T.EulerTuple; width: number; height: number
}) {
  return <mesh position={position} rotation={rotation}>
    <planeGeometry args={[width, height]} />
    <meshPhysicalMaterial color="#ccebf3" transparent opacity={0.14} roughness={0.16} metalness={0.25}
      clearcoat={1} side={T.DoubleSide} depthWrite={false} />
  </mesh>
}

function OutsideTrees() {
  const crowns = useRef<T.InstancedMesh>(null!)
  const trunks = useRef<T.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const random = randomizer(411)
    const transform = new T.Object3D()
    const colors = ['#425321', '#647a36', '#758e47', '#899749', '#354c2a']
    for (let i = 0; i < 46; i++) {
      const x = i < 24 ? (random() - 0.5) * 58 : (i % 2 ? -1 : 1) * (6.2 + random() * 14)
      const z = i < 24 ? -8.5 - random() * 25 : -10 + random() * 24
      const h = 2.2 + random() * 4.4
      transform.position.set(x, h * 0.43, z)
      transform.scale.set(0.14, h * 0.86, 0.14)
      transform.updateMatrix()
      trunks.current.setMatrixAt(i, transform.matrix)
      for (let j = 0; j < 7; j++) {
        transform.position.set(x + (random() - 0.5) * 3, h * (0.58 + random() * 0.52), z + (random() - 0.5) * 3)
        transform.scale.set(0.75 + random(), 0.65 + random(), 0.8 + random())
        transform.rotation.set(random(), random() * 5, random())
        transform.updateMatrix()
        crowns.current.setMatrixAt(i * 7 + j, transform.matrix)
        crowns.current.setColorAt(i * 7 + j, new T.Color(colors[(i + j) % colors.length]))
      }
      transform.rotation.set(0, 0, 0)
    }
    for (const mesh of [crowns.current, trunks.current]) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    crowns.current.instanceColor!.needsUpdate = true
  }, [])
  return <>
    <instancedMesh ref={trunks} args={[undefined, undefined, 46]}><cylinderGeometry args={[0.54, 1, 1, 6]} /><meshStandardMaterial color="#695c40" /></instancedMesh>
    <instancedMesh ref={crowns} args={[undefined, undefined, 322]}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial roughness={1} flatShading /></instancedMesh>
  </>
}

export function GreenhouseStructure({ concrete, dock }: { concrete: T.Texture; dock: Point }) {
  const bays = [-6.5, -4.33, -2.17, 0, 2.17, 4.33, 6.5]
  const eaves = 3.05
  const ridge = 4.95
  const slope = Math.atan2(ridge - eaves, 4.6)
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.095, 0]} receiveShadow>
      <planeGeometry args={[180, 180]} /><meshStandardMaterial color="#71834d" roughness={1} />
    </mesh>
    <OutsideTrees />
    <mesh position={[0, -0.06, 0]} receiveShadow>
      <boxGeometry args={[9.35, 0.12, 13.12]} /><meshStandardMaterial color="#88887b" />
    </mesh>
    {Array.from({ length: 35 }, (_, index) => (
      <mesh key={index} position={[(index % 5 - 2) * 1.836, 0, (Math.floor(index / 5) - 3) * 1.85]} receiveShadow>
        <boxGeometry args={[1.822, 0.035, 1.836]} />
        <meshStandardMaterial map={concrete} color={index % 3 === 0 ? '#ded9cf' : '#eee9e0'} roughness={0.94} />
      </mesh>
    ))}
    {[-1, 1].map((side) => <group key={side}>
      <Beam from={[side * 4.6, 0.14, -6.5]} to={[side * 4.6, 0.14, 6.5]} size={0.19} />
      {[1.53, eaves].map((y) => <Beam key={y} from={[side * 4.6, y, -6.5]} to={[side * 4.6, y, 6.5]} />)}
      <Beam from={[side * 2.3, (eaves + ridge) / 2, -6.5]} to={[side * 2.3, (eaves + ridge) / 2, 6.5]} />
      <Glass position={[side * 4.6, eaves / 2, 0]} rotation={[0, Math.PI / 2, 0]} width={13} height={eaves} />
      <Glass position={[side * 2.3, (eaves + ridge) / 2, 0]} rotation={[-Math.PI / 2, 0, -side * slope, 'ZYX']} width={Math.hypot(4.6, ridge - eaves)} height={13} />
    </group>)}
    <Beam from={[0, ridge, -6.5]} to={[0, ridge, 6.5]} size={0.11} />
    {bays.map((z) => <group key={z}>
      {[-1, 1].map((side) => <group key={side}>
        <Beam from={[side * 4.6, 0, z]} to={[side * 4.6, eaves, z]} size={0.105} />
        <Beam from={[side * 4.6, eaves, z]} to={[0, ridge, z]} size={0.095} />
        <Beam from={[side * 3.55, eaves, z]} to={[side * 4.6, 2.28, z]} size={0.045} />
      </group>)}
      <Beam from={[-4.6, eaves, z]} to={[4.6, eaves, z]} size={0.075} />
      {Math.abs(z) === 6.5 && <>
        <Glass position={[0, eaves / 2, z]} rotation={[0, 0, 0]} width={9.2} height={eaves} />
        <mesh position={[0, eaves, z]}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[new Float32Array([-4.6, 0, 0, 4.6, 0, 0, 0, ridge - eaves, 0]), 3]} />
            <bufferAttribute attach="attributes-normal" args={[new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3]} />
          </bufferGeometry>
          <meshStandardMaterial color="#ceeaf4" transparent opacity={0.14} side={T.DoubleSide} depthWrite={false} />
        </mesh>
        {[-3, -1.5, 0, 1.5, 3].map((x) => <Beam key={x} from={[x, 0.05, z]} to={[x, ridge - Math.abs(x) * Math.tan(slope), z]} size={0.061} />)}
      </>}
    </group>)}
    {[-2.45, 2.45].map((x) => <group key={x} position={[x, 2.46, -6.39]}>
      <mesh><boxGeometry args={[0.77, 0.77, 0.13]} /><meshStandardMaterial color="#9aaca5" metalness={0.58} roughness={0.45} /></mesh>
      <mesh position={[0, 0, 0.077]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.335, 0.335, 0.028, 32]} /><meshStandardMaterial color="#40504b" /></mesh>
      {Array.from({ length: 5 }, (_, blade) => <group key={blade} rotation={[0, 0, blade * Math.PI * 0.4]}>
        <mesh position={[0.135, 0, 0.102]} rotation={[0, 0, 0.28]}><boxGeometry args={[0.26, 0.087, 0.028]} /><meshStandardMaterial color="#a8b0aa" metalness={0.45} /></mesh>
      </group>)}
      <mesh position={[0, 0, 0.127]}><sphereGeometry args={[0.076, 12, 8]} /><meshStandardMaterial color="#54685e" /></mesh>
    </group>)}
    <group position={[dock.x, 0, dock.z]}>
      <mesh position={[0, 0.026, -0.06]} receiveShadow><boxGeometry args={[1.65, 0.052, 1.54]} /><meshStandardMaterial color="#36443e" metalness={0.45} /></mesh>
      <mesh position={[0, 0.58, -0.71]} castShadow><boxGeometry args={[1.32, 1.14, 0.32]} /><meshStandardMaterial color="#b7c3bd" metalness={0.32} roughness={0.42} /></mesh>
      <mesh position={[0, 0.7, -0.54]}><boxGeometry args={[0.83, 0.62, 0.04]} /><meshStandardMaterial color="#193f30" /></mesh>
      {[-0.68, 0.68].map((x) => <mesh key={x} position={[x, 0.06, 0.03]}><boxGeometry args={[0.044, 0.03, 1.23]} /><meshStandardMaterial color="#9fe853" emissive="#58e83a" emissiveIntensity={0.8} /></mesh>)}
      <Html position={[0, 1.34, -0.52]} center distanceFactor={8} className="scene-plaque dock-plaque" style={{ pointerEvents: 'none' }}>Docking Station</Html>
    </group>
  </>
}

function Botany({ bed }: { bed: Bed }) {
  const leaves = useRef<T.InstancedMesh>(null!)
  const stems = useRef<T.InstancedMesh>(null!)
  const fruit = useRef<T.InstancedMesh>(null!)
  const tomatoes = bed.crop === 'Tomatoes'
  const leafGeometry = useMemo(() => {
    const positions: number[] = []
    const indices: number[] = []
    for (let row = 0; row <= 8; row++) {
      const t = row / 8
      const width = Math.sin(Math.PI * t) ** 0.75 * (0.75 + Math.sin(row * 2.5) * 0.11)
      positions.push(-width, 0.24 * Math.sin(t * Math.PI) - width * 0.22, t, 0, 0.29 * Math.sin(t * Math.PI), t,
        width, 0.24 * Math.sin(t * Math.PI) - width * 0.22, t)
      if (row) {
        const i = (row - 1) * 3
        indices.push(i, i + 3, i + 1, i + 1, i + 3, i + 4, i + 1, i + 4, i + 2, i + 2, i + 4, i + 5)
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return geometry
  }, [])
  useEffect(() => () => leafGeometry.dispose(), [leafGeometry])
  const leafCount = tomatoes ? 31 : 19
  useLayoutEffect(() => {
    const random = randomizer(bed.id.charCodeAt(4) * 99)
    const transform = new T.Object3D()
    const palette = tomatoes ? [0x426627, 0x577d28, 0x759533, 0x314f1c] : [0x4e8027, 0x699832, 0x759f32, 0x356024, 0x92ae45]
    for (let plant = 0; plant < 12; plant++) {
      const x = (plant % 3 - 1) * 0.57 + (random() - 0.5) * 0.14
      const z = (Math.floor(plant / 3) - 1.5) * 0.53 + (random() - 0.5) * 0.15
      const height = tomatoes ? 0.94 + random() * 0.55 : 0.18 + random() * 0.16
      transform.position.set(x, height / 2, z)
      transform.rotation.set(0, 0, 0)
      transform.scale.set(1, height, 1)
      transform.updateMatrix()
      stems.current.setMatrixAt(plant, transform.matrix)
      for (let n = 0; n < leafCount; n++) {
        const radial = n / leafCount
        const azimuth = n * 2.39996 + plant
        transform.rotation.set(-0.14 - (tomatoes ? random() * 0.66 : radial * 1.18), azimuth, (random() - 0.5) * 0.57, 'YXZ')
        const spread = tomatoes ? 0.39 - radial * 0.16 : 0.47 - radial * 0.26
        transform.position.set(x, tomatoes ? height * (0.19 + radial * 0.83) : height * radial * 0.53, z)
        transform.scale.set(spread * (tomatoes ? 0.25 : 0.36), spread, spread * (0.8 + random() * 0.48))
        transform.updateMatrix()
        const index = plant * leafCount + n
        leaves.current.setMatrixAt(index, transform.matrix)
        leaves.current.setColorAt(index, new T.Color(palette[Math.floor(random() * palette.length)]))
      }
      if (tomatoes) for (let n = 0; n < 7; n++) {
        const azimuth = n * 2.4 + plant
        transform.position.set(x + Math.cos(azimuth) * 0.145, height * (0.33 + random() * 0.43), z + Math.sin(azimuth) * 0.145)
        transform.scale.setScalar(0.036 + random() * 0.022)
        transform.updateMatrix()
        const index = plant * 7 + n
        fruit.current.setMatrixAt(index, transform.matrix)
        fruit.current.setColorAt(index, new T.Color(n % 4 ? '#b93720' : '#d48b27'))
      }
    }
    for (const mesh of [leaves.current, stems.current, fruit.current].filter(Boolean)) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [bed.id, leafCount, tomatoes])
  return <>
    <instancedMesh ref={stems} args={[undefined, undefined, 12]}>
      <cylinderGeometry args={[0.008, 0.015, 1, 6]} /><meshStandardMaterial color="#45612b" />
    </instancedMesh>
    <instancedMesh ref={leaves} args={[leafGeometry, undefined, 12 * leafCount]} castShadow receiveShadow>
      <meshStandardMaterial side={T.DoubleSide} roughness={0.7} emissive="#263c0d" emissiveIntensity={0.19} />
    </instancedMesh>
    {tomatoes && <instancedMesh ref={fruit} args={[undefined, undefined, 84]} castShadow>
      <sphereGeometry args={[1, 9, 7]} /><meshStandardMaterial roughness={0.48} />
    </instancedMesh>}
  </>
}

export function RaisedBed({ bed, selected, choose, simulation, maps, decision }: {
  bed: Bed; selected: boolean; choose: (id: string) => void; simulation: Simulation; maps: ReturnType<typeof useSurfaces>; decision?: 'Water' | 'Skip'
}) {
  const plants = useRef<T.Group>(null!)
  const soil = useRef<T.MeshStandardMaterial>(null!)
  useFrame(() => {
    const activelyWatered = simulation.spraying && simulation.target?.id === bed.id
    const wetness = simulation.watered.has(bed.id) ? 1 : activelyWatered ? Math.min(simulation.wateringElapsed / WATER_TIME, 1) : 0
    soil.current.color.setScalar(1 - wetness * 0.34)
    plants.current.rotation.z = activelyWatered ? Math.sin(simulation.wateringElapsed * 11) * 0.019 : 0
  })
  function select(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation()
    choose(bed.id)
  }
  return <group position={[bed.position.x, 0, bed.position.z]} onClick={select}>
    <mesh position={[0, 0.43, 0]} receiveShadow>
      <boxGeometry args={[BED_WIDTH - 0.12, 0.1, BED_LENGTH - 0.12]} /><meshStandardMaterial ref={soil} map={maps.soil} roughness={0.98} />
    </mesh>
    {[0.12, 0.28, 0.44].map((y) => <group key={y}>
      {[-1, 1].map((side) => <group key={side}>
        <mesh position={[0, y, side * (BED_LENGTH / 2 - 0.046)]} castShadow receiveShadow>
          <boxGeometry args={[BED_WIDTH, 0.15, 0.092]} /><meshStandardMaterial map={maps.wood} roughness={0.83} />
        </mesh>
        <mesh position={[side * (BED_WIDTH / 2 - 0.046), y, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[BED_LENGTH, 0.15, 0.092]} /><meshStandardMaterial map={maps.wood} roughness={0.83} />
        </mesh>
      </group>)}
    </group>)}
    {[-1, 1].flatMap((x) => [-1, 1].map((z) => <mesh key={`${x}/${z}`} position={[x * 0.973, 0.27, z * 1.128]} castShadow>
      <boxGeometry args={[0.111, 0.53, 0.111]} /><meshStandardMaterial color="#6e4a2f" map={maps.wood} />
    </mesh>))}
    <group ref={plants} position={[0, 0.48, 0]}><Botany bed={bed} /></group>
    {(selected || decision) && <Line points={[
      [-BED_WIDTH / 2, 0.526, -BED_LENGTH / 2], [BED_WIDTH / 2, 0.526, -BED_LENGTH / 2],
      [BED_WIDTH / 2, 0.526, BED_LENGTH / 2], [-BED_WIDTH / 2, 0.526, BED_LENGTH / 2], [-BED_WIDTH / 2, 0.526, -BED_LENGTH / 2],
    ]} color={decision === 'Water' ? '#369eff' : decision === 'Skip' ? '#41d574' : '#a7f343'} lineWidth={selected ? 3.6 : 2.4} />}
    <Html center position={[0, 0.35, BED_LENGTH / 2 + 0.08]} distanceFactor={6} className="scene-plaque" style={{ pointerEvents: 'none' }}>{bed.id}</Html>
  </group>
}

export function GroundRoute({ points }: { points: readonly Point[] }) {
  return <group>
    <Line points={points.map(({ x, z }) => [x, 0.045, z])} color="#77df59" dashed dashSize={0.21} gapSize={0.12} lineWidth={2.8} />
    {points.slice(1).map((point, index) => {
      const from = points[index]
      const heading = Math.atan2(point.x - from.x, point.z - from.z)
      return distance(from, point) > 0.2 && <group key={index} position={[T.MathUtils.lerp(from.x, point.x, 0.64), 0.06, T.MathUtils.lerp(from.z, point.z, 0.64)]} rotation={[0, heading, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.115, 0.29, 3]} /><meshBasicMaterial color="#9ff17b" /></mesh>
      </group>
    })}
  </group>
}
