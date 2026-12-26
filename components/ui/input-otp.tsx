import { useContext } from 'react'
import { OTPInputContext } from 'input-otp'
import { cn } from '@/lib/tailwind-utils'

export { OTPInput as InputOTP } from 'input-otp'

export function InputOTPSlot({ index }: { index: number }) {
  const { char, isActive, hasFakeCaret } =
    useContext(OTPInputContext).slots[index]
  return (
    <span
      aria-hidden
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        'grid h-7 w-5 place-items-center rounded-[4px] bg-[color-mix(in_srgb,var(--line)_24%,transparent)] text-[15px] font-medium text-foreground tabular-nums',
        'data-[active=true]:bg-background data-[active=true]:ring-1 data-[active=true]:ring-link',
      )}
    >
      {char}
      {hasFakeCaret && (
        <span className="h-3.5 w-px bg-link motion-safe:animate-pulse" />
      )}
    </span>
  )
}
