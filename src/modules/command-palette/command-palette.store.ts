import type { PaletteOption } from './command-palette.types';
import _ from 'lodash';
import { defineStore } from 'pinia';
import GithubIcon from '~icons/mdi/github';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useStyleStore } from '@/stores/style.store';
import { useToolStore } from '@/tools/tools.store';
import { isMobileDevice } from '@/utils/mobileDevice';

export const useCommandPaletteStore = defineStore('command-palette', () => {
  const toolStore = useToolStore();
  const styleStore = useStyleStore();
  const router = useRouter();
  const { t } = useI18n();
  const searchPrompt = ref('');

  const toolsOptions = computed(() => toolStore.tools.map(tool => ({
    ...tool,
    to: tool.path,
    toolCategory: tool.category,
    category: 'Tools',
  })));

  const searchOptions = computed<PaletteOption[]>(() => [
    ...toolsOptions.value,
    {
      name: 'Random tool',
      description: 'Get a random tool from the list.',
      action: () => {
        const { path } = _.sample(toolStore.tools)!;
        router.push(path);
      },
      icon: 'dice',
      category: 'Tools',
      keywords: ['random', 'tool', 'pick', 'choose', 'select'],
      closeOnSelect: true,
    },
    {
      name: 'Toggle dark mode',
      description: 'Toggle dark mode on or off.',
      action: () => styleStore.toggleDark(),
      icon: 'sun',
      category: 'Actions',
      keywords: ['dark', 'theme', 'toggle', 'mode', 'light', 'system'],
    },
    {
      name: 'Github repository',
      href: 'https://github.com/SteveTheKiller/killer-tools-site',
      category: 'External',
      description: 'View the source code of killer-tools on GitHub.',
      keywords: ['github', 'repo', 'repository', 'source', 'code'],
      logo: GithubIcon,
    },
    {
      name: 'Report a bug or an issue',
      description: 'Report a bug or an issue to help improve killer-tools.',
      href: 'https://github.com/SteveTheKiller/killer-tools-site/issues/new/choose',
      category: 'Actions',
      keywords: ['report', 'issue', 'bug', 'problem', 'error'],
      icon: 'bug',
    },
    {
      name: 'About',
      description: 'Learn more about killer-tools.',
      to: '/about',
      category: 'Pages',
      keywords: ['about', 'learn', 'more', 'info', 'information'],
      icon: 'about',
    },
    // It installs the apps and isn't one of them, so this is its only entry. The apps' lists leave it out.
    // It runs on Windows and Linux only, so phones and tablets don't get it.
    ...(isMobileDevice()
      ? []
      : [{
          name: 'KillerSetup',
          description: t('tools.setup.description'),
          to: '/setup',
          category: 'Pages',
          keywords: ['setup', 'install', 'installer', 'update', 'download', t('pages.mcp.install'), ...t('tools.setup.search').split(', ')],
        }]),
  ]);

  const { searchResult } = useFuzzySearch({
    search: searchPrompt,
    data: searchOptions,
    options: {
      keys: [{ name: 'name', weight: 2 }, 'description', 'keywords', 'category'],
      threshold: 0.3,
    },
  });

  const filteredSearchResult = computed(() =>
    _.chain(searchResult.value).groupBy('category').mapValues(categoryOptions => _.take(categoryOptions, 5)).value());

  return {
    filteredSearchResult,
    searchPrompt,
  };
});
