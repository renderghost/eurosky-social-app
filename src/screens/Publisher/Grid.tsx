import {Children} from 'react'
import {View} from 'react-native'

import {atoms as a, useTheme} from '#/alf'

/** One column of cards separated by hairlines. */
export function PublisherGrid({
  children,
}: {
  children: React.ReactNode
  /** Web lays cards out in columns; native always uses one. */
  columns: number
}) {
  const t = useTheme()
  return (
    <View testID="publisherDirectoryList" style={[a.px_lg]}>
      {Children.toArray(children).map((child, index) => (
        <View
          key={index}
          style={[a.py_xl, a.border_b, t.atoms.border_contrast_low]}>
          {child}
        </View>
      ))}
    </View>
  )
}
