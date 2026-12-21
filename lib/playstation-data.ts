import { gameDetailsUrl, gamePreview, gameProfile } from './game-profile'
import type { Game, ProfileSummary, TrophyDetail } from './playstation-types'

type ApiGame = Omit<Game, 'detailsUrl' | 'detailsPreview'> & {
  trophyDetails?: { trophies: TrophyDetail[] }
}

function selectTrophy(trophy: TrophyDetail): TrophyDetail {
  return {
    trophyId: trophy.trophyId,
    trophyHidden: trophy.trophyHidden,
    trophyType: trophy.trophyType,
    trophyName: trophy.trophyName,
    trophyDetail: trophy.trophyDetail,
    trophyIconUrl: trophy.trophyIconUrl,
    earned: trophy.earned,
    earnedDateTime: trophy.earnedDateTime,
  }
}

async function summarizeGame(game: ApiGame): Promise<Game> {
  const { bronze, silver, gold, platinum } = game.earnedTrophies
  const trophies = game.trophyDetails?.trophies.map(selectTrophy)
  const detailsUrl = await gameDetailsUrl(
    'trophy-details',
    game.npCommunicationId,
    trophies && { trophies },
  )
  return {
    title: game.title,
    iconUrl: game.iconUrl,
    earnedTrophies: { bronze, silver, gold, platinum },
    platform: game.platform,
    npCommunicationId: game.npCommunicationId,
    completedAt: game.completedAt,
    detailsUrl,
    detailsPreview: gamePreview(trophies),
  }
}

export const getPlayStationProfile = gameProfile(
  process.env.PSN_API_URL,
  async (profile: ProfileSummary<ApiGame>): Promise<ProfileSummary> => ({
    onlineId: profile.onlineId,
    avatarUrl: profile.avatarUrl,
    bronzeTrophies: profile.bronzeTrophies,
    silverTrophies: profile.silverTrophies,
    goldTrophies: profile.goldTrophies,
    platinumTrophies: profile.platinumTrophies,
    platinumGames: await Promise.all(
      (profile.platinumGames ?? []).map(summarizeGame),
    ),
  }),
)
