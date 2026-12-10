import {useTheme} from '#/alf'

/**
 * News pages are tinted and their cards are white. In dark themes the page
 * is the darker tone and cards one step lighter, so cards still lift off it.
 */
export function useNewsSurfaces() {
  const t = useTheme()
  const light = t.name === 'light'
  return {
    page: light || t.name === 'dark' ? t.atoms.bg_contrast_25 : t.atoms.bg,
    card: light ? t.atoms.bg : t.atoms.bg_contrast_50,
    /** A list row under the pointer. */
    cardHover: light ? t.atoms.bg_contrast_25 : t.atoms.bg_contrast_100,
    /** A list row being pressed. */
    cardPressed: light ? t.atoms.bg_contrast_50 : t.atoms.bg_contrast_200,
    /**
     * The one accented card of a section: a light tint of the accent with
     * deep accent text. The palette inverts in dark themes, so the same
     * steps give a deep tint with light text there.
     */
    accent: {
      background: t.palette.primary_50,
      text: t.palette.primary_900,
      secondary: t.palette.primary_700,
      meta: t.palette.primary_600,
    },
  }
}
