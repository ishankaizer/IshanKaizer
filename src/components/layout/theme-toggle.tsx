import { Moon, Sun } from 'lucide-react'
import { sound } from '@/lib/sound'
import { useTheme } from '@/components/theme/theme-context'
import { cn } from '@/lib/utils'

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      onClick={() => {
        sound('click')
        toggle()
      }}
      aria-label={`Switch to ${next} theme`}
      className={cn(
        'inline-grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink hover:text-paper',
        className,
      )}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </button>
  )
}
