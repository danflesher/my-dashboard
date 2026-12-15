// Vuetify setup: light theme only (V1 scope), restrained palette tuned for
// conference-room projection and WCAG 2.1 AA contrast.
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

export default createVuetify({
  theme: {
    defaultTheme: 'ffLight',
    themes: {
      ffLight: {
        dark: false,
        colors: {
          background: '#F5F7F8',
          surface: '#FFFFFF',
          primary: '#0F4C5C',
          'primary-darken-1': '#0A3A46',
          secondary: '#54616B',
          accent: '#A6611A',
          success: '#1B7A4D',
          error: '#B3261E',
          'on-primary': '#FFFFFF',
          'on-surface': '#1D2327',
        },
      },
    },
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
})
