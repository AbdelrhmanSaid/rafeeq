import { markRaw, onBeforeUnmount, onMounted, reactive, toValue, watchEffect } from 'vue'

export const pageHeader = reactive({
  owner: null,
  title: '',
  share: false,
  el: null,
  actions: [],
  status: null,
})

let nextOwner = 0

export function usePageHeader({ title, share, el, actions, status }) {
  const owner = ++nextOwner
  let stop = null

  onMounted(() => {
    pageHeader.owner = owner
    stop = watchEffect(() => {
      if (pageHeader.owner !== owner) return
      pageHeader.title = toValue(title)
      pageHeader.share = toValue(share)
      pageHeader.el = toValue(el)
      // Raw, so the icon components in it aren't made reactive.
      pageHeader.actions = markRaw(toValue(actions) ?? [])
      pageHeader.status = toValue(status) ?? null
    })
  })

  onBeforeUnmount(() => {
    stop?.()
    // The next page may have registered first; leave its header alone.
    if (pageHeader.owner !== owner) return
    pageHeader.owner = null
    pageHeader.title = ''
    pageHeader.share = false
    pageHeader.el = null
    pageHeader.actions = []
    pageHeader.status = null
  })
}
