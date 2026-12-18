import { gameProfile } from './game-profile'
import type { ProfileSummary } from './playstation-types'

export const getPlayStationProfile = gameProfile<ProfileSummary>(
  process.env.PSN_API_URL,
)
