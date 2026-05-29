import { useEffect, useRef, useState } from 'react'
import { Search, Plus, Pencil, Trash2, Upload, FileCheck } from 'lucide-react'
import { supabase } from '../supabase'

const EMPTY_FORM = { key_number: '', property_id: '', lock_area: '', key_type: '', total_copies: 1, copies_available: 1 }

export default function KeysPage() {
  const [keys, setKeys] = useState([])
  const [properties, setProperties] = useState([])
  const [search, setSearch] = useState('')
  const [filterProperty, setFilterProperty] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [uploadingKey, setUploadingKey] = useState(null)
  const [docPreview, setDocPreview] = useState(null)
  const fileRef = useRef(null)

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    const [keysRes, propsRes, loansRes] = await Promise.all([
      supabase.from('keys').select('*, properties(name)').order('key_number'),
      supabase.from('properties').select('id, name').order('name'),
      supabase.from('key_loans').select('id, key_id, signed_document_url, tenants(name)').is('returned_at', null),
    ])
    const loanByKey = {}
    for (const l of (loansRes.data || [])) {
      loanByKey[l.key_id] = { tenant: l.tenants?.name ?? null, loanId: l.id, signedUrl: l.signed_document_url ?? null }
    }
    setKeys((keysRes.data || []).map(k => ({ ...k, ...( loanByKey[k.id] ?? { tenant: null, loanId: null, signedUrl: null }) })))
    setProperties(propsRes.data || [])
    setLoading(false)
  }

  const openAdd = () => { setForm(EMPTY_FORM); setError(null); setModal('add') }
  const openEdit = (k) => { setForm({ key_number: k.key_number, property_id: k.property_id, lock_area: k.lock_area || '', key_type: k.key_type || '', total_copies: k.total_copies, copies_available: k.copies_available }); setError(null); setModal({ type: 'edit', id: k.id }) }

  const handleSave = async () => {
    if (!form.key_number || !form.property_id) { setError('Fyll ut nøkkel-ID og eiendom.'); return }
    setSaving(true); setError(null)
    const payload = { ...form, total_copies: Number(form.total_copies), copies_available: Number(form.copies_available) }
    const status = payload.copies_available > 0 ? 'available' : 'loaned'
    if (modal === 'add') {
      await supabase.from('keys').insert({ ...payload, status })
    } else {
      await supabase.from('keys').update({ ...payload, status }).eq('id', modal.id)
    }
    setSaving(false); setModal(null); fetchAll()
  }

  const handleDelete = async (id) => {
    const key = keys.find(k => k.id === id)
    if (!confirm(`Er du sikker på at "${key?.key_number ?? 'denne nøkkelen'}" skal slettes?`)) return
    await supabase.from('keys').delete().eq('id', id)
    fetchAll()
  }

  const handleUpload = async (e, key) => {
    const file = e.target.files[0]
    if (!file || !key.loanId) return
    setUploadingKey(key.id)
    const ext = file.name.split('.').pop()
    const path = `${key.loanId}.${ext}`

    const { error: upErr } = await supabase.storage.from('signed-documents').upload(path, file, { upsert: true })
    if (upErr) { alert('Opplasting feilet: ' + upErr.message); setUploadingKey(null); return }

    const { data: { publicUrl } } = supabase.storage.from('signed-documents').getPublicUrl(path)

    // Hent lånet direkte for å bekrefte at loanId stemmer
    const { data: loanCheck } = await supabase.from('key_loans').select('id').eq('id', key.loanId).single()
    if (!loanCheck) { alert(`Fant ikke lån med ID ${key.loanId} - kan ikke lagre dokument.`); setUploadingKey(null); return }

    const { error: updateErr } = await supabase.from('key_loans').update({ signed_document_url: publicUrl }).eq('id', key.loanId)
    if (updateErr) { alert('Kunne ikke lagre lenke: ' + updateErr.message); setUploadingKey(null); return }

    alert('Dokument lastet opp og lagret.')
    setUploadingKey(null)
    fetchAll()
  }

  const filtered = keys.filter(k => {
    const q = search.toLowerCase()
    const matchSearch = !q || k.key_number.toLowerCase().includes(q) || k.lock_area?.toLowerCase().includes(q) || k.properties?.name?.toLowerCase().includes(q) || k.key_type?.toLowerCase().includes(q)
    const matchProp = !filterProperty || k.property_id === filterProperty
    const matchStatus = !filterStatus || k.status === filterStatus
    return matchSearch && matchProp && matchStatus
  })

  return (
    <>
      <div className="page-header">
        <h2>Nøkler</h2>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Legg til nøkkel</button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-row" style={{ flex: 1 }}>
            <div className="search-input-wrap">
              <Search size={14} />
              <input className="form-control search-input" placeholder="Søk på nøkkel-ID, type, område..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="form-control" style={{ width: 160 }} value={filterProperty} onChange={e => setFilterProperty(e.target.value)}>
              <option value="">Alle eiendommer</option>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="form-control" style={{ width: 140 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Alle statuser</option>
              <option value="available">Tilgjengelig</option>
              <option value="loaned">Utlånt</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          {loading ? <p className="text-muted" style={{ padding: 20 }}>Laster...</p> : (
            <table>
              <thead>
                <tr>
                  <th>Eiendom</th>
                  <th>Nøkkel-ID</th>
                  <th>Nøkkeltype</th>
                  <th>Lås / område</th>
                  <th>Leietaker</th>
                  <th>Kopier</th>
                  <th>Tilgjengelig</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9}><div className="empty-state"><p>Ingen nøkler funnet</p></div></td></tr>
                ) : filtered.map(k => (
                  <tr key={k.id}>
                    <td>{k.properties?.name ?? '-'}</td>
                    <td style={{ fontWeight: 600 }}>{k.key_number}</td>
                    <td>{k.key_type || '-'}</td>
                    <td>{k.lock_area || '-'}</td>
                    <td>{k.tenant ?? <span className="text-muted">-</span>}</td>
                    <td>{k.total_copies}</td>
                    <td>{k.copies_available}</td>
                    <td>
                      <span className={`badge ${k.status === 'available' ? 'badge-green' : 'badge-red'}`}>
                        {k.status === 'available' ? 'Tilgjengelig' : 'Utlånt'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {k.loanId && (
                          <>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              style={{ display: 'none' }}
                              ref={uploadingKey === k.id ? fileRef : null}
                              onChange={e => handleUpload(e, k)}
                              id={`upload-${k.id}`}
                            />
                            {k.signedUrl && (
                              <button className="btn-ghost btn btn-sm" title="Vis signert skjema" onClick={() => setDocPreview(k.signedUrl)}>
                                <FileCheck size={13} color="var(--success)" />
                              </button>
                            )}
                            <label
                              htmlFor={`upload-${k.id}`}
                              className="btn-ghost btn btn-sm"
                              title={k.signedUrl ? 'Last opp nytt dokument' : 'Last opp signert overtakelseskjema'}
                              style={{ cursor: 'pointer' }}
                            >
                              <Upload size={13} />
                            </label>
                          </>
                        )}
                        <button className="btn-ghost btn btn-sm" onClick={() => openEdit(k)}><Pencil size={13} /></button>
                        <button className="btn-ghost btn btn-sm" onClick={() => handleDelete(k.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{modal === 'add' ? 'Legg til nøkkel' : 'Rediger nøkkel'}</span>
              <button className="btn-ghost btn btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-danger">{error}</div>}
              <div className="form-group">
                <label className="form-label">Eiendom *</label>
                <select className="form-control" value={form.property_id} onChange={e => setForm(f => ({ ...f, property_id: e.target.value }))}>
                  <option value="">Velg eiendom...</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Nøkkeltype</label>
                  <input className="form-control" value={form.key_type} onChange={e => setForm(f => ({ ...f, key_type: e.target.value }))} placeholder="f.eks. K1, K22..." />
                </div>
                <div className="form-group">
                  <label className="form-label">Nøkkel-ID *</label>
                  <input className="form-control" value={form.key_number} onChange={e => setForm(f => ({ ...f, key_number: e.target.value }))} placeholder="f.eks. LSL225" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Lås / område</label>
                <input className="form-control" value={form.lock_area} onChange={e => setForm(f => ({ ...f, lock_area: e.target.value }))} placeholder="f.eks. Hovedinngang, Bod B4..." />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Totalt kopier</label>
                  <input className="form-control" type="number" min={1} value={form.total_copies} onChange={e => setForm(f => ({ ...f, total_copies: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Kopier på lager</label>
                  <input className="form-control" type="number" min={0} value={form.copies_available} onChange={e => setForm(f => ({ ...f, copies_available: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Avbryt</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Lagrer...' : 'Lagre'}</button>
            </div>
          </div>
        </div>
      )}

      {docPreview && (
        <div className="modal-overlay" onClick={() => setDocPreview(null)}>
          <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Signert overtakelseskjema</span>
              <button className="btn-ghost btn btn-sm" onClick={() => setDocPreview(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ textAlign: 'center', padding: 16 }}>
              {docPreview.match(/\.(jpg|jpeg|png|gif|webp)$/i)
                ? <img src={docPreview} alt="Signert skjema" style={{ maxWidth: '100%', borderRadius: 6, border: '1px solid var(--border)' }} />
                : <iframe src={docPreview} style={{ width: '100%', height: 500, border: '1px solid var(--border)', borderRadius: 6 }} title="Signert skjema" />
              }
            </div>
            <div className="modal-footer">
              <a href={docPreview} target="_blank" rel="noreferrer" className="btn btn-secondary">Åpne i ny fane</a>
              <button className="btn btn-primary" onClick={() => setDocPreview(null)}>Lukk</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
