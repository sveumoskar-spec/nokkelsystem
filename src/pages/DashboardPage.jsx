import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowUpFromLine, CheckCircle, Key, ChevronRight } from 'lucide-react'
import { supabase } from '../supabase'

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

export default function DashboardPage() {
  const navigate = useNavigate()
  const [overdueLoans, setOverdueLoans] = useState([])
  const [properties, setProperties] = useState([])
  const [keyCounts, setKeyCounts] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    setLoading(true)
    const [propsRes, keysRes, loansRes] = await Promise.all([
      supabase.from('properties').select('*').order('name'),
      supabase.from('keys').select('property_id, status'),
      supabase
        .from('key_loans')
        .select('id, loaned_at, keys(key_number, lock_area), tenants(name)')
        .is('returned_at', null)
        .order('loaned_at', { ascending: true }),
    ])

    setProperties(propsRes.data || [])

    const counts = {}
    for (const k of (keysRes.data || [])) {
      if (!counts[k.property_id]) counts[k.property_id] = { total: 0, loaned: 0 }
      counts[k.property_id].total++
      if (k.status === 'loaned') counts[k.property_id].loaned++
    }
    setKeyCounts(counts)

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    setOverdueLoans((loansRes.data || []).filter(l => new Date(l.loaned_at) < thirtyDaysAgo))

    setLoading(false)
  }

  const daysSince = (dateStr) => Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24))

  if (loading) return <p className="text-muted">Laster...</p>

  return (
    <>
      {overdueLoans.length > 0 && (
        <div className="card mb-4">
          <div className="card-header">
            <span className="card-title flex items-center gap-2">
              <AlertTriangle size={15} color="var(--warning)" />
              Nøkler ute over 30 dager - krever oppfølging
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nøkkel</th>
                  <th>Område</th>
                  <th>Leietaker</th>
                  <th>Dager ute</th>
                </tr>
              </thead>
              <tbody>
                {overdueLoans.map(loan => (
                  <tr key={loan.id} className="warning-row">
                    <td>{loan.keys?.key_number ?? '-'}</td>
                    <td>{loan.keys?.lock_area ?? '-'}</td>
                    <td>{loan.tenants?.name ?? '-'}</td>
                    <td><span className="badge badge-red">{daysSince(loan.loaned_at)} dager</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card mb-4">
        <div className="card-header">
          <span className="card-title">Hurtigvalg</span>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          <button onClick={() => navigate('/utlan')} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 10, padding: '24px 16px', borderRadius: 'var(--radius)', cursor: 'pointer',
            background: 'var(--accent)', color: '#fff', border: 'none', fontSize: 15, fontWeight: 600,
            transition: 'background .15s, transform .15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = '#2563eb'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--accent)'; e.currentTarget.style.transform = '' }}
          >
            <ArrowUpFromLine size={26} />
            Lån ut nøkkel
          </button>
          <button onClick={() => navigate('/innlevering')} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 10, padding: '24px 16px', borderRadius: 'var(--radius)', cursor: 'pointer',
            background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', fontSize: 15, fontWeight: 600,
            transition: 'background .15s, transform .15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.transform = '' }}
          >
            <CheckCircle size={26} />
            Registrer innlevering
          </button>
          <button onClick={() => navigate('/nokler')} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 10, padding: '24px 16px', borderRadius: 'var(--radius)', cursor: 'pointer',
            background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)', fontSize: 15, fontWeight: 600,
            transition: 'background .15s, transform .15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.transform = '' }}
          >
            <Key size={26} />
            Se alle nøkler
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>Eiendommer</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
        {properties.map((p, i) => {
          const c = keyCounts[p.id] || { total: 0, loaned: 0 }
          const color = CARD_COLORS[i % CARD_COLORS.length]
          return (
            <div
              key={p.id}
              onClick={() => navigate('/eiendommer', { state: { openPropertyId: p.id } })}
              style={{
                cursor: 'pointer',
                background: color.bg,
                border: `2px solid ${color.border}`,
                borderRadius: 12,
                padding: '20px 22px',
                transition: 'box-shadow .15s, transform .15s',
                boxShadow: 'var(--shadow)',
                minHeight: 110,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,.13)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = '' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 15, color: color.text, lineHeight: 1.3 }}>{p.name}</div>
                <ChevronRight size={16} color={color.text} style={{ opacity: .5, flexShrink: 0, marginLeft: 8 }} />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: color.text, opacity: .8, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Key size={13} /> {c.total} nøkler
                </span>
                {c.loaned > 0
                  ? <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: color.border, color: color.text }}>{c.loaned} ute</span>
                  : c.total > 0 ? <span className="badge badge-green">Alle inne</span> : null}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
