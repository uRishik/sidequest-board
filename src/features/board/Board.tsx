import { useLayoutEffect, useRef } from 'react'
import clsx from 'clsx'
import { defaultDropAnimationSideEffects, DndContext, DragOverlay, type DropAnimation } from '@dnd-kit/core'
import { STATUSES, type Status, type Tag, type Task } from '@/data/types'
import { Column } from './Column'
import { ColumnTabs } from './ColumnTabs'
import { dealTiles, type Point } from './deal'
import { HeldTile } from './HeldTile'
import { TaskCard } from './TaskCard'
import { useBoardDrag } from './useBoardDrag'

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
  /** Where the tiles are dealt from when the board first appears. */
  dealtFrom: Point | null
  /** The column whose "Add a task" field is open. */
  adding: Status | null
  onAdding: (status: Status | null) => void
  onAdd: (status: Status, title: string, lastPosition: string | null) => void
  onDetails: (status: Status, title: string) => void
  onOpen: (id: string) => void
}

export function Board({
  tasks,
  isVisible,
  members,
  labels,
  dealtFrom,
  adding,
  onAdding,
  onAdd,
  onDetails,
  onOpen,
}: BoardProps) {
  const { columns, layout, byId, held, target, landedId, announcement, onCardKey, context } = useBoardDrag(
    tasks,
    isVisible,
  )
  const scroller = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (dealtFrom) dealTiles(scroller.current!, dealtFrom)
  }, [dealtFrom])

  return (
    <DndContext {...context}>
      <ColumnTabs scroller={scroller} />
      <div
        ref={scroller}
        className={clsx(
          'relative flex min-h-0 flex-1 gap-3 overflow-x-auto px-4 pb-4 max-md:px-[8vw]',
          'md:grid md:grid-cols-[repeat(4,minmax(256px,1fr))] md:grid-rows-[minmax(0,1fr)] md:gap-4 md:px-6 md:pb-6',
          !held && 'max-md:snap-x max-md:snap-mandatory',
        )}
      >
        {STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={layout[status].flatMap((id) => byId.get(id) ?? [])}
            hidden={held ? 0 : columns[status].length - layout[status].length}
            members={members}
            labels={labels}
            landedId={landedId}
            dragging={held !== undefined}
            isTarget={target === status}
            adding={adding === status}
            onAdding={(open) => onAdding(open ? status : null)}
            onAdd={(title) => onAdd(status, title, columns[status].at(-1)?.position ?? null)}
            onDetails={(title) => onDetails(status, title)}
            onOpen={onOpen}
            onCardKey={onCardKey}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={DROP}>
        {held && (
          <HeldTile>
            <TaskCard task={held} members={members} labels={labels} />
          </HeldTile>
        )}
      </DragOverlay>
      <p id="card-help" className="sr-only">
        Press Enter to open. Use the arrow keys to go to another task, or Shift and an arrow key to move this one.
      </p>
      <output className="sr-only">{announcement}</output>
    </DndContext>
  )
}
