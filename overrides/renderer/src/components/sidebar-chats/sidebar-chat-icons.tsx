import React from 'react'
import { cn } from '@/lib/class-names'
import type { AgentType } from '@shared/agent-status/contracts/agent-status-types'
import { agentTypeToIconAgent } from '@shared/agent-status/presentation/agent-type-icon-agent'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'

const CLAUDE_MARK_PATH =
  'm50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z'

const OPENAI_MARK_PATH =
  'M252.794 108.802C289.191 99.0484 326.265 110.305 351.148 135.135C385.113 126.072 422.85 134.862 449.492 161.505C476.136 188.149 484.925 225.888 475.862 259.85V259.854C500.696 284.735 511.95 321.81 502.198 358.207C492.447 394.602 464.161 421.084 430.215 430.217C421.083 464.162 394.603 492.448 358.206 502.199C321.812 511.951 284.734 500.693 259.852 475.864C225.887 484.927 188.15 476.137 161.507 449.495C134.864 422.851 126.073 385.111 135.136 351.149C110.304 326.266 99.0496 289.192 108.801 252.795C118.552 216.4 146.84 189.918 180.784 180.785C189.917 146.841 216.396 118.553 252.794 108.802ZM374.292 407.145C374.292 411.271 372.092 415.086 368.517 417.148L283.723 466.102C302.487 480.585 327.555 486.459 352.217 479.852C386.997 470.532 410.068 439.312 410.555 405.006V317.717C410.555 315.08 409.125 312.621 406.843 311.303L374.292 292.509V407.145ZM251.868 415.897C248.296 417.959 243.893 417.959 240.317 415.897L155.526 366.942C152.366 390.436 159.811 415.08 177.866 433.136H177.863C203.325 458.594 241.896 462.962 271.85 446.232L347.449 402.586C349.735 401.268 351.148 398.8 351.148 396.163V358.579L251.868 415.897ZM368.602 220.628C366.319 219.309 363.474 219.318 361.191 220.637L328.641 239.431L427.921 296.749C431.496 298.811 433.697 302.627 433.697 306.752V404.661C455.622 395.654 473.244 376.881 479.851 352.218C489.169 317.442 473.668 281.85 444.201 264.274L368.602 220.628ZM177.303 206.34C155.377 215.348 137.756 234.122 131.148 258.783C121.832 293.561 137.331 329.153 166.799 346.727L242.398 390.373C244.68 391.692 247.525 391.684 249.807 390.366L282.357 371.572L183.078 314.253C179.504 312.189 177.303 308.375 177.303 304.251V206.34ZM259.849 279.145V331.858L305.5 358.213L351.15 331.858V279.145L305.5 252.789L259.849 279.145ZM327.276 144.9C308.512 130.418 283.445 124.543 258.782 131.15C224.002 140.471 200.931 171.691 200.445 205.995V293.286C200.445 295.923 201.875 298.381 204.158 299.7L236.707 318.493V203.856C236.707 199.731 238.909 195.916 242.483 193.853L327.276 144.9ZM433.137 177.867C407.675 152.407 369.103 148.038 339.149 164.769L263.55 208.415C261.265 209.734 259.852 212.202 259.852 214.838V252.423L359.132 195.105C362.703 193.041 367.108 193.041 370.682 195.105L455.473 244.06C458.635 220.567 451.189 195.922 433.135 177.867H433.137Z'

type IconProps = Readonly<{ className?: string }>

function LucideSvg({
  className,
  strokeWidth = 2,
  children
}: IconProps & Readonly<{ strokeWidth?: number; children: React.ReactNode }>): React.JSX.Element {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  )
}

function LineSvg({
  className,
  children
}: IconProps & Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </svg>
  )
}

export function ApprovalStatusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className}>
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="M9.1 9a3 3 0 0 1 5.82 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </LucideSvg>
  )
}

export function DoneStatusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </LucideSvg>
  )
}

export function InputStatusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className}>
      <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </LucideSvg>
  )
}

export function FailedStatusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </LucideSvg>
  )
}

export function RunningStatusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className}>
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </LucideSvg>
  )
}

export function PullRequestIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <circle cx="6" cy="6.25" r="2.25" />
      <circle cx="6" cy="17.75" r="2.25" />
      <circle cx="18" cy="17.75" r="2.25" />
      <path d="M6 8.5v7M18 15.5V9a2 2 0 0 0-2-2h-3M15 4l-2.5 3L15 10" />
    </LucideSvg>
  )
}

export function ClockIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </LucideSvg>
  )
}

export function NewChatIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.5}>
      <path d="M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12c0 1.6.38 3.11 1.04 4.45.18.36.24.77.13 1.15l-.6 2.23a1.3 1.3 0 0 0 1.6 1.6l2.23-.6c.38-.11.79-.05 1.15.13A9.96 9.96 0 0 0 12 22Z" />
      <path d="M12 8.5v7M8.5 12h7" />
    </LucideSvg>
  )
}

export function SearchIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 4.5 4.5" />
    </LucideSvg>
  )
}

