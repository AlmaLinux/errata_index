// Main thread side of errata.worker.js.

let worker = null
const requests = new Map()

function settle (version) {
  const request = requests.get(version)
  requests.delete(version)
  // The worker holds the parsed JSON of everything it downloaded; letting it
  // go once it is idle gives that memory back.
  if (requests.size === 0 && worker) {
    worker.terminate()
    worker = null
  }
  return request
}

function getWorker () {
  if (!worker) {
    worker = new Worker(new URL('./errata.worker.js', import.meta.url))
    worker.onmessage = ({ data }) => {
      const request = requests.get(data.version)
      if (!request) return
      if (data.type === 'rows') request.onRows(data.rows)
      else if (data.type === 'done') settle(data.version).resolve()
      else settle(data.version).reject(new Error(data.message))
    }
    worker.onerror = (event) => {
      const error = new Error(event.message || 'Errata worker failed')
      Array.from(requests.keys()).forEach(version => settle(version).reject(error))
    }
  }
  return worker
}

/**
 * Loads the erratas of one AlmaLinux version.
 *
 * onRows is called with the rows, sorted from newest to oldest. It can be
 * called twice: first with the rows cached by a previous visit and then with
 * fresh ones if the data has changed since. The returned promise settles
 * when there is nothing more to come.
 */
export function loadVersion (version, onRows) {
  if (requests.has(version)) {
    return Promise.reject(new Error(`AlmaLinux ${version} is already being loaded`))
  }
  return new Promise((resolve, reject) => {
    requests.set(version, { onRows, resolve, reject })
    getWorker().postMessage({
      version,
      // Relative URLs in a worker are resolved against the worker script.
      url: new URL(`${version}/errata.json`, document.baseURI).href
    })
  })
}
