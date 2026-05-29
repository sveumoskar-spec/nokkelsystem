import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Key, ArrowLeft, ChevronRight, Users, Printer, FileCheck, FileX } from 'lucide-react'
import { supabase } from '../supabase'
import { printOvertakelse } from '../utils/printOvertakelse'

const EMPTY_PROP = { name: '', address: '' }
const EMPTY_KEY = { key_number: '', lock_area: '', total_copies: 1, copies_available: 1 }
const EMPTY_TENANT = { name: '', unit: '' }

const CARD_COLORS = [
  { bg: '#dbeafe', border: '#bfdbfe', text: '#1e40af' },
  { bg: '#dcfce7', border: '#bbf7d0', text: '#166534' },
  { bg: '#f3e8ff', border: '#e9d5ff', text: '#6b21a8' },
  { bg: '#fce7f3', border: '#fbcfe8', text: '#9d174d' },
  { bg: '#ffedd5', border: '#fed7aa', text: '#9a3412' },
  { bg: '#ccfbf1', border: '#99f6e4', text: '#115e59' },
  { bg: '#fef9c3', border: '#fef08a', text: '#854d0e' },
  { bg: '#e0e7ff', border: '#c7d2fe', text: '#3730a3' },
  { bg: '#ffe4e6', border: '#fecdd3', text: '#9f1239' },
  { bg: '#ecfccb', border: '#d9f99d', text: '#3f6212' },
  { bg: '#cffafe', border: '#a5f3fc', text: '#155e75' },
  { bg: '#ede9fe', border: '#ddd6fe', text: '#5b21b6' },
  { bg: '#fef3c7', border: '#fde68a', text: '#92400e' },
  { bg: '#d1fae5', border: '#a7f3d0', text: '#065f46' },
  { bg: '#fae8ff', border: '#f0abfc', text: '#86198f' },
]

