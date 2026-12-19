'use client'

import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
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
            layoutId={`card-${active.npCommunicationId}-${id}`}
            title={active.title}
            onDismiss={() => setActive(null)}
          >
            <ListCard active={active} id={id} />
          </GameDialog>
        )}
      </AnimatePresence>
      <div data-game-list="playstation" className={gameGridClass}>
        {games.map((game) => (
          <motion.button
            type="button"
            aria-haspopup="dialog"
            layoutId={`card-${game.npCommunicationId}-${id}`}
            key={`card-${game.npCommunicationId}-${id}`}
            data-game-id={game.npCommunicationId}
            data-completed-at={game.completedAt ?? ''}
            data-earned={Object.values(game.earnedTrophies).reduce(
              (total, n) => total + n,
              0,
            )}
            onClick={() => setActive(game)}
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
              {game.platform !== 'PS5' && (
                <img
                  src={game.iconUrl}
                  alt=""
                  className="absolute inset-0 size-full object-cover blur-sm"
                />
              )}
              <img
                src={game.iconUrl}
                alt=""
                className="absolute inset-0 size-full object-contain"
              />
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
                {showTrophies.map((trophy) => (
                  <TrophyIcon
                    key={trophy}
                    type={trophy}
                    count={game.earnedTrophies[trophy]}
                  />
                ))}
              </motion.span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {game.completedAt?.split('T')[0] ?? '白金时间未知'}
              </span>
            </span>
          </motion.button>
        ))}
      </div>
    </>
  )
}

function ListCard({ active, id }: { active: Game; id: string }) {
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
          className="w-full h-72 rounded-tr-lg rounded-tl-lg object-cover"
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
            {showTrophies.map((trophy) => (
              <TrophyIcon
                key={trophy}
                type={trophy}
                count={active.earnedTrophies[trophy]}
              />
            ))}
          </motion.div>
        </motion.div>
        <motion.div
          layout
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="h-fit pb-2 flex flex-col items-start gap-4 overflow-auto"
        >
          {active.trophyDetails?.trophies.map((trophy) => (
            <TrophyItem key={trophy.trophyId} trophy={trophy} />
          )) ?? (
            <div className="text-sm text-muted-foreground py-4">
              奖杯详情暂不可用。
            </div>
          )}
        </motion.div>
      </GameDetails>
    </>
  )
}

function TrophyItem({ trophy }: { trophy: TrophyDetail }) {
  const showPossibleSpoilerTrophies = usePlaystationStore(
    (state) => state.showPossibleSpoilerTrophies,
  )

  if (!trophy.earned || !trophy.earnedDateTime) {
    return null
  }

  if (!showPossibleSpoilerTrophies && trophy.trophyHidden) {
    return null
  }

  return (
    <div className="flex w-full gap-3 sm:gap-4">
      <img
        src={trophy.trophyIconUrl}
        alt={trophy.trophyName}
        width={200}
        height={200}
        className="size-12 sm:size-20 shrink-0 rounded object-cover"
      />
      <div className="flex min-w-0 flex-col justify-between flex-1">
        <div className="flex flex-col">
          <div className="font-medium">{trophy.trophyName}</div>
          <div className="text-sm text-muted-foreground">
            {trophy.trophyDetail}
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          {trophy.earnedDateTime.split('T')[0]}
        </div>
      </div>
      <img
        src={`https://ab84760.webp.li/play-station/${trophy.trophyType}.png`}
        alt={trophy.trophyType}
        width={100}
        height={100}
        className="object-contain my-auto size-8 sm:size-12 shrink-0"
      />
    </div>
  )
}

export const CloseIcon = () => {
  return (
    <motion.svg
      initial={{
        opacity: 0,
      }}
      animate={{
        opacity: 1,
      }}
      exit={{
        opacity: 0,
        transition: {
          duration: 0.05,
        },
      }}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-black"
    >
      <title>Close</title>
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </motion.svg>
  )
}
