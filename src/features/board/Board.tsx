import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  closestCenter, defaultDropAnimationSideEffects, DndContext, DragOverlay, MouseSensor, pointerWithin, rectIntersection,
  TouchSensor, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DropAnimation,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { useMoveTask } from '@/data/hooks'
import { STATUSES, STATUS_NAMES, type Status, type Tag, type Task } from '@/data/types'
import { groupByStatus, planMove } from '@/lib/ordering'
import { ColumnTabs } from './ColumnTabs'
import { Column } from './Column'
import { HeldTile } from './HeldTile'
import { TaskCard } from './TaskCard'

type Layout = Record<Status, string[]>

const isStatus = (id: unknown): id is Status => STATUSES.includes(id as Status)
const columnOf = (layout: Layout, id: unknown) =>
  isStatus(id) ? id : STATUSES.find((status) => layout[status].includes(id as string))

/** Find the column under the pointer first, then the nearest card inside it. */
const findTarget: CollisionDetection = (args) => {
  const under = pointerWithin(args)
  const hits = under.length ? under : rectIntersection(args)
  const column = hits.find((hit) => isStatus(hit.id))
  if (!column) return hits
  const inside = args.droppableContainers.filter(
    (c) => !isStatus(c.id) && c.data.current?.sortable?.items && column.data?.droppableContainer.node.current?.contains(c.node.current),
  )
  const cards = closestCenter({ ...args, droppableContainers: inside })
  return cards.length ? cards : [column]
}

const DROP: DropAnimation = {
  duration: 230,
  easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.12)',
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0' } } }),
}

interface BoardProps {
  tasks: Task[]
  isVisible: (task: Task) => boolean
  members: Tag[]
  labels: Tag[]
  onAdd: (status: Status) => void
  onOpen: (id: string) => void
}

export function Board({ tasks, isVisible, members, labels, onAdd, onOpen }: BoardProps) {
  const move = useMoveTask()
  const scroller = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [landedId, setLandedId] = useState<string | null>(null)
  /** Where cards sit while one is being dragged; null when nothing is held. */
  const [preview, setPreview] = useState<Layout | null>(null)
  /** The layout just dropped, shown until the saved tasks catch up with it. */
  const [dropped, setDropped] = useState<{ layout: Layout; before: Task[] } | null>(null)
  const [announcement, setAnnouncement] = useState('')
  /** A card moved by keyboard is redrawn in its new column and loses focus. */
  const refocus = useRef<string | null>(null)
  useEffect(() => {
    const moved = tasks.find((t) => t.id === refocus.current)
    if (moved) focusCard(moved.id)
    refocus.current = null
  }, [tasks])

  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  const columns = useMemo(() => groupByStatus(tasks), [tasks])
  const saved = useMemo(
    () => Object.fromEntries(STATUSES.map((s) => [s, columns[s].filter(isVisible).map((t) => t.id)])) as Layout,
    [columns, isVisible],
  )
  const layout = preview ?? (dropped?.before === tasks ? dropped.layout : saved)
  const active = activeId ? byId.get(activeId) : undefined

  const sensors = useSensors(
    // A few pixels of travel, or a short press on touch, separates a drag from
    // a click and leaves normal scrolling alone.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )

  /** `ids` is the visible destination column with the card already in place. */
  function commit(id: string, to: Status, ids: string[]) {
    const index = ids.indexOf(id)
    const changes = planMove(columns[to], id, ids[index - 1] ?? null)
    const own = changes.find((change) => change.id === id)!
    move({ id, patch: { status: to, position: own.position }, others: changes.filter((change) => change !== own) })
    setLandedId(id)
    setTimeout(() => setLandedId((current) => (current === id ? null : current)), 600)
  }

  function handleDragOver({ active: dragged, over }: DragOverEvent) {
    if (!over) return
    const id = String(dragged.id)
    setPreview((current) => {
      if (!current) return current
      const from = columnOf(current, id)
      const to = columnOf(current, over.id)
      if (!from || !to || from === to) return current

      const target = current[to].indexOf(String(over.id))
      const top = dragged.rect.current.translated?.top ?? 0
      const below = top > over.rect.top + over.rect.height / 2
      const index = target === -1 ? current[to].length : target + (below ? 1 : 0)
      return {
        ...current,
        [from]: current[from].filter((other) => other !== id),
        [to]: current[to].toSpliced(index, 0, id),
      }
    })
  }

  function handleDragEnd({ active: dragged, over }: DragEndEvent) {
    const id = String(dragged.id)
    const to = over && preview ? columnOf(preview, id) : undefined
    const task = byId.get(id)
    setActiveId(null)
    setPreview(null)
    if (!to || !task || !preview) return

    const from = preview[to].indexOf(id)
    const target = preview[to].indexOf(String(over!.id))
    const ids = target === -1 ? preview[to] : arrayMove(preview[to], from, target)
    if (to === task.status && ids.join() === saved[to].join()) return
    setDropped({ layout: { ...preview, [to]: ids }, before: tasks })
    commit(id, to, ids)
  }

  /** Arrows walk between cards; Shift + arrows carry the card along. */
  function handleCardKey(event: KeyboardEvent, task: Task) {
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const [across, down] = step as [number, number]
    const index = saved[task.status].indexOf(task.id)

    if (!event.shiftKey) {
      if (down) return focusCard(saved[task.status][index + down])
      // Sideways, skip empty columns and stay at about the same height.
      const here = STATUSES.indexOf(task.status)
      const beyond = across > 0 ? STATUSES.slice(here + 1) : STATUSES.slice(0, here).toReversed()
      const next = beyond.find((status) => saved[status].length > 0)
      return focusCard(next && saved[next][Math.min(index, saved[next].length - 1)])
    }

    const to = STATUSES[STATUSES.indexOf(task.status) + across]
    if (!to) return
    const rest = saved[to].filter((id) => id !== task.id)
    const place = Math.min(index + down, rest.length)
    if (place < 0 || (down && place === index)) return
    refocus.current = task.id
    commit(task.id, to, rest.toSpliced(place, 0, task.id))
    setAnnouncement(`${task.title} moved to ${STATUS_NAMES[to]}, position ${place + 1} of ${rest.length + 1}`)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={findTarget}
      onDragStart={({ active: dragged }) => {
        setActiveId(String(dragged.id))
        setPreview(saved)
        setLandedId(null)
      }}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveId(null)
        setPreview(null)
      }}
    >
      <ColumnTabs scroller={scroller} counts={layout} />
      <div
        ref={scroller}
        className={`relative flex min-h-0 flex-1 gap-3 overflow-x-auto px-4 pb-4 max-md:px-[8vw] md:grid md:grid-cols-[repeat(4,minmax(264px,1fr))] md:gap-4 md:px-6 md:pb-6 ${activeId ? '' : 'max-md:snap-x max-md:snap-mandatory'}`}
      >
        {STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={layout[status].flatMap((id) => byId.get(id) ?? [])}
            hidden={columns[status].length - saved[status].length}
            members={members}
            labels={labels}
            landedId={landedId}
            dragging={activeId !== null}
            onAdd={onAdd}
            onOpen={onOpen}
            onCardKey={handleCardKey}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={DROP}>
        {active && <HeldTile><TaskCard task={active} members={members} labels={labels} /></HeldTile>}
      </DragOverlay>
      <p id="card-help" className="sr-only">
        Press Enter to open. Use the arrow keys to go to another task, or Shift and an arrow key to move this one.
      </p>
      <output className="sr-only">{announcement}</output>
    </DndContext>
  )
}

function focusCard(id: string | undefined) {
  if (!id) return
  const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
  card?.focus()
  card?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
