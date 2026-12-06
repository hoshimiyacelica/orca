import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import {
  ProviderMonochromeIcon,
  resolveModelVendorGlyph
} from '@/components/icons/ModelProviderIcon'
import { isTuiAgent } from '@shared/agent-launch/catalog/tui-agent-config'
import { cn } from '@/lib/class-names'
import { COMPOSER_PILL_CHIP_CLASSES } from '@/components/native-chat/composer/controls/composer-pill-chip'

export function NativeChatSessionOptionPickerTrigger({
  triggerRef,
  ...props
}: {
  agent?: string | null
  modelId?: string | null
  agentLabel?: string | null
  modelLabel: string
  optionsLabel: string
  accessibleName: string
  tooltipLabel: string
  pendingSwitchHint?: string | null
  disabled: boolean
  disabledReason: string | null
  dispatched: boolean
  triggerRef: React.Ref<HTMLButtonElement>
  onKeyDown: React.KeyboardEventHandler<HTMLButtonElement>
}): React.JSX.Element {
  const t = useTranslate()
  const showAgentSuffix = Boolean(props.agentLabel && props.agentLabel !== props.modelLabel)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="ghost"
            size="xs"
            aria-label={props.accessibleName}
            aria-disabled={props.disabled || undefined}
            className={cn(COMPOSER_PILL_CHIP_CLASSES, 'max-w-72')}
            onClick={(event) => {
              if (props.disabled) {
                event.preventDefault()
              }
            }}
            onKeyDown={(event) => {
              if (props.disabled) {
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
                  event.preventDefault()
                }
                return
              }
              props.onKeyDown(event)
            }}
          >
            <span data-composer-label className="flex min-w-0 items-center gap-1.5">
              <ProviderMonochromeIcon
                glyph={resolveModelVendorGlyph(
                  props.agent && isTuiAgent(props.agent) ? props.agent : null,
                  props.modelId
                )}
                size={12}
              />
              <span className="truncate">{props.modelLabel}</span>
              {showAgentSuffix ? (
                <span className="shrink-0 text-foreground-quaternary">{props.agentLabel}</span>
              ) : null}
              {props.optionsLabel ? (
                <span className="shrink-0 text-foreground-quaternary">{props.optionsLabel}</span>
              ) : null}
              <ChevronDown className="size-2.5 shrink-0 text-foreground-quaternary" />
            </span>
            <SlidersHorizontal data-composer-compact-icon className="hidden size-3.5" />
          </Button>
        </PopoverTrigger>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        <div className="space-y-0.5">
          <div className="line-clamp-2 max-w-64 break-words">{props.tooltipLabel}</div>
          {props.pendingSwitchHint ? <div>{props.pendingSwitchHint}</div> : null}
          {props.disabledReason ? <div>{props.disabledReason}</div> : null}
          {props.dispatched ? (
            <div>
              {t(
                'components.native-chat.composer.sentNotConfirmed',
                'Sent to the agent — not confirmed'
              )}
            </div>
          ) : null}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}
