import {
  Briefcase, Wallet, GraduationCap, Users, HeartPulse, Rocket, Plane, Home, Sparkles,
  Target, BookOpen, Dumbbell, Palette, Music, Globe, Car, Star, Flag,
  type LucideIcon,
} from 'lucide-react'

export const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase, wallet: Wallet, graduation: GraduationCap, users: Users,
  heart: HeartPulse, rocket: Rocket, plane: Plane, home: Home, sparkles: Sparkles,
  target: Target, book: BookOpen, dumbbell: Dumbbell, palette: Palette, music: Music,
  globe: Globe, car: Car, star: Star, flag: Flag,
}

export const getIcon = (key: string): LucideIcon => ICONS[key] ?? Target

export const CATEGORY_COLORS = [
  '#6366f1', '#10b981', '#f59e0b', '#ec4899', '#ef4444', '#8b5cf6',
  '#0ea5e9', '#14b8a6', '#f97316', '#84cc16',
]
