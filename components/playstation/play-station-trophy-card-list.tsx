'use client'

import { memo, useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DetailItem } from '@/components/gamer-profile/detail-item'
import {
  DetailList,
  loadGameDetails,
} from '@/components/gamer-profile/detail-list'
import { GameDetails, GameDialog } from '@/components/gamer-profile/details'
import {
  gameCardClass,
  gameGridClass,
  gameTitleClass,
} from '@/components/gamer-profile/game-list'
import type { Game, TrophyDetail } from '@/lib/playstation-types'
import { cn } from '@/lib/tailwind-utils'
import { usePlaystationStore } from '../playstation-store-provider'
import { PlatformIcon } from './platform-icon'
import { TrophyIcon } from './trophy'

const showTrophies = ['platinum', 'gold', 'silver', 'bronze'] as const

// 与头图 h-72 及标题 mt-72 保持一致
const HERO_HEIGHT = 288

interface PlayStationTrophyCardListProps {
  games: Game[]
}

export default function PlayStationTrophyCardList({
  games,
}: PlayStationTrophyCardListProps) {
  const [active, setActive] = useState<Game | null>(null)
  const id = useId()

  return (
    <>
      <AnimatePresence>
        {active && (
          <GameDialog
            key={active.npCommunicationId}
            layoutId={`card-${active.npCommunicationId}-${id}`}
            title={active.title}
            onDismiss={() => setActive(null)}
          >
            <ListCard active={active} id={id} />
          </GameDialog>
        )}
      </AnimatePresence>
      <div data-game-list="playstation" className={gameGridClass}>
        {games.map((game, index) => (
          <TrophyCard
            key={game.npCommunicationId}
            game={game}
            id={id}
            active={active === game}
            loading={index < 3 ? 'eager' : 'lazy'}
            onOpen={setActive}
          />
        ))}
      </div>
    </>
  )
}

type TrophyCardProps = {
  game: Game
  id: string
  active: boolean
  loading: 'eager' | 'lazy'
  onOpen: (game: Game) => void
}

// 只让选中的卡片参与开合时的布局测量。
const TrophyCard = memo(function TrophyCard({
  game,
  id,
  active,
  loading,
  onOpen,
}: TrophyCardProps) {
  return (
    <motion.button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={active}
      layoutId={`card-${game.npCommunicationId}-${id}`}
      data-game-id={game.npCommunicationId}
      data-completed-at={game.completedAt ?? ''}
      data-earned={Object.values(game.earnedTrophies).reduce(
        (total, n) => total + n,
        0,
      )}
      onClick={() => {
        loadGameDetails(game.detailsUrl, 'trophies')
        onOpen(game)
      }}
      className={cn(
        gameCardClass,
        '@container items-center gap-3.5 p-4 max-560:gap-3 max-560:p-3',
      )}
    >
      <motion.span
        layoutId={`image-${game.npCommunicationId}-${id}`}
        className={cn(
          'relative size-[min(26cqi,5.5rem)] shrink-0',
          'overflow-hidden rounded-md',
        )}
      >
        <GameCover game={game} loading={loading} />
        <PlatformIcon
          platform={game.platform}
          className={cn(
            'absolute inset-x-0 bottom-0 flex h-4 w-full justify-center',
            'bg-black/75 text-white',
          )}
        />
      </motion.span>
      <span className="flex min-w-0 flex-col gap-1.5">
        <motion.span
          layoutId={`title-${game.npCommunicationId}-${id}`}
          className={cn(gameTitleClass, '@max-[18rem]:text-[16px]')}
        >
          {game.title}
        </motion.span>
        <motion.span
          layoutId={`trophies-${game.npCommunicationId}-${id}`}
          className={cn(
            'flex flex-wrap items-center gap-x-2.5 gap-y-1',
            'text-[15px] text-copy tabular-nums',
            '@max-[18rem]:gap-x-1.5 @max-[18rem]:text-sm',
          )}
        >
          <TrophyCounts counts={game.earnedTrophies} />
        </motion.span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {game.completedAt?.split('T')[0] ?? '白金时间未知'}
        </span>
      </span>
    </motion.button>
  )
})

function TrophyCounts({ counts }: { counts: Game['earnedTrophies'] }) {
  return showTrophies.map((type) => (
    <TrophyIcon key={type} type={type} count={counts[type]} />
  ))
}

// 卡片最大 88px。只向支持缩放的图片服务请求两倍尺寸的封面。
function thumbnailUrl(iconUrl: string) {
  if (!iconUrl.startsWith('https://image.api.playstation.com/')) return iconUrl
  const url = new URL(iconUrl)
  url.searchParams.set('w', '176')
  url.searchParams.set('h', '176')
  return url.href
}

function GameCover({
  game,
  loading,
}: {
  game: Game
  loading: 'lazy' | 'eager'
}) {
  const { iconUrl, platform } = game
  const [failed, setFailed] = useState(false)
  const src = failed ? iconUrl : thumbnailUrl(iconUrl)
  const image = {
    src,
    loading,
    onError: src === iconUrl ? undefined : () => setFailed(true),
  }
  return (
    <>
      {platform !== 'PS5' && (
        <img
          {...image}
          alt=""
          className="absolute inset-0 size-full object-cover blur-sm"
        />
      )}
      <img
        {...image}
        alt=""
        className="absolute inset-0 size-full object-contain"
      />
    </>
  )
}

function ListCard({ active, id }: { active: Game; id: string }) {
  const showSpoilers = usePlaystationStore(
    (state) => state.showPossibleSpoilerTrophies,
  )

  return (
    <>
      <motion.div
        layoutId={`image-${active.npCommunicationId}-${id}`}
        className="absolute top-0 left-0 right-0"
      >
        <img
          width={200}
          height={200}
          src={active.iconUrl}
          alt={active.title}
          style={{ backgroundImage: `url("${thumbnailUrl(active.iconUrl)}")` }}
          className="w-full h-72 rounded-tr-lg rounded-tl-lg bg-cover bg-center object-cover"
        />
      </motion.div>

      <GameDetails heroHeight={HERO_HEIGHT}>
        <motion.div
          className={cn(
            'sticky top-0 z-10 mt-72',
            'bg-secondary pb-4 pr-7',
            'flex flex-col gap-y-1',
            'pt-[calc(16px*var(--hero-progress))]',
          )}
        >
          <motion.div
            layoutId={`title-${active.npCommunicationId}-${id}`}
            className="font-bold text-lg"
          >
            {active.title}
          </motion.div>
          <motion.div
            layoutId={`trophies-${active.npCommunicationId}-${id}`}
            className="flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <TrophyCounts counts={active.earnedTrophies} />
          </motion.div>
        </motion.div>
        <DetailList
          url={active.detailsUrl}
          field="trophies"
          preview={active.detailsPreview}
          showSpoilers={showSpoilers}
        >
          {renderTrophy}
        </DetailList>
      </GameDetails>
    </>
  )
}

function renderTrophy(trophy: TrophyDetail, loading: 'eager' | 'lazy') {
  return (
    <DetailItem
      key={trophy.trophyId}
      title={trophy.trophyName}
      description={trophy.trophyDetail}
      iconUrl={trophy.trophyIconUrl}
      date={trophy.earnedDateTime}
      loading={loading}
    >
      <img
        src={`https://ab84760.webp.li/play-station/${trophy.trophyType}.png`}
        alt={trophy.trophyType}
        width={100}
        height={100}
        className="object-contain my-auto size-8 sm:size-12 shrink-0"
      />
    </DetailItem>
  )
}
