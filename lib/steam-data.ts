import { gameDetailsUrl, gamePreview, gameProfile } from './game-profile'
import type {
  SteamAchievementDetail,
  SteamGame,
  SteamProfileSummary,
} from './steam-types'

type ApiGame = Omit<SteamGame, 'detailsUrl' | 'detailsPreview'> & {
  achievementDetails?: { achievements: SteamAchievementDetail[] }
}

function selectAchievement(
  achievement: SteamAchievementDetail,
): SteamAchievementDetail {
  return {
    name: achievement.name,
    displayName: achievement.displayName,
    description: achievement.description,
    iconUrl: achievement.iconUrl,
    hidden: achievement.hidden,
    achieved: achievement.achieved,
    unlockTime: achievement.unlockTime,
    percent: achievement.percent,
  }
}

async function summarizeGame(game: ApiGame): Promise<SteamGame> {
  const achievements =
    game.achievementDetails?.achievements.map(selectAchievement)
  const detailsUrl = await gameDetailsUrl(
    'achievement-details',
    game.appId,
    achievements && { achievements },
  )
  return {
    appId: game.appId,
    completedAt: game.completedAt,
    name: game.name,
    iconUrl: game.iconUrl,
    playtimeMinutes: game.playtimeMinutes,
    earnedAchievements: game.earnedAchievements,
    totalAchievements: game.totalAchievements,
    detailsUrl,
    detailsPreview: gamePreview(achievements),
  }
}

export const getSteamProfile = gameProfile(
  process.env.STEAM_API_URL,
  async (
    profile: SteamProfileSummary<ApiGame>,
  ): Promise<SteamProfileSummary> => ({
    personaName: profile.personaName,
    avatarUrl: profile.avatarUrl,
    profileUrl: profile.profileUrl,
    totalAchievements: profile.totalAchievements,
    perfectGames: await Promise.all(profile.perfectGames.map(summarizeGame)),
  }),
)
