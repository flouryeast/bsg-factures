/* Stockage local : tout reste dans le navigateur de l'appareil (IndexedDB). */
(() => {
  const open = new Promise((ok, ko) => {
    const r = indexedDB.open('bsg-factures', 1)
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('photos') }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
  const tx = async (mode, fn) => {
    const base = await open
    return new Promise((ok, ko) => {
      const t = base.transaction(['docs', 'photos'], mode), q = fn(t.objectStore('docs'), t.objectStore('photos'))
      t.oncomplete = () => ok(q?.result)
      t.onerror = t.onabort = () => ko(t.error)
    })
  }
  const urls = {}, subs = {}
  window.photoURL = id => urls[id] || ''
  const list = async c => {
    const range = IDBKeyRange.bound(c + '/', c + '/￿')
    let keys, vals
    await tx('readonly', d => { keys = d.getAllKeys(range); vals = d.getAll(range) })
    return { docs: keys.result.map((k, i) => ({ id: k.slice(c.length + 1), exists: true, data: () => vals.result[i] })), metadata: { fromCache: false } }
  }
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('bsg-factures') : null
  const tell = async (c, far) => { const s = await list(c); (subs[c] || []).forEach(f => f(s)); if (!far) canal?.postMessage(c) }
  if (canal) canal.onmessage = e => tell(e.data, true)
  const db = {
    collection: c => ({ get: () => list(c), onSnapshot(f, ko) { (subs[c] ??= []).push(f); list(c).then(f, ko) } }),
    doc: p => {
      const c = p.split('/')[0]
      return {
        set: async v => { await tx('readwrite', d => d.put(v, p)); tell(c) },
        delete: async () => { await tx('readwrite', d => d.delete(p)); tell(c) },
        acquire: async () => ({ acquired: true })
      }
    }
  }
  const assets = { async upload(blob) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    const buf = await blob.arrayBuffer()
    await tx('readwrite', (d, p) => p.put({ type: blob.type, buf }, id))
    urls[id] = URL.createObjectURL(blob)
    return { id, url: urls[id] }
  } }
  const downloads = { async save({ filename, data }) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]))
    a.download = filename; document.body.append(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  } }
  const b64 = buf => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([buf])) })
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer
  const all = async () => {
    let dk, dv, pk, pv
    await tx('readonly', (d, p) => { dk = d.getAllKeys(); dv = d.getAll(); pk = p.getAllKeys(); pv = p.getAll() })
    return { docs: dk.result.map((k, i) => [k, dv.result[i]]), photos: pk.result.map((k, i) => [k, pv.result[i]]) }
  }
  window.sauvegarde = {
    async faire() {
      const a = await all(), photos = []
      for (const [k, v] of a.photos) photos.push([k, v.type, await b64(v.buf)])
      return JSON.stringify({ appli: 'bsg-factures', version: 1, docs: a.docs, photos })
    },
    async lire(texte) {
      let j; try { j = JSON.parse(texte) } catch { throw { say: 'Ce fichier n’est pas une sauvegarde de l’appli.' } }
      const ok = j?.appli === 'bsg-factures' && Array.isArray(j.docs) && Array.isArray(j.photos) && j.docs.every(d => typeof d[0] === 'string' && /^[a-z]+\/[\w.-]+$/.test(d[0]) && d[1] && typeof d[1] === 'object')
      if (!ok) throw { say: 'Ce fichier n’est pas une sauvegarde de l’appli.' }
      const photos = j.photos.map(([k, type, s]) => [String(k), { type: /^(image\/(jpeg|png)|application\/pdf)$/.test(type) ? type : 'image/jpeg', buf: unb64(s) }])
      await tx('readwrite', (d, p) => { d.clear(); p.clear(); j.docs.forEach(([k, v]) => d.put(v, k)); photos.forEach(([k, v]) => p.put(v, k)) })
    }
  }
  const pret = all().then(a => { for (const [k, v] of a.photos) urls[k] = URL.createObjectURL(new Blob([v.buf], { type: v.type })); navigator.storage?.persist?.(); return { db, assets, downloads } })
  window.claude = { use: async n => (await pret)[n] || null }
})()
