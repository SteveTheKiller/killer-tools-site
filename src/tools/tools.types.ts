import type { Component } from 'vue';

export interface Tool {
  name: string
  path: string
  description: string
  keywords: string[]
  component: () => Promise<Component>
  icon: Component
  redirectFrom?: string[]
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
