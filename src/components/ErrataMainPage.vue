<template>
  <div>
    <q-table :columns="columns" :visible-columns="visibleColumns" :rows="filteredRows" row-key="key"
             separator="cell" :loading="loading" :no-data-label="noDataLabel"
             virtual-scroll :virtual-scroll-item-size="isMobile ? 84 : 48" :rows-per-page-options="[0]" hide-pagination
             :hide-header="isMobile"
             flat bordered square @row-click="openErrata" style="border: #082336; color: #082336;" class="my-sticky-dynamic">

      <template v-slot:top-left>
          <div class="errata-filters">
            <q-input borderless dense v-model="search" debounce="300" placeholder="Search" dark class="errata-search">
              <template v-slot:prepend>
                <q-icon :name="matSearch" />
              </template>
            </q-input>
            <q-select standout v-model="errataSource" :options="errataSourceOptions" label-color="green"
                      label="Version" class="errata-select errata-select--version"/>
            <q-select standout v-model="severity" :options="severityOptions" label-color="yellow"
                      label="Severity" class="errata-select errata-select--severity"/>
          </div>
      </template>

      <template v-slot:top-right>
        <div class="errata-status">
          <template v-if="failedLabels.length">
            Failed to load {{ failedLabels.join(', ') }}
            <q-btn flat dense no-caps label="Retry" @click="retry" style="margin: 0 12px 0 4px;"/>
          </template>
          <span v-if="sourceRows.length">{{ filteredRows.length }} advisories</span>
        </div>
      </template>

      <template v-slot:header="props">
        <q-tr :props="props" class="errata_table">
           <q-th v-for="col in props.cols" :key="col.name" :props="props">
             {{ col.label }}
           </q-th>
         </q-tr>
      </template>
      <!-- Small screens: a table with five columns does not fit, so every
           errata is shown as a block instead -->
      <template v-if="isMobile" v-slot:body="props">
        <q-tr :props="props" @click="openErrata($event, props.row)">
          <q-td :colspan="props.cols.length" class="errata-card">
            <div class="errata-card__top">
              <a :href="props.row.href" class="errata-link errata-card__id">{{ props.row.advisory }}</a>
              <span class="errata-card__meta">{{ props.row.publish_date }}</span>
            </div>
            <div class="errata-card__summary">{{ props.row.summary }}</div>
            <div class="errata-card__meta">
              {{ props.row.severity }}<template v-if="errataSource === ALL"> · AlmaLinux {{ props.row.almalinux_version }}</template>
            </div>
          </q-td>
        </q-tr>
      </template>
      <template v-slot:body-cell-advisory="props">
        <q-td :props="props">
          <a :href="props.row.href" class="errata-link">{{ props.value }}</a>
        </q-td>
      </template>
    </q-table>
  </div>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { useQuasar } from 'quasar'
import { matSearch } from '@quasar/extras/material-icons'
import { loadVersion } from '../errata-data'

const ALL = 'All'

const $q = useQuasar()
// Keep in sync with the media queries of the styles below
const isMobile = computed(() => $q.screen.width < 700)
const ERRATA_SOURCES = {
// Label: Folder
  [ALL]: null,
  'AlmaLinux 8': '8',
  'AlmaLinux 9': '9',
  'AlmaLinux 10': '10'
}
const errataSourceOptions = Object.keys(ERRATA_SOURCES)
const severityOptions = [ALL, 'Critical', 'Important', 'Moderate', 'Low']
const versions = Object.values(ERRATA_SOURCES).filter(Boolean)
const labelOf = version => errataSourceOptions.find(label => ERRATA_SOURCES[label] === version)

// Only the rows on screen are rendered, so the column widths are fixed here:
// otherwise they would follow the content and change while scrolling.
// The summary column takes the remaining space.
const columns = [
  {name: 'advisory', align: 'center', label: 'Advisory', field: 'advisory', headerStyle: 'width: 17%'},
  {name: 'summary', align: 'center', label: 'Summary', field: 'summary'},
  // This colum will only be shown when showing the erratas for all AlmaLinux versions
  {name: 'almalinux_version', align: 'center', label: 'AlmaLinux Version', field: 'almalinux_version', headerStyle: 'width: 16%'},
  {name: 'severity', align: 'center', label: 'Severity', field: 'severity', headerStyle: 'width: 14%'},
  {name: 'publish_date', align: 'center', label: 'Publish Date', field: 'publish_date', headerStyle: 'width: 16%'}
]