export default function PropertiesPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [properties, setProperties] = useState([])
  const [keyCounts, setKeyCounts] = useState({})
  const [loading, setLoading] = useState(true)

  const [selectedProperty, setSelectedProperty] = useState(null)
  const [activeTab, setActiveTab] = useState('nokler')
  const [propertyKeys, setPropertyKeys] = useState([])
  const [propertyTenants, setPropertyTenants] = useState([])
  const [keysLoading, setKeysLoading] = useState(false)

  const [propModal, setPropModal] = useState(null)
  const [propForm, setPropForm] = useState(EMPTY_PROP)
  const [propSaving, setPropSaving] = useState(false)
  const [propError, setPropError] = useState(null)

  const [docPreview, setDocPreview] = useState(null)
  const [keyModal, setKeyModal] = useState(null)
  const [keyForm, setKeyForm] = useState(EMPTY_KEY)
  const [keySaving, setKeySaving] = useState(false)
  const [keyError, setKeyError] = useState(null)

  const [tenantModal, setTenantModal] = useState(null)
  const [tenantForm, setTenantForm] = useState(EMPTY_TENANT)
  const [tenantSaving, setTenantSaving] = useState(false)
  const [tenantError, setTenantError] = useState(null)

  useEffect(() => { fetchProperties() }, [])

  useEffect(() => {
    const openId = location.state?.openPropertyId
    if (openId && properties.length > 0) {
      const match = properties.find(p => p.id === openId)
      if (match) openProperty(match)
      navigate(location.pathname, { replace: true, state: {} })
    }
  }, [properties, location.state])

  const fetchProperties = async () => {
    setLoading(true)
    const [propsRes, keysRes] = await Promise.all([
      supabase.from('properties').select('*').order('name'),
      supabase.from('keys').select('property_id, status'),
    ])
    setProperties(propsRes.data || [])
    const counts = {}
    for (const k of (keysRes.data || [])) {
      if (!counts[k.property_id]) counts[k.property_id] = { total: 0, loaned: 0 }
      counts[k.property_id].total++
      if (k.status === 'loaned') counts[k.property_id].loaned++
    }
    setKeyCounts(counts)
    setLoading(false)
  }

  const openProperty = async (property) => {
    setSelectedProperty(property)
    setActiveTab('nokler')
    setKeysLoading(true)
    const [keysRes, tenantsRes, loansRes] = await Promise.all([
      supabase.from('keys').select('*').eq('property_id', property.id).order('key_number'),
      supabase.from('tenants').select('*').eq('property_id', property.id).order('name'),
      supabase.from('key_loans').select('key_id, tenant_id, contact_person, signed_document_url, tenants(name)').is('returned_at', null),
    ])
    const loanByKey = {}
    for (const l of (loansRes.data || [])) {
      loanByKey[l.key_id] = { tenantName: l.tenants?.name ?? null, contactPerson: l.contact_person ?? null, signedUrl: l.signed_document_url ?? null }
    }
    setPropertyKeys((keysRes.data || []).map(k => ({ ...k, ...( loanByKey[k.id] ?? { tenantName: null, contactPerson: null, signedUrl: null }) })))
    setPropertyTenants(tenantsRes.data || [])
    setKeysLoading(false)
  }

  const refreshAll = async () => {
    if (!selectedProperty) return
    const [keysRes, tenantsRes, loansRes] = await Promise.all([
      supabase.from('keys').select('*').eq('property_id', selectedProperty.id).order('key_number'),
      supabase.from('tenants').select('*').eq('property_id', selectedProperty.id).order('name'),
      supabase.from('key_loans').select('key_id, tenant_id, contact_person, signed_document_url, tenants(name)').is('returned_at', null),
    ])
    const loanByKey = {}
    for (const l of (loansRes.data || [])) {
      loanByKey[l.key_id] = { tenantName: l.tenants?.name ?? null, contactPerson: l.contact_person ?? null, signedUrl: l.signed_document_url ?? null }
    }
    setPropertyKeys((keysRes.data || []).map(k => ({ ...k, ...( loanByKey[k.id] ?? { tenantName: null, contactPerson: null, signedUrl: null }) })))
    setPropertyTenants(tenantsRes.data || [])
    fetchProperties()
  }

  // Eiendom
  const openEditProp = (p) => { setPropForm({ name: p.name, address: p.address ?? '' }); setPropError(null); setPropModal({ type: 'edit', id: p.id }) }
  const openAddProp = () => { setPropForm(EMPTY_PROP); setPropError(null); setPropModal('add') }

  const handleSaveProp = async () => {
    if (!propForm.name) { setPropError('Navn er obligatorisk.'); return }
    setPropSaving(true); setPropError(null)
    if (propModal === 'add') {
      await supabase.from('properties').insert(propForm)
    } else {
      await supabase.from('properties').update(propForm).eq('id', propModal.id)
      if (selectedProperty?.id === propModal.id) setSelectedProperty(p => ({ ...p, ...propForm }))
    }
    setPropSaving(false); setPropModal(null); fetchProperties()
  }

  const handleDeleteProp = async (id) => {
    if (!confirm('Slett eiendommen?')) return
    await supabase.from('properties').delete().eq('id', id)
    fetchProperties()
  }

  // Nøkler
  const openAddKey = () => { setKeyForm(EMPTY_KEY); setKeyError(null); setKeyModal('add') }
  const openEditKey = (k) => { setKeyForm({ key_number: k.key_number, lock_area: k.lock_area || '', total_copies: k.total_copies, copies_available: k.copies_available }); setKeyError(null); setKeyModal({ type: 'edit', id: k.id }) }

  const handleSaveKey = async () => {
    if (!keyForm.key_number) { setKeyError('Fyll ut nøkkel-ID.'); return }
    setKeySaving(true); setKeyError(null)
    const payload = { ...keyForm, total_copies: Number(keyForm.total_copies), copies_available: Number(keyForm.copies_available), property_id: selectedProperty.id }
    const status = payload.copies_available > 0 ? 'available' : 'loaned'
    if (keyModal === 'add') {
      await supabase.from('keys').insert({ ...payload, status })
    } else {
      await supabase.from('keys').update({ ...payload, status }).eq('id', keyModal.id)
    }
    setKeySaving(false); setKeyModal(null); refreshAll()
  }

  const handleDeleteKey = async (id) => {
    const key = propertyKeys.find(k => k.id === id)
    if (!confirm(`Er du sikker på at "${key?.key_number ?? 'denne nøkkelen'}" skal slettes?`)) return
    await supabase.from('keys').delete().eq('id', id)
    refreshAll()
  }

  const toggleKeyStatus = async (key) => {
    const newStatus = key.status === 'available' ? 'loaned' : 'available'
    const newAvailable = newStatus === 'available' ? Math.max(key.copies_available, 1) : 0
    await supabase.from('keys').update({ status: newStatus, copies_available: newAvailable }).eq('id', key.id)
    refreshAll()
  }

  // Leietakere
  const openAddTenant = () => { setTenantForm(EMPTY_TENANT); setTenantError(null); setTenantModal('add') }
  const openEditTenant = (t) => { setTenantForm({ name: t.name, unit: t.unit || '' }); setTenantError(null); setTenantModal({ type: 'edit', id: t.id }) }

  const handleSaveTenant = async () => {
    if (!tenantForm.name) { setTenantError('Navn er obligatorisk.'); return }
    setTenantSaving(true); setTenantError(null)
    if (tenantModal === 'add') {
      await supabase.from('tenants').insert({ ...tenantForm, property_id: selectedProperty.id })
    } else {
      await supabase.from('tenants').update(tenantForm).eq('id', tenantModal.id)
    }
    setTenantSaving(false); setTenantModal(null); refreshAll()
  }

  const handleDeleteTenant = async (id) => {
    if (!confirm('Fjern leietaker fra denne eiendommen?')) return
    await supabase.from('tenants').delete().eq('id', id)
    refreshAll()
  }

  // --- DETALJVISNING ---
  if (selectedProperty) {
    const c = keyCounts[selectedProperty.id] || { total: 0, loaned: 0 }
    return (
      <>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setSelectedProperty(null)}>
              <ArrowLeft size={14} /> Tilbake
            </button>
            <h2>{selectedProperty.name}</h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => openEditProp(selectedProperty)}>
              <Pencil size={13} /> Rediger eiendom
            </button>
            {activeTab === 'nokler'
              ? <button className="btn btn-primary" onClick={openAddKey}><Plus size={15} /> Legg til nøkkel</button>
              : <button className="btn btn-primary" onClick={openAddTenant}><Plus size={15} /> Legg til leietaker</button>
            }
          </div>
        </div>

        {selectedProperty.address && (
          <p className="text-muted text-sm mb-4">{selectedProperty.address}</p>
        )}

        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <div className="stat-card" style={{ padding: '12px 16px', flex: '0 0 auto' }}>
            <div className="label">Nøkler totalt</div>
            <div className="value" style={{ fontSize: 22 }}>{c.total}</div>
          </div>
          <div className={`stat-card ${c.loaned > 0 ? 'warning' : 'success'}`} style={{ padding: '12px 16px', flex: '0 0 auto' }}>
            <div className="label">Utlånt nå</div>
            <div className="value" style={{ fontSize: 22 }}>{c.loaned}</div>
          </div>
          <div className="stat-card" style={{ padding: '12px 16px', flex: '0 0 auto' }}>
            <div className="label">Leietakere</div>
            <div className="value" style={{ fontSize: 22 }}>{propertyTenants.length}</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderBottom: '2px solid var(--border)' }}>
          {[{ id: 'nokler', label: 'Nøkler', icon: Key }, { id: 'leietakere', label: 'Leietakere', icon: Users }].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px',
              border: 'none', background: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
              color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: activeTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
              marginBottom: -2,
            }}>
              <tab.icon size={14} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Nøkler-tab */}
        {activeTab === 'nokler' && (
          <div className="card">
            <div className="table-wrap">
              {keysLoading ? <p className="text-muted" style={{ padding: 20 }}>Laster...</p> : (
                <table>
                  <thead>
                    <tr>
                      <th>Nøkkel-ID</th>
                      <th>Lås / område</th>
                      <th>Leietaker</th>
                      <th>Kontaktperson</th>
                      <th>Kopier</th>
                      <th>Tilgjengelig</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {propertyKeys.length === 0 ? (
                      <tr><td colSpan={8}><div className="empty-state"><Key size={28} /><p>Ingen nøkler registrert</p></div></td></tr>
                    ) : propertyKeys.map(k => (
                      <tr key={k.id}>
                        <td style={{ fontWeight: 600 }}>{k.key_number}</td>
                        <td>{k.lock_area || '-'}</td>
                        <td>{k.tenantName ?? <span className="text-muted">-</span>}</td>
                        <td>{k.contactPerson ?? <span className="text-muted">-</span>}</td>
                        <td>{k.total_copies}</td>
                        <td>{k.copies_available}</td>
                        <td>
                          <button onClick={() => toggleKeyStatus(k)} className={`badge ${k.status === 'available' ? 'badge-green' : 'badge-red'}`}
                            style={{ cursor: 'pointer', border: 'none', background: k.status === 'available' ? '#dcfce7' : '#fee2e2' }}>
                            {k.status === 'available' ? 'Tilgjengelig' : 'Utlånt'}
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {k.signedUrl && (
                              <button className="btn-ghost btn btn-sm" title="Vis signert skjema" onClick={() => setDocPreview(k.signedUrl)}>
                                <FileCheck size={13} color="var(--success)" />
                              </button>
                            )}
                            <button className="btn-ghost btn btn-sm" title="Print overtakelseskjema" onClick={() => printOvertakelse({
                              keyNumber: k.key_number,
                              lockArea: k.lock_area,
                              keyType: k.key_type,
                              propertyName: selectedProperty.name,
                              tenantName: k.tenantName ?? '',
                              contactPerson: k.contactPerson ?? '',
                              antallNokler: 1,
                              dato: new Date().toLocaleDateString('nb-NO'),
                            })}><Printer size={13} /></button>
                            <button className="btn-ghost btn btn-sm" onClick={() => openEditKey(k)}><Pencil size={13} /></button>
                            <button className="btn-ghost btn btn-sm" onClick={() => handleDeleteKey(k.id)}><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Leietakere-tab */}
        {activeTab === 'leietakere' && (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Navn</th>
                    <th>Enhet / lokale</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {propertyTenants.length === 0 ? (
                    <tr><td colSpan={3}><div className="empty-state"><Users size={28} /><p>Ingen leietakere registrert</p></div></td></tr>
                  ) : propertyTenants.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 600 }}>{t.name}</td>
                      <td className="text-muted">{t.unit || '-'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn-ghost btn btn-sm" onClick={() => openEditTenant(t)}><Pencil size={13} /></button>
                          <button className="btn-ghost btn btn-sm" onClick={() => handleDeleteTenant(t.id)}><Trash2 size={13} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Nøkkel-modal */}
        {keyModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setKeyModal(null)}>
            <div className="modal">
              <div className="modal-header">
                <span className="modal-title">{keyModal === 'add' ? 'Legg til nøkkel' : 'Rediger nøkkel'}</span>
                <button className="btn-ghost btn btn-sm" onClick={() => setKeyModal(null)}>✕</button>
              </div>
              <div className="modal-body">
                {keyError && <div className="alert alert-danger">{keyError}</div>}
                <div className="form-group">
                  <label className="form-label">Nøkkel-ID *</label>
                  <input className="form-control" value={keyForm.key_number} onChange={e => setKeyForm(f => ({ ...f, key_number: e.target.value }))} placeholder="f.eks. N-001" />
                </div>
                <div className="form-group">
                  <label className="form-label">Lås / område</label>
                  <input className="form-control" value={keyForm.lock_area} onChange={e => setKeyForm(f => ({ ...f, lock_area: e.target.value }))} placeholder="f.eks. Hovedinngang, Bod B4..." />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Totalt kopier</label>
                    <input className="form-control" type="number" min={1} value={keyForm.total_copies} onChange={e => setKeyForm(f => ({ ...f, total_copies: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Kopier på lager</label>
                    <input className="form-control" type="number" min={0} value={keyForm.copies_available} onChange={e => setKeyForm(f => ({ ...f, copies_available: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setKeyModal(null)}>Avbryt</button>
                <button className="btn btn-primary" onClick={handleSaveKey} disabled={keySaving}>{keySaving ? 'Lagrer...' : 'Lagre'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Leietaker-modal */}
        {tenantModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setTenantModal(null)}>
            <div className="modal">
              <div className="modal-header">
                <span className="modal-title">{tenantModal === 'add' ? 'Legg til leietaker' : 'Rediger leietaker'}</span>
                <button className="btn-ghost btn btn-sm" onClick={() => setTenantModal(null)}>✕</button>
              </div>
              <div className="modal-body">
                {tenantError && <div className="alert alert-danger">{tenantError}</div>}
                <div className="form-group">
                  <label className="form-label">Navn *</label>
                  <input className="form-control" value={tenantForm.name} onChange={e => setTenantForm(f => ({ ...f, name: e.target.value }))} placeholder="f.eks. Deja Brew AS" />
                </div>
                <div className="form-group">
                  <label className="form-label">Enhet / lokale</label>
                  <input className="form-control" value={tenantForm.unit} onChange={e => setTenantForm(f => ({ ...f, unit: e.target.value }))} placeholder="f.eks. 2. etg, Lokale 4B..." />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setTenantModal(null)}>Avbryt</button>
                <button className="btn btn-primary" onClick={handleSaveTenant} disabled={tenantSaving}>{tenantSaving ? 'Lagrer...' : 'Lagre'}</button>
              </div>
            </div>
          </div>
        )}

        {/* Dokument forhåndsvisning */}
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

        {/* Rediger eiendom-modal */}
        {propModal && (
          <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setPropModal(null)}>
            <div className="modal">
              <div className="modal-header">
                <span className="modal-title">Rediger eiendom</span>
                <button className="btn-ghost btn btn-sm" onClick={() => setPropModal(null)}>✕</button>
              </div>
              <div className="modal-body">
                {propError && <div className="alert alert-danger">{propError}</div>}
                <div className="form-group">
                  <label className="form-label">Navn *</label>
                  <input className="form-control" value={propForm.name} onChange={e => setPropForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Adresse</label>
                  <input className="form-control" value={propForm.address} onChange={e => setPropForm(f => ({ ...f, address: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setPropModal(null)}>Avbryt</button>
                <button className="btn btn-primary" onClick={handleSaveProp} disabled={propSaving}>{propSaving ? 'Lagrer...' : 'Lagre'}</button>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  // --- KORTVISNING ---
  return (
    <>
      <div className="page-header">
        <h2>Eiendommer</h2>
        <button className="btn btn-primary" onClick={openAddProp}><Plus size={15} /> Legg til eiendom</button>
      </div>

      {loading ? <p className="text-muted">Laster...</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
          {properties.map((p, i) => {
            const c = keyCounts[p.id] || { total: 0, loaned: 0 }
            const color = CARD_COLORS[i % CARD_COLORS.length]
            return (
              <div key={p.id} onClick={() => openProperty(p)}
                style={{ cursor: 'pointer', background: color.bg, border: `2px solid ${color.border}`, borderRadius: 12, boxShadow: 'var(--shadow)', transition: 'box-shadow .15s, transform .15s' }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,.12)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = '' }}
              >
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: color.text, lineHeight: 1.3 }}>{p.name}</div>
                    <ChevronRight size={16} color={color.text} style={{ flexShrink: 0, marginLeft: 8, opacity: .6 }} />
                  </div>
                  {p.address && <div style={{ fontSize: 12, color: color.text, opacity: .7, marginBottom: 12 }}>{p.address}</div>}
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: color.text, opacity: .8 }}>
                      <Key size={12} /> {c.total} nøkler
                    </span>
                    {c.loaned > 0
                      ? <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: color.border, color: color.text }}>{c.loaned} ute</span>
                      : c.total > 0 ? <span className="badge badge-green">Alle inne</span> : null}
                  </div>
                </div>
                <div style={{ borderTop: `1px solid ${color.border}`, padding: '8px 18px', display: 'flex', justifyContent: 'flex-end', gap: 4 }} onClick={e => e.stopPropagation()}>
                  <button className="btn-ghost btn btn-sm" style={{ color: color.text, opacity: .7 }} onClick={() => { setPropForm({ name: p.name, address: p.address ?? '' }); setPropError(null); setPropModal({ type: 'edit', id: p.id }) }}><Pencil size={13} /></button>
                  <button className="btn-ghost btn btn-sm" style={{ color: color.text, opacity: .7 }} onClick={() => handleDeleteProp(p.id)}><Trash2 size={13} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {propModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setPropModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">{propModal === 'add' ? 'Legg til eiendom' : 'Rediger eiendom'}</span>
              <button className="btn-ghost btn btn-sm" onClick={() => setPropModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {propError && <div className="alert alert-danger">{propError}</div>}
              <div className="form-group">
                <label className="form-label">Navn *</label>
                <input className="form-control" value={propForm.name} onChange={e => setPropForm(f => ({ ...f, name: e.target.value }))} placeholder="f.eks. Havnegata 12" />
              </div>
              <div className="form-group">
                <label className="form-label">Adresse</label>
                <input className="form-control" value={propForm.address} onChange={e => setPropForm(f => ({ ...f, address: e.target.value }))} placeholder="Gateadresse, postnummer, sted" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setPropModal(null)}>Avbryt</button>
              <button className="btn btn-primary" onClick={handleSaveProp} disabled={propSaving}>{propSaving ? 'Lagrer...' : 'Lagre'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
