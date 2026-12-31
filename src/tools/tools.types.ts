import type { Component } from 'vue';
import type { IconName } from '@/icons';

export interface Tool {
  name: string
  path: string
  description: string
  keywords: string[]
  component: () => Promise<Component>
  // The only place that says which icon a tool has: the sidebar, the cards, the search and its own page all take it from here.
  // The Killer apps have none, because they show their own.
  icon?: IconName
  redirectFrom?: string[]
  // For a tool that keeps its search in the address (useShareLink): what comes after its path is looked for too, and
  // the line on its page shows this one. A search anybody could have, never a real person's data.
  searchExample?: string
  isNew: boolean
  isUpdated: boolean
  createdAt?: Date
  updatedAt?: Date
  fullscreen?: boolean
  noHeader?: boolean
  headerLink?: { label: string, href: string }
}

export interface ToolCategory {
  name: string
  // Untranslated category name, stable across languages
  key?: string
  components: Tool[]
}

export type ToolWithCategory = Tool & { category: string, categoryKey: string };
