import type { GamePreview } from './game-profile'

export interface SteamAchievementDetail {
  name: string
  displayName: string
  description: string
  iconUrl: string
  hidden: boolean
  achieved: boolean
  unlockTime: string
  percent: number
}

export interface SteamGame {
  appId: number
  name: string
  iconUrl: string
  playtimeMinutes: number
  completedAt?: string | null
  earnedAchievements: number
  totalAchievements: number
  detailsUrl: string | null
  detailsPreview?: GamePreview<SteamAchievementDetail>
}

export interface SteamProfileSummary<T = SteamGame> {
  personaName: string
  avatarUrl: string
  profileUrl: string
  totalAchievements: number
  perfectGames: T[]
}

export interface SteamPlayingGame {
  title: string
  imageUrl: string | null
  playtimeMinutes: number | null
}

export interface SteamPresence {
  onlineStatus: 'online' | 'offline'
  game: SteamPlayingGame | null
}
