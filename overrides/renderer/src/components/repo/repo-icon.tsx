import React from 'react'
import {
  Book,
  Bot,
  Box,
  Braces,
  Brain,
  Briefcase,
  Bug,
  Building2,
  Calendar,
  Camera,
  ChartColumn,
  Code2,
  Coffee,
  Cpu,
  Database,
  DollarSign,
  Dumbbell,
  Earth,
  Feather,
  FlaskConical,
  Flower2,
  Folder,
  Gamepad2,
  Gauge,
  Globe,
  GraduationCap,
  Heart,
  HeartPulse,
  House,
  Layers,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Music,
  Notebook,
  Package,
  Palette,
  PawPrint,
  Pencil,
  Pill,
  Plane,
  Popcorn,
  Puzzle,
  Rocket,
  Ruler,
  Scale,
  Server,
  Shapes,
  ShoppingBag,
  Sparkles,
  SquareTerminal,
  Star,
  Target,
  TreeDeciduous,
  Trophy,
  Users,
  Wrench,
  Zap,
  type LucideIcon
} from 'lucide-react'
import type { RepoIcon } from '@shared/repository/appearance/repo-icon'
import { cn } from '@/lib/class-names'
import { softMarkColors } from '@shared/repository/appearance/repo-badge-color'
import { monogramFontScale } from '@shared/repository/appearance/repo-monogram'
import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import '@/i18n/ja-overrides-catalog'

type RepoLucideIconRow = readonly [
  name: string,
  icon: LucideIcon,
  englishLabel: string,
  keywords: string
]

const REPO_LUCIDE_ICON_ROWS: readonly RepoLucideIconRow[] = [
  ['Folder', Folder, 'Folder', 'default directory project'],
  ['DollarSign', DollarSign, 'Money', 'finance dollar budget cash'],
  ['Book', Book, 'Book', 'reading docs library'],
  ['GraduationCap', GraduationCap, 'Education', 'school study course learn'],
  ['Pencil', Pencil, 'Writing', 'edit draft blog'],
  ['Feather', Feather, 'Pen', 'writing poetry quill'],
  ['Code2', Code2, 'Code', 'braces json dev programming'],
  ['SquareTerminal', SquareTerminal, 'Terminal', 'shell cli command'],
  ['Music', Music, 'Music', 'song sound note'],
  ['Popcorn', Popcorn, 'Movies', 'film cinema entertainment'],
  ['Ruler', Ruler, 'Design', 'layout measure architecture'],
  ['Palette', Palette, 'Art', 'paint colors creative design'],
  ['HeartPulse', HeartPulse, 'Health', 'medical doctor pulse'],
  ['Pill', Pill, 'Medicine', 'pharmacy pills care'],
  ['Flower2', Flower2, 'Wellness', 'calm lotus mindfulness'],
  ['Briefcase', Briefcase, 'Work', 'briefcase job business office'],
  ['ChartColumn', ChartColumn, 'Analytics', 'chart stats data metrics'],
  ['Dumbbell', Dumbbell, 'Fitness', 'gym workout sport'],
  ['Notebook', Notebook, 'Notes', 'journal notebook diary'],
  ['Scale', Scale, 'Law', 'legal scale justice balance'],
  ['Globe', Globe, 'Globe', 'web internet world'],
  ['Plane', Plane, 'Travel', 'plane trip flight'],
  ['Earth', Earth, 'Earth', 'planet world climate'],
  ['Wrench', Wrench, 'Tools', 'wrench fix settings repair'],
  ['PawPrint', PawPrint, 'Pets', 'paw dog cat animal'],
  ['FlaskConical', FlaskConical, 'Science', 'flask lab research experiment'],
  ['Brain', Brain, 'Brain', 'mind ai thinking research'],
  ['Heart', Heart, 'Heart', 'love favorite personal'],
  ['TreeDeciduous', TreeDeciduous, 'Nature', 'plant garden tree green'],
  ['Rocket', Rocket, 'Launch', 'rocket startup ship'],
  ['Lightbulb', Lightbulb, 'Idea', 'lightbulb ideas brainstorm'],
  ['Star', Star, 'Star', 'favorite important'],
  ['Camera', Camera, 'Photo', 'camera pictures photography'],
  ['Gamepad2', Gamepad2, 'Games', 'gaming play controller'],
  ['House', House, 'Home', 'house personal family'],
  ['Users', Users, 'People', 'team user community'],
  ['Bot', Bot, 'Bot', 'robot ai agent automation'],
  ['Coffee', Coffee, 'Coffee', 'tea break drink'],
  ['ShoppingBag', ShoppingBag, 'Shopping', 'store shop ecommerce'],
  ['Bug', Bug, 'Bugs', 'debug issue qa'],
  ['Server', Server, 'Server', 'backend infra database hosting'],
  ['Puzzle', Puzzle, 'Puzzle', 'plugin extension piece'],
  ['Trophy', Trophy, 'Trophy', 'win award goal'],
  ['Target', Target, 'Goal', 'target focus objective'],
  ['MapPin', MapPin, 'Place', 'location map local'],
  ['MessagesSquare', MessagesSquare, 'Chat', 'messages conversation support'],
  ['Calendar', Calendar, 'Calendar', 'schedule date plan events'],
  ['Zap', Zap, 'Speed', 'fast bolt power energy'],
  ['Package', Package, 'Package', ''],
  ['Database', Database, 'Database', ''],
  ['Cpu', Cpu, 'Compute', ''],
  ['Layers', Layers, 'Layers', ''],
  ['Braces', Braces, 'API', ''],
  ['Building2', Building2, 'Company', ''],
  ['Gauge', Gauge, 'Metrics', ''],
  ['Sparkles', Sparkles, 'AI', ''],
  ['Shapes', Shapes, 'Shapes', ''],
  ['Box', Box, 'Box', '']
]

