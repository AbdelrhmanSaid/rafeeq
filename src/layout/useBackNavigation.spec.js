import { afterEach, describe, expect, it, vi } from 'vitest'
import { useBackNavigation } from './useBackNavigation'

const router = { back: vi.fn(), push: vi.fn(), replace: vi.fn() }

vi.mock('vue-router', () => ({
  useRoute: () => ({ meta: { parent: 'more' } }),
  useRouter: () => router,
}))

afterEach(() => {
  vi.clearAllMocks()
  window.history.replaceState(null, '')
})

describe('useBackNavigation', () => {
  it('goes back through the history when there is a page behind', () => {
    window.history.replaceState({ back: '/more' }, '')

    useBackNavigation().goBack()

    expect(router.back).toHaveBeenCalled()
  })

  it("swaps a deep-linked page for its parent, so the phone's back button does not return to it", () => {
    useBackNavigation().goBack()

    expect(router.replace).toHaveBeenCalledWith({ name: 'more' })
    expect(router.push).not.toHaveBeenCalled()
  })
})