export function BellIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LineSvg className={className}>
      <path d="M18.75 9.71v-.705C18.75 5.136 15.726 2 12 2S5.25 5.136 5.25 9.005v.705a4.4 4.4 0 0 1-.692 2.375L3.45 13.81c-1.011 1.574-.239 3.716 1.52 4.214a25.8 25.8 0 0 0 14.06 0c1.759-.498 2.531-2.64 1.52-4.214l-1.108-1.725a4.4 4.4 0 0 1-.692-2.375Z" />
      <path d="M7.5 19c.655 1.748 2.422 3 4.5 3s3.845-1.252 4.5-3" />
    </LineSvg>
  )
}

export function PlusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <path d="M12 5v14M5 12h14" />
    </LucideSvg>
  )
}

export function ChevronIcon({ className }: IconProps): React.JSX.Element {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M9 5L15 12L9 19"
      />
    </svg>
  )
}

export function FolderIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <path d="M3 7a3 3 0 0 1 3-3h2.6a2 2 0 0 1 1.6.8L12 7h6a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" />
    </LucideSvg>
  )
}

export function BranchIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <path d="M6 8.5v7M6 12h10a2 2 0 0 0 2-2V8.5" />
      <circle cx="6" cy="6.25" r="2.25" />
      <circle cx="6" cy="17.75" r="2.25" />
      <circle cx="18" cy="6.25" r="2.25" />
    </LucideSvg>
  )
}

export function WorktreeIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.75}>
      <path d="M6 8.5v7M8.25 6.25H16a2 2 0 0 1 2 2v7.25" />
      <circle cx="6" cy="6.25" r="2.25" />
      <circle cx="6" cy="17.75" r="2.25" />
      <circle cx="18" cy="17.75" r="2.25" />
    </LucideSvg>
  )
}

export function CheckCircleIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LucideSvg className={className} strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="m8.5 12.5 2.5 2.5 5-5.5" />
    </LucideSvg>
  )
}

export function RestartIcon({ className }: IconProps): React.JSX.Element {
  return (
    <LineSvg className={className}>
      <path d="M19.25 3.75V7.75H15.25" />
      <path d="M20.186 10.9688C20.2281 11.3066 20.2498 11.6508 20.2498 12C20.2498 16.5563 16.5562 20.25 11.9998 20.25C9.32325 20.25 6.88871 18.9754 5.36768 17" />
      <path d="M3.81383 13.0312C3.7717 12.6934 3.75 12.3492 3.75 12C3.75 7.44365 7.44365 3.75 12 3.75C14.6766 3.75 17.1111 5.02463 18.6322 7" />
    </LineSvg>
  )
}

export function BotIcon({ className }: IconProps): React.JSX.Element {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className={className}>
      <path
        stroke="currentColor"
        strokeWidth={1.5}
        d="M4.75 10.5C4.75 8.98122 5.98122 7.75 7.5 7.75H16.5C18.0188 7.75 19.25 8.98122 19.25 10.5V16.5C19.25 18.0188 18.0188 19.25 16.5 19.25H7.5C5.98122 19.25 4.75 18.0188 4.75 16.5V10.5Z"
      />
      <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M12 7.5V5.25" />
      <path
        fill="currentColor"
        d="M13.25 3.75C13.25 4.44036 12.6904 5 12 5C11.3096 5 10.75 4.44036 10.75 3.75C10.75 3.05964 11.3096 2.5 12 2.5C12.6904 2.5 13.25 3.05964 13.25 3.75Z"
      />
      <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M9.25 12.25V14" />
      <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M14.75 12.25V14" />
      <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M2 12.5V15" />
      <path stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} d="M22 12.5V15" />
    </svg>
  )
}

export function SettingsIcon({ className }: IconProps): React.JSX.Element {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" className={className}>
      <g stroke="currentColor" strokeWidth={1.5} strokeLinecap="square">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9 20C10.7956 20 12.25 18.5456 12.25 16.75C12.25 14.9544 10.7956 13.5 9 13.5C7.20438 13.5 5.75 14.9544 5.75 16.75C5.75 18.5456 7.20438 20 9 20Z"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M15 10.5C16.7956 10.5 18.25 9.04562 18.25 7.25C18.25 5.45438 16.7956 4 15 4C13.2044 4 11.75 5.45438 11.75 7.25C11.75 9.04562 13.2044 10.5 15 10.5Z"
        />
        <path d="M11.5 7.25H3.75M5.5 16.75H3.75M20.25 7.25H18.5M20.25 16.75H12.5" />
      </g>
    </svg>
  )
}

export function AgentMark({
  agent,
  className
}: Readonly<{ agent: AgentType | null; className?: string }>): React.JSX.Element {
  const iconAgent = agentTypeToIconAgent(agent)
  return (
    <span
      aria-hidden
      className={cn('flex size-3.5 shrink-0 [&_img]:size-full [&_svg]:size-full', className)}
    >
      {iconAgent === 'claude' || iconAgent === 'claude-agent-teams' ? (
        <svg viewBox="0 0 256 257">
          <path fill="currentColor" d={CLAUDE_MARK_PATH} />
        </svg>
      ) : iconAgent === 'codex' ? (
        <svg viewBox="100 100 411 411" fill="currentColor">
          <path fillRule="evenodd" clipRule="evenodd" d={OPENAI_MARK_PATH} />
        </svg>
      ) : iconAgent ? (
        <AgentIcon agent={iconAgent} size={14} />
      ) : null}
    </span>
  )
}
