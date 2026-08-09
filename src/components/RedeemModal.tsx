'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'

interface RedeemModalProps {
  isOpen: boolean
  onClose: () => void
  dealId: string
  dealTitle: string
  merchantName: string
  onRedeemSuccess: () => void
}

export default function RedeemModal({
  isOpen,
  onClose,
  dealId,
  dealTitle,
  merchantName,
  onRedeemSuccess,
}: RedeemModalProps) {
  const [timeLeft, setTimeLeft] = useState(300) // 5-minute timer (300 seconds)
  const [isRedeeming, setIsRedeeming] = useState(false)
  const [redeemed, setRedeemed] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (!isOpen) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [isOpen])

  if (!isOpen) return null

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const handleConfirmRedeem = async () => {
    setIsRedeeming(true)

    // Call Supabase RPC to increment redemption_count in DB
    const { error } = await supabase.rpc('increment_redemption', {
      deal_id_input: dealId,
    })

    if (error) {
      console.error('Error redeeming deal:', error)
    } else {
      setRedeemed(true)
      onRedeemSuccess() // Triggers fetchDeals() on Home page to refresh popular sorting!
    }
    setIsRedeeming(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-gray-100 text-center animate-in fade-in zoom-in-95 duration-200">
        {!redeemed ? (
          <>
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">
              🎟️
            </div>
            <h3 className="text-lg font-extrabold text-gray-900">{merchantName}</h3>
            <p className="text-sm font-bold text-red-600 mb-4">{dealTitle}</p>

            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-5">
              <p className="text-xs text-gray-500 font-medium mb-1">Show screen to cashier</p>
              <p className="text-3xl font-black font-mono tracking-widest text-gray-800">
                {formatTime(timeLeft)}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRedeem}
                disabled={isRedeeming}
                className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold py-3 rounded-xl text-xs shadow-md shadow-red-600/20 active:scale-95 transition-all disabled:opacity-50"
              >
                {isRedeeming ? 'Redeeming...' : 'Confirm Use'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">
              ✅
            </div>
            <h3 className="text-lg font-extrabold text-gray-900">Deal Redeemed!</h3>
            <p className="text-xs text-gray-500 my-2">
              Show this confirmation screen to your server at {merchantName}.
            </p>
            <button
              onClick={onClose}
              className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl text-xs transition-colors"
            >
              Done
            </button>
          </>
        )}
      </div>
    </div>
  )
}