'use client'

import { Clock } from 'lucide-react'
import { GameAccount } from '@/components/gamer-profile/account'
import { GameListHeader } from '@/components/gamer-profile/game-list'
import { PlayingCard } from '@/components/gamer-profile/playing-card'
import { GameTotals } from '@/components/gamer-profile/totals'
import { usePresence } from '@/hooks/use-presence'
import { formatPlaytimeMinutes } from '@/lib/duration-utils'
import { resolvePlayingGame } from '@/lib/steam-presence'
import type { SteamPresence, SteamProfileSummary } from '@/lib/steam-types'
import { cn } from '@/lib/tailwind-utils'
import { useSteamStore } from '../steam-store-provider'
import { AchievementSummaryIcon, PerfectGamesIcon } from './achievement'
import SteamAchievementCardList from './steam-achievement-card-list'

interface SteamAchievementsProps {
  profile: SteamProfileSummary
  apiUrl: string
}

export function SteamAchievements({ profile, apiUrl }: SteamAchievementsProps) {
  const showPossibleSpoilerAchievements = useSteamStore(
    (state) => state.showPossibleSpoilerAchievements,
  )
  const setShowPossibleSpoilerAchievements = useSteamStore(
    (state) => state.setShowPossibleSpoilerAchievements,
  )

  const presence = usePresence<SteamPresence>(apiUrl)
  const online = presence?.onlineStatus === 'online'
  const playing = resolvePlayingGame(presence)

  return (
    <>
      <div
        className={cn(
          'contents max-560:[grid-row:account-start/totals-end]',
          'max-560:flex max-560:flex-wrap max-560:items-center',
          'max-560:justify-between max-560:gap-x-5 max-560:*:mb-2',
        )}
      >
        <GameAccount
          name={profile.personaName}
          avatarUrl={profile.avatarUrl}
          online={online}
          profileUrl={profile.profileUrl}
        />
        <AchievementsSummary profile={profile} />
      </div>
      <div className="col-span-full min-w-0">
        {playing && (
          <PlayingCard
            title={playing.title}
            imageUrl={playing.imageUrl}
            meta={[
              {
                key: 'duration',
                icon: Clock,
                text:
                  playing.playtimeMinutes === null
                    ? null
                    : formatPlaytimeMinutes(playing.playtimeMinutes),
              },
            ]}
          />
        )}
        <GameListHeader
          title="全成就游戏"
          switchId="show-possible-spoiler-achievements"
          label="显示可能剧透的成就"
          checked={showPossibleSpoilerAchievements}
          onCheckedChange={setShowPossibleSpoilerAchievements}
        />
        <SteamAchievementCardList games={profile.perfectGames} />
      </div>
    </>
  )
}

function AchievementsSummary({ profile }: { profile: SteamProfileSummary }) {
  return (
    <GameTotals>
      <AchievementSummaryIcon count={profile.totalAchievements} />
      <PerfectGamesIcon count={profile.perfectGames.length} />
    </GameTotals>
  )
}
