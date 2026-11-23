import {Children} from 'react'

import {useTheme} from '#/alf'

/** Cells are separated by hairlines with no gaps, like Discover's grid. */
const CELL_PADDING = 24

export function PublisherGrid({
  children,
  columns,
}: {
  children: React.ReactNode
  columns: number
}) {
  const t = useTheme()
  const rule = `1px solid ${t.atoms.border_contrast_low.borderColor}`
  return (
    <div
      data-testid="publisherDirectoryList"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      }}>
      {Children.toArray(children).map((child, index) => (
        <div
          key={index}
          style={{
            minWidth: 0,
            padding: CELL_PADDING,
            borderBottom: rule,
            ...(index % columns < columns - 1 ? {borderRight: rule} : {}),
          }}>
          {child}
        </div>
      ))}
    </div>
  )
}
