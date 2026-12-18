import { gameProfile } from './game-profile'
import type { SteamProfileSummary } from './steam-types'

export const getSteamProfile = gameProfile<SteamProfileSummary>(
  process.env.STEAM_API_URL,
)
