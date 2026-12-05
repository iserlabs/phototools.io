import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('./providers/ga4', () => ({
  trackGA4: vi.fn(),
  updateGA4Consent: vi.fn(),
  trackGA4PageView: vi.fn(),
}))
vi.mock('./providers/meta', () => ({
  initMeta: vi.fn(),
  trackMeta: vi.fn(),
  trackMetaCustom: vi.fn(),
  setMetaEnabled: vi.fn(),
  isMetaReady: vi.fn(() => false),
  getMetaPixelId: vi.fn(() => null),
}))

import { trackGA4 } from './providers/ga4'
import { trackMeta, trackMetaCustom, isMetaReady } from './providers/meta'
import {
  dispatch,
  setGlobalProperties,
  trackToolInteraction,
  trackLearnPanelOpen,
  trackChallengeComplete,
  trackGuideToolClick,
  trackToolGuideClick,
  trackShareClick,
} from './index'

describe('analytics dispatcher', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setGlobalProperties({
      locale: 'en',
      page_path: '/en/fov-simulator',
      viewport_type: 'desktop',
      tool_slug: 'fov-simulator',
      tool_category: 'visualizer',
    })
  })

  it('dispatch enriches events with global properties', () => {
    dispatch('tool_interaction', { param_name: 'aperture', param_value: 'f/2.8', input_type: 'select' })
    expect(trackGA4).toHaveBeenCalledWith('tool_interaction', expect.objectContaining({
      param_name: 'aperture',
      locale: 'en',
      page_path: '/en/fov-simulator',
      tool_slug: 'fov-simulator',
    }))
  })

  it('GA4_EXCLUDED_EVENTS skip GA4', () => {
    dispatch('theme_toggle', { new_theme: 'dark' })
    expect(trackGA4).not.toHaveBeenCalled()
  })

  it('sends Meta-mapped events to Meta when the pixel is ready', () => {
    vi.mocked(isMetaReady).mockReturnValue(true)
    trackShareClick({ method: 'copy-link' })
    expect(trackMetaCustom).toHaveBeenCalledWith('ShareClick', expect.objectContaining({ method: 'copy-link' }))
    dispatch('page_view', { page_path: '/en', page_title: 'PhotoTools' })
    expect(trackMeta).toHaveBeenCalledWith('PageView', expect.objectContaining({ page_title: 'PhotoTools' }))
    vi.mocked(isMetaReady).mockReturnValue(false)
  })

  it('skips Meta when the pixel is not ready', () => {
    trackShareClick({ method: 'copy-link' })
    expect(trackMetaCustom).not.toHaveBeenCalled()
    expect(trackGA4).toHaveBeenCalledWith('share_click', expect.objectContaining({ method: 'copy-link' }))
  })

  it('trackToolInteraction calls dispatch with correct event', () => {
    trackToolInteraction({ param_name: 'aperture', param_value: 'f/2.8', input_type: 'select' })
    expect(trackGA4).toHaveBeenCalledWith('tool_interaction', expect.objectContaining({
      param_name: 'aperture',
    }))
  })

  it('trackLearnPanelOpen accepts empty or old-style args', () => {
    trackLearnPanelOpen({})
    expect(trackGA4).toHaveBeenCalledWith('learn_panel_open', expect.objectContaining({
      locale: 'en',
    }))
  })

  it('trackChallengeComplete handles old signature without attempt_number', () => {
    trackChallengeComplete({
      challenge_id: 'c1', difficulty: 'easy', correct: true,
    })
    expect(trackGA4).toHaveBeenCalledWith('challenge_complete', expect.objectContaining({
      challenge_id: 'c1',
      attempt_number: 1,
    }))
  })

  it('trackChallengeComplete passes attempt_number when provided', () => {
    trackChallengeComplete({
      challenge_id: 'c1', difficulty: 'easy', correct: true, attempt_number: 3,
    })
    expect(trackGA4).toHaveBeenCalledWith('challenge_complete', expect.objectContaining({
      attempt_number: 3,
    }))
  })

  it('trackGuideToolClick is excluded from GA4', () => {
    trackGuideToolClick({ guide_slug: 'astrophotography-basics', tool_slug: 'star-trail-calculator', source: 'related-rail' })
    expect(trackGA4).not.toHaveBeenCalled()
  })

  it('trackToolGuideClick is excluded from GA4', () => {
    trackToolGuideClick({ tool_slug: 'star-trail-calculator', guide_slug: 'astrophotography-basics' })
    expect(trackGA4).not.toHaveBeenCalled()
  })
})
