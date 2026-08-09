'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import RedeemModal from '@/components/RedeemModal'
import StudentVerifyModal from '@/components/StudentVerifyModal'
import SubmitDealModal from '@/components/SubmitDealModal'

interface Deal {
  id: string
  title: string
  description: string
  valid_hours: string
  redemption_count: number
  merchant_id: string
  is_approved?: boolean
  merchants?: {
    id: string
    name: string
    address: string
    category: string
    lat: number
    lng: number
    is_featured: boolean
    google_maps_url?: string
  }
}

// Default UIC Student Center East coordinates
const DEFAULT_UIC_LAT = 41.870
const DEFAULT_UIC_LNG = -87.647

// Haversine formula to calculate distance in miles
function getDistanceMiles(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 3958.8
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return parseFloat((R * c).toFixed(2))
}

export default function Home() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [distanceRadius, setDistanceRadius] = useState<'all' | '5min' | '10min'>('all')
  const [sortBy, setSortBy] = useState<'closest' | 'popular'>('closest')

  // Modals state
  const [activeDeal, setActiveDeal] = useState<{
    id: string
    title: string
    merchantName: string
  } | null>(null)

  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [pendingDeal, setPendingDeal] = useState<{
    id: string
    title: string
    merchantName: string
  } | null>(null)

  // Live Location Tracking State
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_UIC_LAT,
    lng: DEFAULT_UIC_LNG,
  })
  const [usingLiveLocation, setUsingLiveLocation] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
          setUsingLiveLocation(true)
        },
        (error) => {
          console.warn('Geolocation denied or unavailable. Using UIC default.', error.message)
        },
        { enableHighAccuracy: true, timeout: 10000 }
      )
    }
  }, [])

  // STRICT FILTER: Fetch ONLY deals where is_approved = true
  const fetchDeals = useCallback(async () => {
    const { data: dealsData, error: dealsError } = await supabase
      .from('deals')
      .select('*')
      .eq('is_approved', true)

    const { data: merchantsData, error: merchantsError } = await supabase
      .from('merchants')
      .select('*')

    if (dealsError || merchantsError) {
      const err = dealsError || merchantsError
      console.error('Fetch Error:', err?.message || err)
    } else if (dealsData && merchantsData) {
      const merchantMap = new Map(merchantsData.map((m) => [m.id, m]))
      const combined = dealsData.map((deal) => ({
        ...deal,
        merchants: merchantMap.get(deal.merchant_id),
      }))
      setDeals(combined as Deal[])
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchDeals()
  }, [fetchDeals])

  const processedDeals = deals
    .filter((deal) => {
      const merchantName = deal.merchants?.name || ''
      const merchantCategory = deal.merchants?.category || ''
      
      const matchesSearch = merchantName.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === 'All' || merchantCategory === category

      const dist =
        deal.merchants?.lat && deal.merchants?.lng
          ? getDistanceMiles(userLocation.lat, userLocation.lng, deal.merchants.lat, deal.merchants.lng)
          : 999

      let matchesRadius = true
      if (distanceRadius === '5min') {
        matchesRadius = dist <= 0.25
      } else if (distanceRadius === '10min') {
        matchesRadius = dist <= 0.50
      }

      return matchesSearch && matchesCategory && matchesRadius
    })
    .sort((a, b) => {
      if (sortBy === 'closest') {
        const distA =
          a.merchants?.lat && a.merchants?.lng
            ? getDistanceMiles(userLocation.lat, userLocation.lng, a.merchants.lat, a.merchants.lng)
            : 999
        const distB =
          b.merchants?.lat && b.merchants?.lng
            ? getDistanceMiles(userLocation.lat, userLocation.lng, b.merchants.lat, b.merchants.lng)
            : 999
        return distA - distB
      } else {
        return (b.redemption_count || 0) - (a.redemption_count || 0)
      }
    })

  const handleRedeemClick = (deal: { id: string; title: string; merchantName: string }) => {
    const isVerified = typeof window !== 'undefined' && localStorage.getItem('uic_student_verified') === 'true'

    if (!isVerified) {
      setPendingDeal(deal)
      setShowVerifyModal(true)
    } else {
      setActiveDeal(deal)
    }
  }

  const handleVerificationSuccess = () => {
    setShowVerifyModal(false)
    if (pendingDeal) {
      setActiveDeal(pendingDeal)
      setPendingDeal(null)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-20 relative overflow-hidden">
      {/* BACKGROUND WATERMARK */}
      <div 
        className="fixed inset-0 pointer-events-none opacity-20 bg-cover bg-center bg-no-repeat z-0"
        style={{ 
          backgroundImage: "url('/coe-buildings.jpg')" 
        }}
      />

      {/* 1. TOP HEADER BANNER */}
      <header className="relative z-10 overflow-hidden bg-gradient-to-br from-red-700 via-red-800 to-red-950 text-white pt-10 pb-12 px-6 shadow-lg rounded-b-[2.5rem]">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-red-500/20 rounded-full blur-2xl pointer-events-none" />
        
        <div className="max-w-lg mx-auto relative z-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 bg-white/10 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold px-3 py-1 rounded-full mb-3 shadow-inner">
            <span className={`w-2.5 h-2.5 rounded-full ${usingLiveLocation ? 'bg-emerald-400' : 'bg-amber-400'} animate-pulse`} />
            {usingLiveLocation ? 'Live GPS Location Active' : 'UIC Campus Exclusive'}
          </div>
          
          <h1 className="text-3xl sm:text-4xl font-serif font-bold tracking-wide italic drop-shadow-md text-white">
            UIC Student Deals
          </h1>
          <p className="text-red-100/80 text-xs sm:text-sm mt-1.5 font-medium">
            Exclusive discounts around Taylor St & Maxwell St
          </p>
        </div>
      </header>

      {/* 2. MAIN CONTENT AREA */}
      <div className="max-w-lg mx-auto px-4 -mt-6 relative z-10 pb-6">
        {/* SEARCH BAR */}
        <div className="relative mb-4 shadow-lg shadow-black/5 rounded-2xl bg-white border border-gray-100/50">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 text-base">
            🔍
          </div>
          <input
            type="text"
            placeholder="Search restaurants, cafes, cuisines..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-4 bg-white/95 backdrop-blur-sm rounded-2xl border border-gray-200/80 shadow-inner focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent text-gray-900 placeholder:text-gray-400 text-sm font-medium transition-all"
          />
        </div>

        {/* WALKABILITY RADIUS FILTERS */}
        <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] font-black text-gray-400 uppercase tracking-wider pl-1">
            Walk:
          </span>
          <button
            onClick={() => setDistanceRadius('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              distanceRadius === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white/80 text-gray-600 border border-gray-200/80 hover:bg-gray-50'
            }`}
          >
            All Distance
          </button>
          <button
            onClick={() => setDistanceRadius('5min')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              distanceRadius === '5min'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white/80 text-gray-600 border border-gray-200/80 hover:bg-gray-50'
            }`}
          >
            ⚡ &lt; 5 Min Walk
          </button>
          <button
            onClick={() => setDistanceRadius('10min')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              distanceRadius === '10min'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white/80 text-gray-600 border border-gray-200/80 hover:bg-gray-50'
            }`}
          >
            🚶 &lt; 10 Min Walk
          </button>
        </div>

        {/* CATEGORY PILLS & SORT SELECTOR */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-none flex-1">
            {['All', 'Food', 'Coffee', 'Boba'].map((cat) => {
              const isActive = category === cat
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all duration-200 shadow-sm active:scale-95 ${
                    isActive
                      ? 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-md shadow-red-600/20 scale-[1.02]'
                      : 'bg-white/90 text-gray-700 border border-gray-200/80 hover:bg-gray-50'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'closest' | 'popular')}
            className="bg-white/95 backdrop-blur-xs border border-gray-200/80 rounded-xl px-3.5 py-2 text-xs font-bold text-gray-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-600 cursor-pointer transition-all active:scale-95"
          >
            <option value="closest">📍 Closest First</option>
            <option value="popular">🔥 Most Popular</option>
          </select>
        </div>

        {/* 3. DEAL CARDS LIST */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-gray-500 text-sm font-medium bg-white/80 rounded-3xl border border-gray-100">
            <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
            Synchronizing UIC deals...
          </div>
        ) : processedDeals.length === 0 ? (
          <div className="text-center py-20 bg-white/95 rounded-3xl border border-dashed border-gray-200 shadow-inner">
            <p className="text-gray-600 font-bold text-base">No UIC deals found within this range.</p>
            <p className="text-gray-400 text-xs mt-1.5">Try expanding your walk radius or switching categories.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {processedDeals.map((deal) => {
              const merchant = deal.merchants
              const distNum =
                merchant?.lat && merchant?.lng
                  ? getDistanceMiles(userLocation.lat, userLocation.lng, merchant.lat, merchant.lng)
                  : 0.0
              const distanceStr = distNum.toFixed(1)

              const mapUrl =
                merchant?.google_maps_url ||
                (merchant?.lat && merchant?.lng
                  ? `https://www.google.com/maps/dir/?api=1&destination=${merchant.lat},${merchant.lng}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${merchant?.name || ''} ${merchant?.address || 'UIC Chicago'}`
                    )}`)

              return (
                <div
                  key={deal.id}
                  className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-2xl border border-gray-100/70 hover:border-red-100/70 transition-all duration-300"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="inline-block text-[10px] font-black tracking-wider text-red-600 bg-red-50 border border-red-100 px-2.5 py-1 rounded-lg uppercase mb-1.5">
                        {merchant?.category || 'General'}
                      </span>
                      <h2 className="text-xl font-extrabold text-gray-950 group-hover:text-red-700 transition-colors">
                        {merchant?.name || 'Local UIC Merchant'}
                      </h2>
                    </div>

                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] bg-slate-100/80 hover:bg-red-50 text-slate-800 hover:text-red-700 px-3 py-1.5 rounded-lg font-bold border border-slate-200/50 hover:border-red-200/50 transition-colors whitespace-nowrap active:scale-95 shadow-inner"
                      title={`Navigate to ${merchant?.name || 'Merchant'}`}
                    >
                      📍 {distanceStr} mi
                    </a>
                  </div>

                  <p className="text-base font-bold text-emerald-600 mb-1">{deal.title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">{deal.description}</p>

                  <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-800 bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-xl mb-4 shadow-inner">
                    🔥 {deal.redemption_count || 0} UIC students redeemed today
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t border-gray-100/80 text-xs text-gray-400">
                    <span className="font-semibold text-gray-500 flex items-center gap-1.5">
                      🕒 Valid: {deal.valid_hours}
                    </span>
                    <button
                      onClick={() =>
                        handleRedeemClick({
                          id: deal.id,
                          title: deal.title,
                          merchantName: merchant?.name || 'Merchant',
                        })
                      }
                      className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-extrabold px-5 py-3 rounded-xl shadow-md shadow-red-600/20 active:scale-95 transition-all text-xs"
                    >
                      Redeem Deal
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* FLOATING + SUBMIT DEAL BUTTON */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setShowSubmitModal(true)}
          className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-5 py-3.5 rounded-full shadow-2xl font-bold text-xs tracking-wide active:scale-95 transition-all border border-slate-700/50"
        >
          <span className="text-red-500 font-extrabold text-sm">+</span> Submit Deal
        </button>
      </div>

      {/* SUBMIT DEAL MODAL */}
      <SubmitDealModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        onSuccess={() => {
          fetchDeals()
        }}
      />

      {/* STUDENT VERIFICATION MODAL */}
      <StudentVerifyModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        onVerified={handleVerificationSuccess}
      />

      {/* REDEMPTION TIMER MODAL */}
      {activeDeal && (
        <RedeemModal
          isOpen={!!activeDeal}
          onClose={() => setActiveDeal(null)}
          dealId={activeDeal.id}
          dealTitle={activeDeal.title}
          merchantName={activeDeal.merchantName}
          onRedeemSuccess={fetchDeals}
        />
      )}
    </main>
  )
}