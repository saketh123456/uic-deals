'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'

interface PendingDeal {
  id: string
  title: string
  description: string
  valid_hours: string
  created_at?: string
  is_approved: boolean
  merchants?: {
    id: string
    name: string
    category: string
    address: string
  }
}

export default function AdminPage() {
  const [pendingDeals, setPendingDeals] = useState<PendingDeal[]>([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)

  const supabase = createClient()

  // Fetch pending (unapproved) deals
  const fetchPendingDeals = useCallback(async () => {
    setLoading(true)
    const { data: dealsData, error: dealsError } = await supabase
      .from('deals')
      .select('*')
      .eq('is_approved', false)

    const { data: merchantsData, error: merchantsError } = await supabase
      .from('merchants')
      .select('*')

    if (dealsError || merchantsError) {
      console.error('Fetch Admin Error:', dealsError || merchantsError)
    } else if (dealsData && merchantsData) {
      const merchantMap = new Map(merchantsData.map((m) => [m.id, m]))
      const combined = dealsData.map((deal) => ({
        ...deal,
        merchants: merchantMap.get(deal.merchant_id),
      }))
      setPendingDeals(combined as PendingDeal[])
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchPendingDeals()
  }, [fetchPendingDeals])

  // Approve a deal
  const handleApprove = async (dealId: string) => {
    setActionId(dealId)
    const { error } = await supabase
      .from('deals')
      .update({ is_approved: true })
      .eq('id', dealId)

    if (error) {
      alert(`Failed to approve: ${error.message}`)
    } else {
      setPendingDeals((prev) => prev.filter((d) => d.id !== dealId))
    }
    setActionId(null)
  }

  // Reject / Delete a deal
  const handleReject = async (dealId: string) => {
    if (!confirm('Are you sure you want to reject and delete this deal submission?')) return

    setActionId(dealId)
    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('id', dealId)

    if (error) {
      alert(`Failed to delete: ${error.message}`)
    } else {
      setPendingDeals((prev) => prev.filter((d) => d.id !== dealId))
    }
    setActionId(null)
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-black text-gray-950">UIC Deals Admin Dashboard</h1>
            <p className="text-xs text-gray-500 font-medium mt-1">
              Review and moderate user-submitted campus deals.
            </p>
          </div>
          <a
            href="/"
            className="text-xs font-bold bg-white text-gray-800 hover:bg-gray-50 border border-gray-200 px-4 py-2 rounded-xl shadow-xs transition-colors"
          >
            ← Back to App
          </a>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-12 text-center text-xs font-bold text-gray-500 border border-gray-200 shadow-sm">
            Loading pending deals...
          </div>
        ) : pendingDeals.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300 shadow-sm">
            <span className="text-2xl mb-2 block">🎉</span>
            <p className="text-sm font-extrabold text-gray-900">All clear!</p>
            <p className="text-xs text-gray-500 mt-1">No pending deal submissions to review right now.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingDeals.map((deal) => {
              const merchant = deal.merchants
              const isProcessing = actionId === deal.id

              return (
                <div
                  key={deal.id}
                  className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                        Pending
                      </span>
                      <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                        {merchant?.category || 'General'}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-gray-950">
                      {merchant?.name || 'Unknown Merchant'}
                    </h3>
                    <p className="text-xs font-bold text-emerald-600">{deal.title}</p>
                    <p className="text-xs text-gray-600 leading-relaxed">{deal.description}</p>
                    <p className="text-[11px] font-medium text-gray-400">🕒 Hours: {deal.valid_hours}</p>
                  </div>

                  <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => handleApprove(deal.id)}
                      disabled={isProcessing}
                      className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-colors disabled:opacity-50"
                    >
                      {isProcessing ? '...' : 'Approve'}
                    </button>
                    <button
                      onClick={() => handleReject(deal.id)}
                      disabled={isProcessing}
                      className="flex-1 sm:flex-initial bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs px-5 py-2.5 rounded-xl border border-rose-200 transition-colors disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}