import { useEffect, useState } from 'react'
import { Printer, Plus, X, Trash2 } from 'lucide-react'
import { supabase } from '../supabase'
import { printOvertakelse } from '../utils/printOvertakelse'

const EMPTY_NEW_KEY = { key_number: '', property_id: '', lock_area: '', total_copies: 1, key_type: '' }
const newLine = () => ({ uid: crypto.randomUUID(), key_id: '', antall: '1' })

export default function LoanPage() {
  const [keys, setKeys] = useState([])
  const [tenants, setTenants] = useState([])
  const [properties, setProperties] = useState([])

  const [keyLines, setKeyLines] = useState([newLine()])
  const [form, setForm] = useState({ tenant_id: '', contact_person: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [lastLoan, setLastLoan] = useState(null)

  const [showNewKey, setShowNewKey] = useState(null)
  const [newKey, setNewKey] = useState(EMPTY_NEW_KEY)
  const [newKeyError, setNewKeyError] = useState(null)
  const [savingNewKey, setSavingNewKey] = useState(false)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    const [keysRes, tenantsRes, propsRes] = await Promise.all([
      supabase.from('keys').select('id, key_number, lock_area, key_type, copies_available, property_id, properties(name)').eq('status', 'available').order('key_number'),
      supabase.from('tenants').select('id, name, unit, property_id, properties(name)').order('name'),
      supabase.from('properties').select('id, name').order('name'),
    ])
    setKeys(keysRes.data || [])
    setTenants(tenantsRes.data || [])
    setProperties(propsRes.data || [])
  }

  const updateLine = (uid, field, value) => setKeyLines(ls => ls.map(l => l.uid === uid ? { ...l, [field]: value } : l))
  const removeLine = (uid) => setKeyLines(ls => ls.filter(l => l.uid !== uid))
  const addLine = () => setKeyLines(ls => [...ls, newLine()])

  const handleRegisterNewKey = async (lineUid) => {
    setNewKeyError(null)
    if (!newKey.key_number || !newKey.property_id) { setNewKeyError('Fyll ut nøkkel-ID og eiendom.'); return }
    setSavingNewKey(true)
    const { data, error: keyError } = await supabase
      .from('keys')
      .insert({
        key_number: newKey.key_number,
        property_id: newKey.property_id,
        lock_area: newKey.lock_area,
        key_type: newKey.key_type,
        total_copies: Number(newKey.total_copies),
        copies_available: Number(newKey.total_copies),
        status: 'available',
      })
      .select('id')
      .single()
    if (keyError) { setNewKeyError('Kunne ikke registrere nøkkel: ' + keyError.message); setSavingNewKey(false); return }
    await fetchData()
    updateLine(lineUid, 'key_id', data.id)
    setNewKey(EMPTY_NEW_KEY)
    setShowNewKey(null)
    setSavingNewKey(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    const filledLines = keyLines.filter(l => l.key_id)
    if (filledLines.length === 0) { setError('Velg minst én nøkkel.'); return }
    if (isFreeTextProperty && !form.tenant_name) { setError('Fyll ut leietakers navn.'); return }
    if (!isFreeTextProperty && !form.tenant_id) { setError('Velg leietaker.'); return }
    if (!form.contact_person) { setError('Kontaktperson / ansvarlig må fylles ut.'); return }

    setSaving(true)

    // Åpne vindu FØR async - blokkeres ellers av nettleser
    const printWin = window.open('', '_blank')

    const { data: { user } } = await supabase.auth.getUser()
    const dato = new Date().toLocaleDateString('nb-NO')

    let resolvedTenantId = form.tenant_id
    let resolvedTenantName = tenants.find(t => t.id === form.tenant_id)?.name ?? ''

    if (isFreeTextProperty && form.tenant_name) {
      const existing = tenants.find(t => t.name === form.tenant_name && t.property_id === selectedPropertyId)
      if (existing) {
        resolvedTenantId = existing.id
      } else {
        const { data: newTenant } = await supabase.from('tenants').insert({ name: form.tenant_name, property_id: selectedPropertyId }).select('id').single()
        resolvedTenantId = newTenant?.id ?? null
      }
      resolvedTenantName = form.tenant_name
    }

    const tenant = { name: resolvedTenantName }

    for (const line of filledLines) {
      const antall = parseInt(line.antall) || 1
      for (let i = 0; i < antall; i++) {
        const { error: loanError } = await supabase.from('key_loans').insert({
          key_id: line.key_id,
          tenant_id: resolvedTenantId,
          loaned_at: new Date().toISOString(),
          loaned_by: user?.email ?? 'ukjent',
          contact_person: form.contact_person || null,
          notes: form.notes || null,
        })
        if (loanError) { setError('Feil ved registrering: ' + loanError.message); setSaving(false); return }
        await supabase.rpc('decrement_copies', { key_id: line.key_id })
      }
    }

    const keyDetails = filledLines.map(l => {
      const k = keys.find(k => k.id === l.key_id)
      return { keyNumber: k?.key_number ?? '', lockArea: k?.lock_area ?? '', keyType: k?.key_type ?? '', antall: l.antall, propertyName: k?.properties?.name ?? '' }
    })

    const propertyName = keyDetails[0]?.propertyName ?? ''
    const loanInfo = {
      keyLines: keyDetails,
      keyNumber: keyDetails.map(k => `${k.antall}x ${k.keyNumber}${k.keyType ? ` (${k.keyType})` : ''}`).join(', '),
      lockArea: keyDetails.map(k => k.lockArea).filter(Boolean).join(', '),
      keyType: '',
      propertyName,
      contactPerson: form.contact_person,
      tenantName: tenant?.name ?? '',
      antallNokler: filledLines.reduce((sum, l) => sum + (parseInt(l.antall) || 0), 0),
      dato,
      notes: form.notes,
    }

    setLastLoan(loanInfo)
    printOvertakelse(loanInfo, printWin)
    setKeyLines([newLine()])
    setForm(f => ({ tenant_id: '', tenant_name: '', contact_person: f.contact_person, notes: '' }))
    setShowNewKey(null)
    setNewKey(EMPTY_NEW_KEY)
    setError(null)
    setSaving(false)
    fetchData()
  }

  const firstKey = keys.find(k => k.id === keyLines[0]?.key_id)
  const selectedPropertyId = firstKey?.property_id ?? null
  const selectedProperty = properties.find(p => p.id === selectedPropertyId)
  const isFreeTextProperty = selectedProperty?.name === 'Cetho Småbåthavn'
  const filteredTenants = selectedPropertyId
    ? tenants.filter(t => t.property_id === selectedPropertyId).sort((a, b) => a.name.localeCompare(b.name, 'nb'))
    : [...tenants].sort((a, b) => a.name.localeCompare(b.name, 'nb'))

  return (
    <>
      <div className="page-header">
        <h2>Lån ut nøkkel</h2>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}
          {lastLoan && (
            <div className="alert" style={{ background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Utlån registrert - overtakelseskjema åpnet for print.</span>
              <button className="btn btn-secondary btn-sm" onClick={() => printOvertakelse(lastLoan)}>
                <Printer size={13} /> Print på nytt
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit}>

            {/* Nøkkellinjer */}
            <div className="form-group">
              <label className="form-label">Nøkler *</label>
              {keyLines.map((line, i) => {
                const selKey = keys.find(k => k.id === line.key_id)
                return (
                  <div key={line.uid}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 6 }}>
                      <div style={{ flex: 3 }}>
                        <select
                          className="form-control"
                          value={line.key_id}
                          onChange={e => updateLine(line.uid, 'key_id', e.target.value)}
                          disabled={showNewKey === line.uid}
                        >
                          <option value="">Velg nøkkel...</option>
                          {keys.map(k => (
                            <option key={k.id} value={k.id}>
                              {k.key_number}{k.key_type ? ` (${k.key_type})` : ''} - {k.properties?.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ flex: 1, minWidth: 70 }}>
                        <label className="form-label">Antall</label>
                        <input
                          className="form-control"
                          value={line.antall}
                          onChange={e => updateLine(line.uid, 'antall', e.target.value)}
                          placeholder="1"
                        />
                      </div>
                      {keyLines.length > 1 && (
                        <button type="button" className="btn-ghost btn btn-sm" style={{ marginBottom: 2 }} onClick={() => removeLine(line.uid)}>
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    {/* Registrer ny nøkkel inline */}
                    <div style={{ marginBottom: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setShowNewKey(showNewKey === line.uid ? null : line.uid); setNewKeyError(null) }}>
                        {showNewKey === line.uid ? <><X size={12} /> Avbryt</> : <><Plus size={12} /> Registrer ny nøkkel</>}
                      </button>
                    </div>

                    {showNewKey === line.uid && (
                      <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 14, marginBottom: 10 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>Registrer ny nøkkel</div>
                        {newKeyError && <div className="alert alert-danger">{newKeyError}</div>}
                        <div className="grid-2">
                          <div className="form-group">
                            <label className="form-label">Nøkkel-ID *</label>
                            <input className="form-control" value={newKey.key_number} onChange={e => setNewKey(k => ({ ...k, key_number: e.target.value }))} placeholder="f.eks. K24" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Antall kopier</label>
                            <input className="form-control" type="number" min={1} value={newKey.total_copies} onChange={e => setNewKey(k => ({ ...k, total_copies: e.target.value }))} />
                          </div>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Eiendom *</label>
                          <select className="form-control" value={newKey.property_id} onChange={e => setNewKey(k => ({ ...k, property_id: e.target.value }))}>
                            <option value="">Velg eiendom...</option>
                            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Nøkkeltype</label>
                          <input className="form-control" value={newKey.key_type} onChange={e => setNewKey(k => ({ ...k, key_type: e.target.value }))} placeholder="f.eks. K1, K22..." />
                        </div>
                        <div className="form-group" style={{ marginBottom: 10 }}>
                          <label className="form-label">Lås / område</label>
                          <input className="form-control" value={newKey.lock_area} onChange={e => setNewKey(k => ({ ...k, lock_area: e.target.value }))} placeholder="f.eks. Hovedinngang..." />
                        </div>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRegisterNewKey(line.uid)} disabled={savingNewKey}>
                          {savingNewKey ? 'Registrerer...' : 'Lagre og velg'}
                        </button>
                      </div>
                    )}

                    {selKey && showNewKey !== line.uid && (
                      <div className="alert alert-warning" style={{ marginBottom: 8, fontSize: 12 }}>
                        {selKey.key_number}{selKey.key_type ? ` (${selKey.key_type})` : ''}{selKey.lock_area ? ` - ${selKey.lock_area}` : ''} &nbsp;|&nbsp; {selKey.copies_available} tilgjengelig
                      </div>
                    )}

                    {i < keyLines.length - 1 && <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0' }} />}
                  </div>
                )
              })}

              <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 4 }} onClick={addLine}>
                <Plus size={13} /> Legg til nøkkel
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">Leietaker *</label>
              {isFreeTextProperty
                ? <input className="form-control" value={form.tenant_name ?? ''} onChange={e => setForm(f => ({ ...f, tenant_name: e.target.value }))} placeholder="Skriv inn navn på leietaker..." />
                : <select className="form-control" value={form.tenant_id} onChange={e => setForm(f => ({ ...f, tenant_id: e.target.value }))}>
                    <option value="">Velg leietaker...</option>
                    {filteredTenants.map(t => (
                      <option key={t.id} value={t.id}>{t.name}{t.unit ? ` - ${t.unit}` : ''}</option>
                    ))}
                  </select>
              }
            </div>

            <div className="form-group">
              <label className="form-label">Dato utlånt</label>
              <input className="form-control" type="text" value={new Date().toLocaleDateString('nb-NO')} readOnly style={{ background: '#f8fafc', color: 'var(--text-muted)' }} />
            </div>

            <div className="form-group">
              <label className="form-label">Kontaktperson / ansvarlig *</label>
              <input className="form-control" value={form.contact_person} onChange={e => setForm(f => ({ ...f, contact_person: e.target.value }))} placeholder="Navn på kontaktperson eller ansvarlig..." />
            </div>

            <div className="form-group">
              <label className="form-label">Merknad (valgfritt)</label>
              <textarea className="form-control" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Eventuelle merknader som vises på skjemaet..." />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving} style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}>
              <Printer size={15} /> {saving ? 'Registrerer...' : 'Registrer og print overtakelseskjema'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