// The search, version and severity are kept in the URL, so that they are
// still there when coming back from an errata page and can be shared.
const query = new URLSearchParams(window.location.search)
const search = ref(query.get('q') || '')
const errataSource = ref((query.get('version') && labelOf(query.get('version'))) || ALL)
const severity = ref(severityOptions.includes(query.get('severity')) ? query.get('severity') : ALL)

watch([search, errataSource, severity], () => {
  const params = new URLSearchParams()
  if (search.value) params.set('q', search.value)
  if (errataSource.value !== ALL) params.set('version', ERRATA_SOURCES[errataSource.value])
  if (severity.value !== ALL) params.set('severity', severity.value)
  const qs = params.toString()
  window.history.replaceState(window.history.state, '', qs ? `?${qs}` : window.location.pathname)
})

// Rows by AlmaLinux version. The rows are never modified, so they are kept
// out of Vue's deep reactivity on purpose.
const rowsByVersion = shallowRef({})
const pending = ref([])
const failed = ref([])

function makeValidHref (version, advisory) {
  return `/${version}/${advisory.replace(/:/g, "-")}.html`
}

function prepare (rows) {
  rows.forEach(row => {
    row.publish_date = new Date(row.ts).toDateString()
    row.publish_date_lc = row.publish_date.toLowerCase()
    row.href = makeValidHref(row.almalinux_version, row.advisory)
  })
  return rows
}

function load (version) {
  if (rowsByVersion.value[version] || pending.value.includes(version)) return
  failed.value = failed.value.filter(v => v !== version)
  pending.value = [...pending.value, version]
  loadVersion(version, rows => {
    rowsByVersion.value = { ...rowsByVersion.value, [version]: prepare(rows) }
  }).catch(() => {
    failed.value = [...failed.value, version]
  }).finally(() => {
    pending.value = pending.value.filter(v => v !== version)
  })
}

const selectedVersions = computed(() => {
  return errataSource.value === ALL ? versions : [ERRATA_SOURCES[errataSource.value]]
})
// Every version is loaded on its own and shown as soon as it is there
watch(selectedVersions, selected => selected.forEach(load), { immediate: true })

const loading = computed(() => selectedVersions.value.some(v => pending.value.includes(v)))
const failedLabels = computed(() => {
  return selectedVersions.value.filter(v => failed.value.includes(v)).map(labelOf)
})
function retry () {
  selectedVersions.value.forEach(load)
}

// The version column is only shown when showing the erratas for all AlmaLinux versions
const visibleColumns = computed(() => {
  return columns.map(col => col.name).filter(name => errataSource.value === ALL || name !== 'almalinux_version')
})

const sourceRows = computed(() => {
  const lists = selectedVersions.value.map(v => rowsByVersion.value[v]).filter(Boolean)
  if (lists.length === 1) return lists[0]
  return lists.flat().sort((a, b) => b.ts - a.ts)
})

const filteredRows = computed(() => {
  let rows = sourceRows.value
  if (severity.value !== ALL) {
    rows = rows.filter(row => row.severity === severity.value)
  }
  const needle = search.value.trim().toLowerCase()
  if (!needle) return rows
  // We assume that the user is searching by CVE when they enters 'cve'
  // At that point, no results will be returned back until a valid
  // CVE id is entered.
  if (needle.startsWith('cve')) {
    if (!/^cve-\d{4}-\d{4,7}$/.test(needle)) return []
    return rows.filter(row => row.cves.includes(needle))
  }
  return rows.filter(row => row.hay.includes(needle) || row.publish_date_lc.includes(needle))
})

const noDataLabel = computed(() => {
  if (failedLabels.value.length) return 'The errata data could not be loaded'
  return sourceRows.value.length ? 'No matching advisories found' : 'No data available'
})

function openErrata (evt, row) {
  // The advisory is a real link: let the browser handle clicks on it, as well
  // as the ones meant to open a new tab or window.
  if (evt.target.closest('a') || evt.button !== 0 || evt.ctrlKey || evt.metaKey || evt.shiftKey || evt.altKey) return
  window.location.href = row.href
}
</script>

