import {Children, useState} from 'react'
import {View} from 'react-native'

import {atoms as a, useTheme} from '#/alf'
import {useNewsSurfaces} from '#/components/news/surfaces'
import {Text} from '#/components/Typography'

/*
 * Interim section pieces for the story and article pages, until the shared
 * section layouts (src/components/news/section) land: a title set by space
 * alone, and the white panel list cards sit in.
 */

/** A section's title: no rule, space and weight set it apart. */
export function SectionTitle({
  title,
  size = 'lg',
  testID,
}: {
  title: string
  size?: 'lg' | 'md'
  testID?: string
}) {
  const t = useTheme()
  return (
    <Text
      testID={testID}
      accessibilityRole="header"
      style={[
        size === 'lg' ? a.text_2xl : a.text_lg,
        a.font_bold,
        a.leading_tight,
        t.atoms.text,
      ]}>
      {title}
    </Text>
  )
}

/**
 * List cards in one white panel, divided by hairlines inset from the left
 * edge. The panel owns the surface; list cards inside it are transparent.
 */
export function ListPanel({children}: {children: React.ReactNode}) {
  const t = useTheme()
  const s = useNewsSurfaces()
  const rows = Children.toArray(children)
  if (rows.length === 0) return null
  return (
    <View
      style={[a.overflow_hidden, {borderRadius: 14, backgroundColor: s.card}]}>
      {rows.map((row, index) => (
        <View
          key={index}
          style={[
            index > 0 && [
              {marginLeft: 16, borderTopWidth: 1},
              t.atoms.border_contrast_low,
            ],
          ]}>
          <View style={[index > 0 && {marginLeft: -16}]}>{row}</View>
        </View>
      ))}
    </View>
  )
}

/** Cards in equal columns; cells in a row stretch so cards end together. */
export function CardGrid({
  columns,
  children,
}: {
  columns: number
  children: React.ReactNode
}) {
  const [width, setWidth] = useState(0)
  const gap = 16
  const cell = width > 0 ? (width - (columns - 1) * gap) / columns : 0
  const items = Children.toArray(children)
  return (
    <View
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[a.flex_row, a.flex_wrap, a.align_stretch, {gap}]}>
      {cell > 0 &&
        items.map((child, index) => (
          <View key={index} style={{width: cell}}>
            {child}
          </View>
        ))}
    </View>
  )
}
