import type { Component } from 'vue';
import type { RouteLocationRaw } from 'vue-router';
import type { IconName } from '@/icons';

export interface PaletteOption {
  name: string
  description?: string
  icon?: IconName
  // The mark of somebody else, such as GitHub's
  logo?: Component
  action?: () => void
  to?: RouteLocationRaw
  category: string
  keywords?: string[]
  href?: string
  closeOnSelect?: boolean
}