<style lang="css">
  .errata_table {
    background-color: #082336;
    color: white;
  }
  .my-sticky-dynamic {
    /* height or max-height is important */
    max-height: calc(100vh - 52px); /* - logo bar height */
    /* the visible height on phones, where the browser bars come and go */
    max-height: calc(100dvh - 52px);
    /* this will be the loading indicator */ }
    .my-sticky-dynamic .q-table th {
      font-family: var(--al-font-heading);
      font-size: 15px;
      font-weight: 600;
      position: sticky;
      text-align: center;
    }
    .my-sticky-dynamic .q-table tbody td {
      font-size: 14.4px;
      color: #082336;
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: break-spaces;
    }
    .my-sticky-dynamic .q-table {
      /* see the comment on the columns definition */
      table-layout: fixed;
      /* scroll horizontally on small screens instead of squeezing the columns */
      min-width: 900px;
    }
    .my-sticky-dynamic .q-table__top,
    .my-sticky-dynamic .q-table__bottom,
    .my-sticky-dynamic thead tr:first-child th {
      background-color: #082336;
      color: white;
    }
    .my-sticky-dynamic thead tr th {
      position: sticky;
      z-index: 1; }
    .my-sticky-dynamic thead tr:last-child th {
      /* height of all previous header rows */
      top: 48px; }
    .my-sticky-dynamic thead tr:first-child th {
      top: 0; }
    .my-sticky-dynamic .q-field__native, .q-field__prefix, .q-field__suffix, .q-field__input {
      color: white;
    }
    .my-sticky-dynamic .text-grey-8 {
      color: white;
    }
    .my-sticky-dynamic .q-table__middle {
      scrollbar-width: thin;
    }
    .my-sticky-dynamic tbody {
      /* height of the sticky header */
      scroll-margin-top: 48px;
    }
    .my-sticky-dynamic .errata-link {
      color: inherit;
      text-decoration: none;
    }
    .my-sticky-dynamic .errata-link:hover {
      text-decoration: underline;
    }
    .my-sticky-dynamic .errata-status {
      padding-right: 20px;
      font-size: 13.6px;
    }
    .errata-filters {
      display: flex;
      align-items: center;
    }
    .errata-search {
      width: 10rem;
      padding-left: 20px;
    }
    .errata-select {
      margin-left: 12px;
    }
    .errata-select--version {
      width: 11.5rem;
    }
    .errata-select--severity {
      width: 9.5rem;
    }

    /* Small screens (keep in sync with isMobile) */
    @media (max-width: 699px) {
      .my-sticky-dynamic .q-table__top {
        padding: 6px 12px 10px;
      }
      .my-sticky-dynamic .q-table__top .q-table__control {
        width: 100%;
      }
      .my-sticky-dynamic .q-table__top .q-table__separator {
        display: none;
      }
      .errata-filters {
        flex-wrap: wrap;
        width: 100%;
      }
      .errata-search {
        width: 100%;
        padding-left: 4px;
      }
      .errata-select {
        /* both on the line below the search */
        flex: 1 1 40%;
        width: auto;
        min-width: 0;
        margin: 4px 0 0;
      }
      /* "AlmaLinux 10" needs more room than the severities */
      .errata-select--version {
        flex-basis: 52%;
      }
      .errata-select .q-field__native span {
        white-space: nowrap;
      }
      .errata-select--severity {
        flex-basis: 34%;
        margin-left: 8px;
      }
      .my-sticky-dynamic .errata-status {
        width: 100%;
        padding: 8px 4px 0;
        text-align: right;
      }
      .my-sticky-dynamic .q-table {
        min-width: 0;
      }
      .my-sticky-dynamic .q-table tbody td.errata-card {
        height: auto;
        padding: 10px 16px;
        text-align: left;
        white-space: normal;
      }
      .errata-card__top {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
      }
      .errata-card__id {
        font-weight: 600;
      }
      .errata-card__summary {
        margin: 2px 0;
        overflow-wrap: anywhere;
      }
      .errata-card__meta {
        font-size: 12.5px;
        opacity: 0.7;
        white-space: nowrap;
      }
    }
</style>
