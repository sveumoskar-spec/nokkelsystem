import { useEffect, useState } from 'react'
import { CheckCircle } from 'lucide-react'
import { supabase } from '../supabase'

export default function ReturnPage() {
  const [loans, setLoans] = useState([])
  const [properties, setProperties] = useState([])
  const [filterProperty, setFilterProperty] = useState('')
  const [loading, setLoading] = useState(true)
  const [returning, setReturning] = useState(null)

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    const [loansRes, propsRes] = await Promise.all([
      supabase
        .from('key_loans')
        .select('id, loaned_at, keys(id, key_number, lock_area, properties(id, name)), tenants(name, unit)')
        .is('returned_at', null)
        .order('loaned_at', { ascending: true }),
      supabase.from('properties').select('id, name').order('name'),
    ])
    setLoans(loansRes.data || [])
    setProperties(propsRes.data || [])
    setLoading(false)
  }

  const handleReturn = async (loan) => {
    if (!confirm(`Bekreft innlevering av ${loan.keys?.key_number} fra ${loan.tenants?.name}?`)) return
    setReturning(loan.id)
    await supabase.from('key_loans').update({ returned_at: new Date().toISOString() }).eq('id', loan.id)
    await supabase.rpc('increment_copies', { key_id: loan.keys.id })
    setReturning(null)
    fetchAll()
  }

  const daysSince = (dateStr) => Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24))

  const filtered = filterProperty
    ? loans.filter(l => l.keys?.properties?.id === filterProperty)
    : loans

  return (
    <>
      <div className="page-header">
        <h2>Innlevering</h2>
        <span className="text-muted text-sm">{filtered.length} aktive utlån</span>
      </div>

      <div className="card">
        <div className="card-header">
          <select
            className="form-control"
            style={{ width: 220 }}
            value={filterProperty}
            onChange={e => setFilterProperty(e.target.value)}
          >
            <option value="">Alle eiendommer</option>
            {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          {loading ? <p className="text-muted" style={{ padding: 20 }}>Laster...</p> : (
            <table>
              <thead>
                <tr>
                  <th>Nøkkel</th>
                  <th>Eiendom / område</th>
                  <th>Leietaker</th>
                  <th>Utlånt dato</th>
                  <th>Dager ute</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6}><div className="empty-state"><CheckCircle size={32} /><p>Ingen aktive utlån</p></div></td></tr>
                ) : filtered.map(loan => {
                  const days = daysSince(loan.loaned_at)
                  return (
                    <tr key={loan.id} className={days > 30 ? 'warning-row' : ''}>
                      <td style={{ fontWeight: 600 }}>{loan.keys?.key_number ?? '-'}</td>
                      <td>
                        <div>{loan.keys?.properties?.name ?? '-'}</div>
                        <div className="text-muted text-sm">{loan.keys?.lock_area ?? ''}</div>
                      </td>
                      <td>
                        <div>{loan.tenants?.name ?? '-'}</div>
                        {loan.tenants?.unit && <div className="text-muted text-sm">{loan.tenants.unit}</div>}
                      </td>
                      <td>{new Date(loan.loaned_at).toLocaleDateString('nb-NO')}</td>
                      <td>
                        <span className={`badge ${days > 30 ? 'badge-red' : days > 14 ? 'badge-yellow' : 'badge-gray'}`}>
                          {days} dager
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleReturn(loan)}
                          disabled={returning === loan.id}
                        >
                          <CheckCircle size={13} />
                          {returning === loan.id ? 'Registrerer...' : 'Registrer innlevering'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
