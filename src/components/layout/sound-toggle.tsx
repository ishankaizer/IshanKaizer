import { useSyncExternalStore } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { onSoundChange, setSound, soundIsOn } from '@/lib/sound'
import { cn } from '@/lib/utils'

export function SoundToggle({ className }: { className?: string }) {
  const on = useSyncExternalStore(onSoundChange, soundIsOn, () => false)
  const Icon = on ? Volume2 : VolumeX
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-label={on ? 'Turn sounds off' : 'Turn sounds on'}
      className={cn(
        'inline-grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink hover:text-paper',
        className,
      )}
    >
      <Icon className="size-4" />
    </button>
  )
}
