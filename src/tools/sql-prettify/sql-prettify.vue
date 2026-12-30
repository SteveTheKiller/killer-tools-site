<script setup lang="ts">
import type { FormatOptionsWithLanguage } from 'sql-formatter';
import { format as formatSQL } from 'sql-formatter';
import KtSelect from '@/components/KtSelect.vue';

const { t } = useI18n();

const inputElement = ref<HTMLElement>();
const config = reactive<FormatOptionsWithLanguage>({
  keywordCase: 'upper',
  useTabs: false,
  language: 'sql',
  indentStyle: 'standard',
});

const rawSQL = ref('select field1,field2,field3 from my_table where my_condition;');
const prettySQL = computed(() => formatSQL(rawSQL.value, config));

const dialectOptions: { label: string, value: NonNullable<FormatOptionsWithLanguage['language']> }[] = [
  { label: 'GCP BigQuery', value: 'bigquery' },
  { label: 'IBM DB2', value: 'db2' },
  { label: 'Apache Hive', value: 'hive' },
  { label: 'MariaDB', value: 'mariadb' },
  { label: 'MySQL', value: 'mysql' },
  { label: 'Couchbase N1QL', value: 'n1ql' },
  { label: 'Oracle PL/SQL', value: 'plsql' },
  { label: 'PostgreSQL', value: 'postgresql' },
  { label: 'Amazon Redshift', value: 'redshift' },
  { label: 'Spark', value: 'spark' },
  { label: 'Standard SQL', value: 'sql' },
  { label: 'SQLite', value: 'sqlite' },
  { label: 'SQL Server T-SQL', value: 'tsql' },
];
const keywordOptions = computed<{ label: string, value: NonNullable<FormatOptionsWithLanguage['keywordCase']> }[]>(() => [
  { label: t('tools.sql-prettify.ui.keywordCaseUpper'), value: 'upper' },
  { label: t('tools.sql-prettify.ui.keywordCaseLower'), value: 'lower' },
  { label: t('tools.sql-prettify.ui.keywordCasePreserve'), value: 'preserve' },
]);
const indentOptions = computed<{ label: string, value: NonNullable<FormatOptionsWithLanguage['indentStyle']> }[]>(() => [
  { label: t('tools.sql-prettify.ui.indentStyleStandard'), value: 'standard' },
  { label: t('tools.sql-prettify.ui.indentStyleTabularLeft'), value: 'tabularLeft' },
  { label: t('tools.sql-prettify.ui.indentStyleTabularRight'), value: 'tabularRight' },
]);
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <div class="sq-controls">
      <!-- Dialect -->
      <div class="sq-field">
        <span class="sq-sublabel">{{ t('tools.sql-prettify.ui.dialectLabel') }}</span>
        <div class="sq-dropdown">
          <KtSelect v-model:value="config.language" :options="dialectOptions" :label="t('tools.sql-prettify.ui.dialectLabel')" />
        </div>
      </div>

      <!-- Keyword case -->
      <div class="sq-field">
        <span class="sq-sublabel">{{ t('tools.sql-prettify.ui.keywordCaseLabel') }}</span>
        <div class="sq-dropdown">
          <KtSelect v-model:value="config.keywordCase" :options="keywordOptions" :label="t('tools.sql-prettify.ui.keywordCaseLabel')" />
        </div>
      </div>

      <!-- Indent style -->
      <div class="sq-field">
        <span class="sq-sublabel">{{ t('tools.sql-prettify.ui.indentStyleLabel') }}</span>
        <div class="sq-dropdown">
          <KtSelect v-model:value="config.indentStyle" :options="indentOptions" :label="t('tools.sql-prettify.ui.indentStyleLabel')" />
        </div>
      </div>
    </div>

    <div style="flex: 1 1 300px; min-width: 0;">
      <div class="kt-section-label">
        {{ t('tools.sql-prettify.ui.yourSqlQueryLabel') }}
      </div>
      <c-input-text
        ref="inputElement"
        v-model:value="rawSQL"
        :placeholder="t('tools.sql-prettify.ui.sqlQueryPlaceholder')"
        rows="20"
        multiline
        autofocus
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        monospace
      />
    </div>
    <div style="flex: 1 1 300px; min-width: 0;">
      <div class="kt-section-label">
        {{ t('tools.sql-prettify.ui.prettifiedQueryLabel') }}
      </div>
      <TextareaCopyable :value="prettySQL" language="sql" :follow-height-of="inputElement" />
    </div>
  </div>
</template>

<style scoped>
.sq-controls {
  flex: 0 0 100%;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.sq-field { display: flex; flex-direction: column; gap: 5px; }
.sq-sublabel {
  font-size: 0.6rem; font-weight: 700; letter-spacing: 0.1em;
  color: rgba(255,255,255,0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}
.sq-dropdown { min-width: 160px; }
</style>