const UPSTREAM_LABEL_KEYS: Readonly<Record<string, string>> = {
  Folder: 'auto.components.repo.repo.icon.bed2674f9d',
  Code2: 'auto.components.repo.repo.icon.65b437c381',
  SquareTerminal: 'auto.components.repo.repo.icon.3eba7387ab',
  Briefcase: 'auto.components.repo.repo.icon.4ab9433660',
  Wrench: 'auto.components.repo.repo.icon.febfbe0cd5',
  Rocket: 'auto.components.repo.repo.icon.ecf63ec3ef',
  Server: 'auto.components.repo.repo.icon.d37b4e2641',
  Package: 'auto.components.repo.repo.icon.787490e9bd',
  Database: 'auto.components.repo.repo.icon.477b28c948',
  Cpu: 'auto.components.repo.repo.icon.b5fac337aa',
  Layers: 'auto.components.repo.repo.icon.70bef15d40',
  Braces: 'auto.components.repo.repo.icon.31826b712e',
  Building2: 'auto.components.repo.repo.icon.c4fd14299d',
  Gauge: 'auto.components.repo.repo.icon.137bdb1856',
  Sparkles: 'auto.components.repo.repo.icon.b1b8d99fc4',
  Shapes: 'auto.components.repo.repo.icon.857977b901',
  Box: 'auto.components.repo.repo.icon.0ad395d475'
}

function labelKeyFor(name: string, englishLabel: string): string {
  return UPSTREAM_LABEL_KEYS[name] ?? `overrides.projectIcon.${englishLabel.toLowerCase()}`
}

export const getRepoLucideIconOptions = createLocalizedCatalog(() =>
  REPO_LUCIDE_ICON_ROWS.map(([name, icon, englishLabel, keywords]) => ({
    name,
    label: translate(labelKeyFor(name, englishLabel), englishLabel),
    englishLabel,
    keywords,
    icon
  }))
)

export function getRepoLucideIcon(name: string | null | undefined): LucideIcon {
  return REPO_LUCIDE_ICON_ROWS.find(([rowName]) => rowName === name)?.[1] ?? Folder
}

export function RepoIconGlyph({
  repoIcon,
  className,
  iconClassName,
  color
}: {
  repoIcon: RepoIcon | null | undefined
  className?: string
  iconClassName?: string
  color?: string
}): React.JSX.Element {
  const imageSrc = repoIcon?.type === 'image' ? repoIcon.src : null
  const [failedImageSrc, setFailedImageSrc] = React.useState<string | null>(null)

  if (imageSrc !== null && failedImageSrc !== imageSrc) {
    return (
      <span className={cn('inline-flex items-center justify-center overflow-hidden', className)}>
        <img
          src={imageSrc}
          alt=""
          className={cn('size-full rounded-[4px] object-contain', iconClassName)}
          draggable={false}
          onError={() => setFailedImageSrc(imageSrc)}
        />
      </span>
    )
  }

  if (repoIcon?.type === 'letters') {
    const light = softMarkColors(color, 'light')
    const dark = softMarkColors(color, 'dark')
    const markColors: React.CSSProperties & Record<`--mark-${string}`, string> = {
      '--mark-bg-light': light.background,
      '--mark-bg-dark': dark.background,
      '--mark-fg-light': light.foreground,
      '--mark-fg-dark': dark.foreground
    }
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center overflow-hidden rounded-[22%] bg-(--mark-bg-light) font-semibold leading-none text-(--mark-fg-light) [container-type:size] dark:bg-(--mark-bg-dark) dark:text-(--mark-fg-dark)',
          className,
          iconClassName
        )}
        style={markColors}
        aria-hidden="true"
      >
        <span style={{ fontSize: `${(monogramFontScale(repoIcon.text) * 100).toFixed(1)}cqh` }}>
          {repoIcon.text}
        </span>
      </span>
    )
  }

  if (repoIcon?.type === 'emoji') {
    return (
      <span
        className={cn('inline-flex items-center justify-center leading-none', className)}
        aria-hidden="true"
      >
        <span className={cn('inline-flex items-center justify-center text-[0.9em]', iconClassName)}>
          {repoIcon.emoji}
        </span>
      </span>
    )
  }

  const Icon = getRepoLucideIcon(repoIcon?.type === 'lucide' ? repoIcon.name : 'Folder')
  return (
    <span className={cn('inline-flex items-center justify-center', className)}>
      {React.createElement(Icon, {
        className: iconClassName,
        style: color ? { color } : undefined
      })}
    </span>
  )
}
