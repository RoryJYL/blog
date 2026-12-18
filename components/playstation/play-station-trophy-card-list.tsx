'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useScroll,
  useTransform,
} from 'motion/react'
import { CloseCircleIcon } from '@/components/icons'
import { useOutsideClick } from '@/hooks/use-outside-click'
import type { Game, TrophyDetail } from '@/lib/playstation-types'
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
  const [active, setActive] = useState<(typeof games)[number] | boolean | null>(
    null,
  )
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setActive(false)
      }
    }

    if (active && typeof active === 'object') {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'auto'
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  useOutsideClick(ref, () => setActive(null))

  return (
    <>
      <AnimatePresence>
        {active && typeof active === 'object' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 h-full w-full z-10"
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {active && typeof active === 'object' ? (
          <div className="fixed inset-0 grid place-items-center z-100">
            <motion.div
              layoutId={`card-${active.npCommunicationId}-${id}`}
              ref={ref}
              className="relative w-[95%] max-w-125 h-[85%] md:h-[90%] flex flex-col rounded-xl overflow-hidden bg-secondary"
            >
              <motion.button
                key={`button-${active.npCommunicationId}-${id}`}
                layout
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
                className="flex absolute top-2 right-2 items-center justify-center h-6 w-6 z-100 cursor-pointer"
                onClick={() => setActive(null)}
              >
                <CloseCircleIcon className="h-full w-full" />
              </motion.button>
              <ListCard active={active} id={id} />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
      <div
        data-game-list="playstation"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {games.map((game) => (
          <motion.div
            layoutId={`card-${game.npCommunicationId}-${id}`}
            key={`card-${game.npCommunicationId}-${id}`}
            data-game-id={game.npCommunicationId}
            data-completed-at={game.completedAt ?? ''}
            data-earned={Object.values(game.earnedTrophies).reduce(
              (total, n) => total + n,
              0,
            )}
            onClick={() => setActive(game)}
            className="flex gap-2 border rounded-md p-4 items-center cursor-pointer"
          >
            <motion.div
              layoutId={`image-${game.npCommunicationId}-${id}`}
              className="w-20 h-20 relative shrink-0 overflow-hidden rounded"
            >
              {game.platform !== 'PS5' && (
                <img
                  src={game.iconUrl}
                  alt={game.title}
                  className="absolute inset-0 h-full w-full object-cover blur-sm"
                />
              )}
              <img
                src={game.iconUrl}
                alt={game.title}
                className="absolute inset-0 h-full w-full object-contain"
              />
              <PlatformIcon
                platform={game.platform}
                className="absolute bottom-0 left-0 right-0 w-full h-3.5 bg-foreground/80 text-background flex items-center justify-center"
              />
            </motion.div>
            <div className="flex flex-col justify-between h-full overflow-hidden">
              <div>
                <motion.div
                  layoutId={`title-${game.npCommunicationId}-${id}`}
                  className="font-medium"
                >
                  {game.title}
                </motion.div>
                <motion.div
                  layoutId={`trophies-${game.npCommunicationId}-${id}`}
                  className="flex flex-wrap items-center gap-x-2 gap-y-1"
                >
                  {showTrophies.map((trophy) => (
                    <TrophyIcon
                      key={trophy}
                      type={trophy}
                      count={game.earnedTrophies[trophy]}
                    />
                  ))}
                </motion.div>
              </div>
              <div className="text-sm text-muted-foreground">
                {game.completedAt?.split('T')[0] ?? '白金时间未知'}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </>
  )
}

function ListCard({ active, id }: { active: Game; id: string }) {
  const scrollContainer = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll({ container: scrollContainer })
  // 遮罩终点必须落在头图底部，不能用卡片高度的百分比，否则大屏下头图下方会半透明
  const stop = useTransform(scrollY, [0, HERO_HEIGHT], [HERO_HEIGHT, 0])
  const bg = useMotionTemplate`
    linear-gradient(transparent, var(--color-secondary) ${stop}px)
  `
  const paddingTop = useTransform(scrollY, [0, HERO_HEIGHT], [0, 16])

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

      <motion.div
        ref={scrollContainer}
        className="px-4 pb-4 relative overflow-auto"
        style={{ background: bg }}
      >
        <motion.div
          className="sticky top-0 mt-72 bg-secondary pb-4 flex flex-col gap-y-1 z-10"
          style={{ paddingTop: paddingTop }}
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
      </motion.div>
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
    <div className="flex gap-4 w-full">
      <img
        src={trophy.trophyIconUrl}
        alt={trophy.trophyName}
        width={200}
        height={200}
        className="w-20 h-20 rounded object-cover"
      />
      <div className="flex flex-col justify-between flex-1">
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
        className="object-contain my-auto w-12 h-12"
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
