'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import StudentVerifyModal from '@/components/StudentVerifyModal'

interface SubmitDealModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function SubmitDealModal({
  isOpen,
  onClose,
  onSuccess,
}: SubmitDealModalProps) {
  const [merchantName, setMerchantName] = useState('')
  const [dealTitle, setDealTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Food')
  const [validHours, setValidHours] = useState('11 AM - 9 PM')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)
  const [error, setError] = useState('')

  const [showVerifyModal, setShowVerifyModal] = useState(false)

  if (!isOpen) return null

  const supabase = createClient()

  const executeSubmission = async () => {
    setIsSubmitting(true)
    setError('')

    try {
      // 1. Check if merchant exists
      let merchantId: string | null = null

      const { data: existingMerchant, error: fetchMerchantError } = await supabase
        .from('merchants')
        .select('id')
        .ilike('name', merchantName.trim())
        .maybeSingle()

      if (fetchMerchantError) {
        throw fetchMerchantError
      }

      if (existingMerchant) {
        merchantId = existingMerchant.id
      } else {
        const { data: newMerchant, error: createMerchantError } = await supabase
          .from('merchants')
          .insert({
            name: merchantName.trim(),
            category,
            address: 'UIC Campus Area',
            lat: 41.870,
            lng: -87.647,
          })
          .select()
          .single()

        if (createMerchantError) {
          throw createMerchantError
        }
        merchantId = newMerchant.id
      }

      // 2. Insert deal WITH STRICT IS_APPROVED = FALSE
      const { error: dealError } = await supabase.from('deals').insert({
        merchant_id: merchantId,
        title: dealTitle.trim(),
        description: description.trim(),
        valid_hours: validHours.trim(),
        redemption_count: 0,
        is_approved: false, // Mandatory unapproved state
      })

      if (dealError) {
        throw dealError
      }

      setIsSubmitting(false)
      setSubmittedSuccess(true)
    } catch (err: any) {
      const errorMessage =
        err?.message || err?.error_description || err?.details || 'Failed to submit deal.'
      
      console.error('Submission Error Details:', {
        message: err?.message,
        details: err?.details,
        hint: err?.hint,
        code: err?.code,
        raw: err,
      })

      setError(errorMessage)
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const isVerified = typeof window !== 'undefined' && localStorage.getItem('uic_student_verified') === 'true'

    if (!isVerified) {
      setShowVerifyModal(true)
    } else {
      executeSubmission()
    }
  }

  const handleVerificationSuccess = () => {
    setShowVerifyModal(false)
    executeSubmission()
  }

  const handleClose = () => {
    setMerchantName('')
    setDealTitle('')
    setDescription('')
    setSubmittedSuccess(false)
    setError('')
    setShowVerifyModal(false)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">🛍️</span>
              <h3 className="text-lg font-extrabold text-gray-950">Submit a UIC Deal</h3>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 font-bold text-lg p-1"
            >
              ✕
            </button>
          </div>

          {submittedSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto">
                ✓
              </div>
              <h4 className="text-lg font-extrabold text-gray-900">Submission Received!</h4>
              <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                Thanks for helping out UIC students. Your deal submission is currently under review and will appear on the feed once verified.
              </p>
              <button
                onClick={() => {
                  handleClose()
                  onSuccess()
                }}
                className="mt-4 bg-gray-900 hover:bg-black text-white font-bold py-3 px-6 rounded-xl text-xs shadow-md"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Merchant / Spot Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ghareeb Nawaz, Joyee, Fontano's"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-600 text-gray-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-600"
                  >
                    <option value="Food">Food</option>
                    <option value="Coffee">Coffee</option>
                    <option value="Boba">Boba</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Valid Hours
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2 PM - 5 PM Daily"
                    value={validHours}
                    onChange={(e) => setValidHours(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-600 text-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Deal Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. 15% Off with i-Card"
                  value={dealTitle}
                  onChange={(e) => setDealTitle(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-600 text-gray-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Short Description
                </label>
                <textarea
                  placeholder="e.g. Show valid UIC student ID at checkout to apply discount."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  required
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-600 text-gray-900"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-xs text-red-600 font-bold">{error}</p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold py-3 rounded-xl text-xs shadow-md shadow-red-600/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Deal'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* VERIFICATION MODAL */}
      <StudentVerifyModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        onVerified={handleVerificationSuccess}
      />
    </>
  )
}