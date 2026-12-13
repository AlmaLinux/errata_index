/* eslint-env worker */

// Downloads and parses errata.json off the main thread and hands back only
// what the table needs. The source files are large (tens of MB, mostly the
// package lists), so the slimmed rows are also kept in IndexedDB together
// with the ETag of the file they came from: a repeat visit shows the cached
// rows at once and only downloads again when the file has changed.

const DB_NAME = 'errata-index'
const STORE = 'versions'
// Bump when the shape of a row changes, so that old cached rows are dropped.
const SCHEMA = 1
const CVE_RE = /cve-\d{4}-\d+/gi

function openDb () {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

// The cache is an optimization only: any failure here (private browsing,
// quota, ...) just means the data is downloaded again.
async function cacheRequest (mode, run) {
  try {
    const db = await openDb()
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const request = run(tx.objectStore(STORE))
        tx.oncomplete = () => resolve(request.result)
        tx.onerror = tx.onabort = () => reject(tx.error)
      })
    } finally {
      db.close()
    }
  } catch (e) {
    return undefined
  }
}

function validatorOf (response) {
  // The same file can carry a weak or a strong ETag depending on whether the
  // response was compressed, so the weakness marker is ignored.
  const etag = response.headers.get('etag')
  return etag ? etag.replace(/^W\//, '') : response.headers.get('last-modified')
}

async function remoteValidator (url) {
  const response = await fetch(url, { method: 'HEAD', cache: 'no-cache' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return validatorOf(response)
}

function toRows (data, version) {
  const rows = data.map(item => {
    const description = item.description || ''
    const references = Array.isArray(item.references) ? item.references : []
    const cves = new Set()
    const collect = text => {
      const found = text.match(CVE_RE)
      if (found) found.forEach(id => cves.add(id.toLowerCase()))
    }
    collect(description)
    references.forEach(ref => collect(`${ref.id} ${ref.title} ${ref.href}`))

    const advisory = item.updateinfo_id
    return {
      key: `${version}/${advisory}`,
      advisory,
      almalinux_version: version,
      summary: item.summary,
      severity: item.severity,
      ts: item.updated_date?.$date,
      // Lowercased text for the free text search
      hay: [advisory, item.summary, item.severity, description].join('\n').toLowerCase(),
      // CVE ids mentioned in the description or the references
      cves: [...cves]
    }
  })
  return rows.sort((a, b) => b.ts - a.ts)
}

self.onmessage = async ({ data: { version, url } }) => {
  let sent = false
  const done = () => self.postMessage({ type: 'done', version })
  try {
    const cached = await cacheRequest('readonly', store => store.get(version))
    if (cached && cached.schema === SCHEMA && cached.url === url) {
      self.postMessage({ type: 'rows', version, rows: cached.rows })
      sent = true
      const current = await remoteValidator(url)
      if (current && current === cached.validator) return done()
    }

    const response = await fetch(url, { cache: 'no-cache' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const validator = validatorOf(response)
    const rows = toRows(await response.json(), version)
    self.postMessage({ type: 'rows', version, rows })
    sent = true
    await cacheRequest('readwrite', store => store.put({ schema: SCHEMA, url, validator, rows }, version))
    done()
  } catch (e) {
    // When cached rows were already shown (e.g. we are offline), keep them.
    if (sent) done()
    else self.postMessage({ type: 'error', version, message: String(e && e.message || e) })
  }
}
