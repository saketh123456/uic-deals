'use client'

import { useState } from 'react'

interface StudentVerifyModalProps {
  isOpen: boolean
  onClose: () => void
  onVerified: () => void
}

export default function StudentVerifyModal({
  isOpen,
  onClose,
  onVerified,
}: StudentVerifyModalProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim().toLowerCase()

    if (!trimmed.endsWith('@uic.edu')) {
      setError('Please enter a valid @uic.edu student email address.')
      return
    }

    // Save verification status locally
    localStorage.setItem('uic_student_verified', 'true')
    localStorage.setItem('uic_student_email', trimmed)
    setError('')
    onVerified()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-gray-100 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-3">
          🎓
        </div>
        <h3 className="text-xl font-extrabold text-gray-900">Student Verification</h3>
        <p className="text-xs text-gray-500 my-2 leading-relaxed">
          Enter your UIC student email to unlock exclusive campus discounts. You only need to do this once.
        </p>

        <form onSubmit={handleVerify} className="mt-4 space-y-3">
          <input
            type="email"
            placeholder="netid@uic.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-600 text-gray-900 placeholder:text-gray-400"
            required
          />

          {error && <p className="text-xs text-red-600 font-bold">{error}</p>}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-bold py-3 rounded-xl text-xs shadow-md shadow-red-600/20 active:scale-95 transition-all"
            >
              Verify & Redeem
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}