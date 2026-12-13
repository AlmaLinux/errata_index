
import './styles/quasar.sass'
import iconSet from 'quasar/icon-set/svg-material-icons'

// To be used on app.use(Quasar, { ... })
export default {
  config: {},
  plugins: {
  },
  // SVG icons: only the few icons that are used end up in the bundle,
  // instead of downloading the whole Material Icons web font.
  iconSet
}
