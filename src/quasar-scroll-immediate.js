// Used in place of Quasar's debounce() by its virtual scroll only (see
// vue.config.js).
//
// Quasar updates the rendered rows 35 ms after the *last* scroll event, so
// nothing is rendered for as long as the scrolling goes on and the table is
// empty when scrolling fast. Here they are updated on every scroll event.
//
// It has to be done in the event itself and not in the next animation frame:
// Quasar corrects the scroll position one frame after an update, and it would
// then put back the position of the previous frame while scrolling.
// The browser sends one scroll event per frame at most.
export default function (fn) {
  function immediate () {
    fn.call(this)
  }

  immediate.cancel = () => {}

  return immediate
}
