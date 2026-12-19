'use client'

import { Clock, Gamepad2 } from 'lucide-react'
import { GameAccount } from '@/components/gamer-profile/account'
import { GameListHeader } from '@/components/gamer-profile/game-list'
import { PlayingCard } from '@/components/gamer-profile/playing-card'
import { GameTotals } from '@/components/gamer-profile/totals'
import { usePresence } from '@/hooks/use-presence'
import { formatIsoDuration } from '@/lib/duration-utils'
import { resolvePlayingGame } from '@/lib/playstation-presence'
import type { Presence, ProfileSummary } from '@/lib/playstation-types'
import { usePlaystationStore } from '../playstation-store-provider'
import PlayStationTrophyCardList from './play-station-trophy-card-list'
import { TrophyIcon } from './trophy'

interface PlayStationTrophiesProps {
  profile: ProfileSummary
  apiUrl: string
}

export function PlayStationTrophies({
  profile,
  apiUrl,
}: PlayStationTrophiesProps) {
  const showPossibleSpoilerTrophies = usePlaystationStore(
    (state) => state.showPossibleSpoilerTrophies,
  )
  const setShowPossibleSpoilerTrophies = usePlaystationStore(
    (state) => state.setShowPossibleSpoilerTrophies,
  )

  const presence = usePresence<Presence>(apiUrl)
  const online = presence?.onlineStatus === 'online'
  const playing = resolvePlayingGame(presence)

  return (
    <>
      <GameAccount
        name={profile.onlineId}
        avatarUrl={profile.avatarUrl}
        online={online}
      />
      <TrophiesSummary profile={profile} />
      <div className="col-span-full min-w-0">
        {playing && (
          <PlayingCard
            title={playing.title}
            imageUrl={playing.imageUrl}
            meta={[
              { key: 'platform', icon: Gamepad2, text: playing.platform },
              {
                key: 'duration',
                icon: Clock,
                text: playing.playDuration
                  ? formatIsoDuration(playing.playDuration)
                  : null,
              },
            ]}
          />
        )}
        <GameListHeader
          title="白金游戏"
          switchId="show-possible-spoiler-trophies"
          label="显示可能剧透的奖杯"
          checked={showPossibleSpoilerTrophies}
          onCheckedChange={setShowPossibleSpoilerTrophies}
        />
        <PlayStationTrophyCardList games={profile.platinumGames ?? []} />
      </div>
    </>
  )
}

function TrophiesSummary({ profile }: { profile: ProfileSummary }) {
  const trophiesSummary = [
    {
      type: 'platinum',
      count: profile.platinumTrophies,
    },
    {
      type: 'gold',
      count: profile.goldTrophies,
    },
    {
      type: 'silver',
      count: profile.silverTrophies,
    },
    {
      type: 'bronze',
      count: profile.bronzeTrophies,
    },
  ] as const

  return (
    <GameTotals>
      {trophiesSummary.map((trophy) => (
        <TrophyIcon key={trophy.type} type={trophy.type} count={trophy.count} />
      ))}
    </GameTotals>
  )
}
