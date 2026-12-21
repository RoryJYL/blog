'use client'

import { useId, useState } from 'react'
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
import { CheckDecagramIcon } from '@/components/icons'
import type { SteamAchievementDetail, SteamGame } from '@/lib/steam-types'
import { cn } from '@/lib/tailwind-utils'
import { useSteamStore } from '../steam-store-provider'

// 与头图 h-58.5 及标题 mt-58.5 保持一致
const HERO_HEIGHT = 234

interface SteamAchievementCardListProps {
  games: SteamGame[]
}

export default function SteamAchievementCardList({
  games,
}: SteamAchievementCardListProps) {
  const [active, setActive] = useState<SteamGame | null>(null)
  const id = useId()

  return (
    <>
      <AnimatePresence>
        {active && (
          <GameDialog
            key={active.appId}
            layoutId={`steam-card-${active.appId}-${id}`}
            title={active.name}
            onDismiss={() => setActive(null)}
          >
            <ListCard active={active} id={id} />
          </GameDialog>
        )}
      </AnimatePresence>
      <div data-game-list="steam" className={gameGridClass}>
        {games.map((game, index) => (
          <motion.button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={active === game}
            layoutId={`steam-card-${game.appId}-${id}`}
            key={`steam-card-${game.appId}-${id}`}
            data-game-id={game.appId}
            data-completed-at={game.completedAt ?? ''}
            data-earned={game.earnedAchievements}
            onClick={() => {
              loadGameDetails(game.detailsUrl, 'achievements')
              setActive(game)
            }}
            className={cn(gameCardClass, 'flex-col')}
          >
            <motion.span
              layoutId={`steam-image-${game.appId}-${id}`}
              className="aspect-460/215 w-full"
            >
              <img
                src={game.iconUrl}
                loading={index < 3 ? 'eager' : 'lazy'}
                alt=""
                className="size-full object-cover"
              />
            </motion.span>
            <span className="flex w-full flex-col gap-2 p-4 max-359:p-3">
              <motion.span
                layout="position"
                layoutId={`steam-title-${game.appId}-${id}`}
                className={gameTitleClass}
              >
                {game.name}
              </motion.span>
              <span className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                <span className="flex items-center gap-1.5 font-medium text-copy">
                  <CheckDecagramIcon className="size-4 text-link" />
                  {game.earnedAchievements}/{game.totalAchievements} 成就
                </span>
                <span className="text-muted-foreground">
                  {game.completedAt?.split('T')[0] ?? '全成就时间未知'} ·{' '}
                  {formatPlaytime(game.playtimeMinutes)}
                </span>
              </span>
            </span>
          </motion.button>
        ))}
      </div>
    </>
  )
}

function ListCard({ active, id }: { active: SteamGame; id: string }) {
  const showSpoilers = useSteamStore(
    (state) => state.showPossibleSpoilerAchievements,
  )

  return (
    <>
      <motion.div
        layoutId={`steam-image-${active.appId}-${id}`}
        className="absolute top-0 left-0 right-0"
      >
        <img
          width={460}
          height={234}
          src={active.iconUrl}
          alt={active.name}
          className="w-full h-58.5 rounded-tr-lg rounded-tl-lg object-cover"
        />
      </motion.div>

      <GameDetails heroHeight={HERO_HEIGHT}>
        {/* 宽卡片的封面可能比弹窗更高，标题与列表一起移动，避免互相遮挡。 */}
        <motion.div
          layout="position"
          layoutId={`steam-title-${active.appId}-${id}`}
          className="mt-58.5"
        >
          <div
            className={cn(
              'sticky top-0 z-10 bg-secondary pb-4 pr-7',
              'flex flex-col gap-y-1',
              'pt-[calc(10px*var(--hero-progress))]',
            )}
          >
            <div className="font-bold text-lg">{active.name}</div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium tabular-nums text-foreground">
                {active.earnedAchievements}/{active.totalAchievements}
              </span>
              <span>成就</span>
            </div>
          </div>
          <DetailList
            url={active.detailsUrl}
            field="achievements"
            preview={active.detailsPreview}
            showSpoilers={showSpoilers}
          >
            {renderAchievement}
          </DetailList>
        </motion.div>
      </GameDetails>
    </>
  )
}

function renderAchievement(
  achievement: SteamAchievementDetail,
  loading: 'eager' | 'lazy',
) {
  return (
    <DetailItem
      key={achievement.name}
      title={achievement.displayName}
      description={achievement.description}
      iconUrl={achievement.iconUrl}
      date={achievement.unlockTime}
      loading={loading}
    >
      <div className="my-auto flex shrink-0 flex-col items-end justify-between tabular-nums">
        <div className="text-xs text-muted-foreground">全球达成率</div>
        <div className="text-sm">{achievement.percent.toFixed(1)}%</div>
      </div>
    </DetailItem>
  )
}

function formatPlaytime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} 分钟`
  }
  const hours = Math.round(minutes / 60)
  if (hours < 1000) {
    return `${hours} 小时`
  }
  return `${(hours / 1000).toFixed(1)}k 小时`
}
