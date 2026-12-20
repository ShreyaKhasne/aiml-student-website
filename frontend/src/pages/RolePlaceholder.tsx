import { useNavigate } from 'react-router-dom'

export default function RolePlaceholder({ role }: { role: string }) {
  const navigate = useNavigate()
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#F5F7FA', padding: 24 }}>
      <section style={{ width: 'min(560px, 100%)', background: 'white', border: '1px solid #E2E8F0', borderRadius: 14, padding: 36, textAlign: 'center' }}>
        <h1 style={{ color: '#142B4A', fontFamily: 'Georgia, serif' }}>{role} Dashboard</h1>
        <p style={{ color: '#64748B' }}>This role route is ready. Dashboard implementation will continue in the next development phase.</p>
        <button onClick={() => navigate('/login')} style={{ border: 0, background: '#142B4A', color: 'white', borderRadius: 8, padding: '10px 18px', fontWeight: 700 }}>Return to login</button>
      </section>
    </main>
  )
}
