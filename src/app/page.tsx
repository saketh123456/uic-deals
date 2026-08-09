'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'

interface Deal {
  id: string
  title: string
  merchant: string
  original_price: number | null
  discounted_price: number | null
  discount_percentage: number | null
  description: string | null
  category: string
  location: string | null
  expiration_date: string | null
  is_verified: boolean
  approved: boolean
  created_at: string
}

export default function AdminPage() {
  const [password, setPassword] = useState('')
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [error, setError] = useState('')
  const [pendingDeals, setPendingDeals] = useState<Deal[]>([])
  const [approvedDeals, setApprovedDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending')

  const supabase = createClient()

  const fetchDeals = useCallback(async () => {
    setLoading(true)
    
    // Fetch pending deals
    const { data: pendingData, error: pendingErr } = await supabase
      .from('deals')
      .select('*')
      .eq('approved', false)
      .order('created_at', { ascending: false })

    if (pendingErr) {
      console.error('Error fetching pending deals:', pendingErr)
    } else {
      setPendingDeals(pendingData || [])
    }

    // Fetch approved deals
    const { data: approvedData, error: approvedErr } = await supabase
      .from('deals')
      .select('*')
      .eq('approved', true)
      .order('created_at', { ascending: false })

    if (approvedErr) {
      console.error('Error fetching approved deals:', approvedErr)
    } else {
      setApprovedDeals(approvedData || [])
    }

    setLoading(false)
  }, [supabase])

  useEffect(() => {
    if (isAuthenticated) {
      fetchDeals()
    }
  }, [isAuthenticated, fetchDeals])

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    // Simple passkey protection for local/demo admin panel
    if (password === 'uic2026admin' || password === 'admin') {
      setIsAuthenticated(true)
      setError('')
    } else {
      setError('Invalid admin password')
    }
  }

  const handleApprove = async (id: string) => {
    const { error } = await supabase
      .from('deals')
      .update({ approved: true })
      .eq('id', id)

    if (error) {
      alert('Failed to approve deal: ' + error.message)
    } else {
      fetchDeals()
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this deal?')) return

    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Failed to delete deal: ' + error.message)
    } else {
      fetchDeals()
    }
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-md max-w-md w-full border border-slate-200">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Admin Moderation</h1>
          <p className="text-sm text-slate-500 mb-6">Enter admin password to review and approve submitted deals.</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Admin Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                placeholder="Enter password"
                required
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              className="w-full bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors"
            >
              Access Dashboard
            </button>
          </form>
        </div>
      </main>
    )
  }

  const dealsToDisplay = activeTab === 'pending' ? pendingDeals : approvedDeals

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">UIC Deals Moderation Dashboard</h1>
            <p className="text-slate-500 mt-1">Review user submissions before they appear publicly</p>
          </div>
          <button
            onClick={() => setIsAuthenticated(false)}
            className="self-start md:self-auto text-sm text-slate-600 hover:text-slate-900 bg-white border border-slate-300 px-4 py-2 rounded-lg"
          >
            Log Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-2 border-b border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('pending')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'pending'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Pending Approval ({pendingDeals.length})
          </button>
          <button
            onClick={() => setActiveTab('approved')}
            className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'approved'
                ? 'border-red-600 text-red-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Approved Deals ({approvedDeals.length})
          </button>
        </div>

        {loading ? (
          <p className="text-slate-500">Loading deals...</p>
        ) : dealsToDisplay.length === 0 ? (
          <div className="bg-white p-8 rounded-xl text-center border border-slate-200 text-slate-500">
            No {activeTab} deals found.
          </div>
        ) : (
          <div className="grid gap-4">
            {dealsToDisplay.map((deal) => (
              <div
                key={deal.id}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                      {deal.category}
                    </span>
                    {deal.merchant && (
                      <span className="text-xs text-slate-500 font-medium">
                        • {deal.merchant}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-bold text-slate-800">{deal.title}</h2>
                  {deal.description && (
                    <p className="text-sm text-slate-600">{deal.description}</p>
                  )}
                  <div className="text-xs text-slate-400">
                    Location: {deal.location || 'N/A'} | Submitted:{' '}
                    {new Date(deal.created_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {activeTab === 'pending' && (
                    <button
                      onClick={() => handleApprove(deal.id)}
                      className="bg-emerald-600 text-white text-sm px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors"
                    >
                      Approve
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(deal.id)}
                    className="bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg font-medium hover:bg-red-100 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}