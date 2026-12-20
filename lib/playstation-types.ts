export interface TrophyCount {
  bronze: number
  silver: number
  gold: number
  platinum: number
}

export type Platform = 'PS5' | 'PS4' | 'PS3' | string

export interface Game {
  title: string
  iconUrl: string
  earnedDate: string
  completedAt?: string | null
  earnedTrophies: TrophyCount
  platform: Platform
  progress: number
  npCommunicationId: string
  trophyDetails?: {
    trophies: TrophyDetail[]
    updatedAt: string
  }
}

export interface ProfileSummary {
  onlineId: string
  avatarUrl: string
  totalTrophies: number
  bronzeTrophies: number
  silverTrophies: number
  goldTrophies: number
  platinumTrophies: number
  platinumGames: Game[]
}

export type TrophyType = 'platinum' | 'gold' | 'silver' | 'bronze'

export interface PlayingGame {
  title: string
  imageUrl: string | null
  platform: Platform | null
  /** 当前版本的 ISO 8601 游玩时长，无法确认版本时为空 */
  playDuration: string | null
}

export interface Presence {
  onlineStatus: 'online' | 'offline'
  game: PlayingGame | null
}

export interface TrophyDetail {
  trophyId: number
  trophyHidden: boolean
  trophyType: TrophyType
  trophyName: string
  trophyDetail: string
  trophyIconUrl: string
  trophyGroupId: string
  earned?: boolean
  earnedDateTime?: string
  trophyRare: number
  trophyEarnedRate: string
}
