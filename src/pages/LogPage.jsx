import { useEffect, useState } from 'react'
import { Search, Printer } from 'lucide-react'
import { supabase } from '../supabase'
import { printOvertakelse } from '../utils/printOvertakelse'

export default function LogPage() {
  const [loans, setLoans] = useState([])
  const [properties, setProperties] = useState([])
  const [search, setSearch] = useState('')
  const [filterProperty, setFilterProperty] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailModal, setDetailModal] = useState(null)

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    const [loansRes, propsRes] = await Promise.all([
      supabase
        .from('key_loans')
        .select('id, loaned_at, returned_at, loaned_by, notes, contact_person, keys(key_number, lock_area, key_type, properties(name, id)), tenants(name, unit)')
        .order('loaned_at', { ascending: false }),
      supabase.from('properties').select('id, name').order('name'),
    ])
    setLoans(loansRes.data || [])
    setProperties(propsRes.data || [])
    setLoading(false)
  }

  const filtered = loans.filter(l => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      l.keys?.key_number?.toLowerCase().includes(q) ||
      l.tenants?.name?.toLowerCase().includes(q) ||
      l.keys?.lock_area?.toLowerCase().includes(q) ||
      l.contact_person?.toLowerCase().includes(q)
    const matchProp = !filterProperty || l.keys?.properties?.id === filterProperty
    const matchStatus = !filterStatus ||
      (filterStatus === 'active' && !l.returned_at) ||
      (filterStatus === 'returned' && !!l.returned_at)
    return matchSearch && matchProp && matchStatus
  })

  const handlePrint = (l) => {
    printOvertakelse({
      keyNumber: l.keys?.key_number ?? '',
      lockArea: l.keys?.lock_area ?? '',
      keyType: l.keys?.key_type ?? '',
      propertyName: l.keys?.properties?.name ?? '',
      tenantName: l.tenants?.name ?? '',
      contactPerson: l.contact_person ?? '',
      antallNokler: 1,
      dato: new Date(l.loaned_at).toLocaleDateString('nb-NO'),
      notes: l.notes ?? '',
    })
  }

  return (
    <>
      <div className="page-header">
        <h2>Utlånslogg</h2>
        <span className="text-muted text-sm">{filtered.length} oppføringer</span>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="search-row" style={{ flex: 1 }}>
            <div className="search-input-wrap">
              <Search size={14} />
              <input className="form-control search-input" placeholder="Søk på nøkkel, leietaker, kontaktperson..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="form-control" style={{ width: 160 }} value={filterProperty} onChange={e => setFilterProperty(e.target.value)}>
              <option value="">Alle eiendommer</option>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select className="form-control" style={{ width: 140 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Alle</option>
              <option value="active">Aktive utlån</option>
              <option value="returned">Innlevert</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          {loading ? <p className="text-muted" style={{ padding: 20 }}>Laster...</p> : (
            <table>
              <thead>
                <tr>
                  <th>Nøkkel</th>
                  <th>Eiendom / område</th>
                  <th>Leietaker</th>
                  <th>Kontaktperson</th>
                  <th>Utlånt</th>
                  <th>Innlevert</th>
                  <th>Registrert av</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty-state"><p>Ingen oppføringer</p></div></td></tr>
                ) : filtered.map(l => (
                  <tr key={l.id} style={{ cursor: 'pointer' }} onClick={() => setDetailModal(l)}>
                    <td style={{ fontWeight: 600 }}>{l.keys?.key_number ?? '-'}</td>
                    <td>
                      <div>{l.keys?.properties?.name ?? '-'}</div>
                      <div className="text-muted text-sm">{l.keys?.lock_area ?? ''}</div>
                    </td>
                    <td>
                      <div>{l.tenants?.name ?? '-'}</div>
                      {l.tenants?.unit && <div className="text-muted text-sm">{l.tenants.unit}</div>}
                    </td>
                    <td className="text-muted">{l.contact_person ?? '-'}</td>
                    <td>{new Date(l.loaned_at).toLocaleDateString('nb-NO')}</td>
                    <td>
                      {l.returned_at
                        ? <span className="badge badge-green">{new Date(l.returned_at).toLocaleDateString('nb-NO')}</span>
                        : <span className="badge badge-red">Ute</span>}
                    </td>
                    <td className="text-muted text-sm">{l.loaned_by ?? '-'}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn-ghost btn btn-sm" title="Print overtakelseskjema" onClick={() => handlePrint(l)}>
                        <Printer size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Detaljmodal */}
      {detailModal && (
        <div className="modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Registreringsdetaljer</span>
              <button className="btn-ghost btn btn-sm" onClick={() => setDetailModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {[
                ['Nøkkel', detailModal.keys?.key_number],
                ['Nøkkeltype', detailModal.keys?.key_type],
                ['Eiendom', detailModal.keys?.properties?.name],
                ['Lås / område', detailModal.keys?.lock_area],
                ['Leietaker', detailModal.tenants?.name],
                ['Enhet', detailModal.tenants?.unit],
                ['Kontaktperson', detailModal.contact_person],
                ['Utlånt dato', new Date(detailModal.loaned_at).toLocaleDateString('nb-NO')],
                ['Innlevert dato', detailModal.returned_at ? new Date(detailModal.returned_at).toLocaleDateString('nb-NO') : 'Ikke innlevert'],
                ['Registrert av', detailModal.loaned_by],
                ['Merknad', detailModal.notes],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', width: 130, flexShrink: 0, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.3px', paddingTop: 1 }}>{label}</span>
                  <span style={{ fontSize: 13 }}>{value}</span>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailModal(null)}>Lukk</button>
              <button className="btn btn-primary" onClick={() => handlePrint(detailModal)}>
                <Printer size={13} /> Print skjema
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
