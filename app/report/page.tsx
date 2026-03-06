'use client'

import type React from 'react'
import { useState, useEffect } from 'react'
import { MapPin, Upload, CheckCircle, Loader, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import dynamic from 'next/dynamic'
const LocationPicker = dynamic(() => import('@/components/LocationPicker'), { ssr: false })
import {
  createUser,
  getUserByEmail,
  createReport,
  getRecentReports,
  verifyWaste,
} from '@/utils/db/actions'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import Link from 'next/link'

export default function ReportPage() {
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const router = useRouter()
  const [pendingData, setPendingData] = useState<any>(null)

  // Auth & Data guard
  useEffect(() => {
    // Check for pending data from AI Scanner
    const stored = localStorage.getItem('pendingReport');
    if (stored) {
      setPendingData(JSON.parse(stored));
      // We don't clear it yet, only after submit
    }

    const checkUser = async () => {
      const email = localStorage.getItem('userEmail')
      if (!email) {
        toast.error('Please login first.')
        router.push('/') // go back home
        return
      }

      let userData = await getUserByEmail(email)
      if (!userData) {
        // Just in case
        userData = await createUser(email, 'Anonymous')
      }
      setUser(userData)
    }
    checkUser()
  }, [router])


  const [newReport, setNewReport] = useState({
    location: '',
    type: '',
    amount: '',
  })

  // Pre-fill from Pending Data
  useEffect(() => {
    if (pendingData) {
      setNewReport({
        location: '', // User must pick on map
        type: pendingData.analysis[0]?.category || 'Unknown',
        amount: `${pendingData.analysis[0]?.count || 1} Item(s)`
      });
      // Extract the image if it exists in the pending data
      if (pendingData.image) {
        // Since createReport expects a base64 string (or url), and we have base64 from segregate
        // We'll construct a data URL for preview, causing consistency
        const imgSrc = `data:image/jpeg;base64,${pendingData.image}`;
        setPreview(imgSrc);
      }
    }
  }, [pendingData]);

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Location coming from OpenStreetMap picker
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number | null
    lng: number | null
    address: string
  }>({
    lat: null,
    lng: null,
    address: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("Submitting report...", { user: user?.id, location: selectedLocation, type: newReport.type });
    if (!user) {
      console.error("No user found during submit");
      return;
    }

    if (!selectedLocation.lat) {
      toast.error('Please select a location on the map.')
      return
    }

    setIsSubmitting(true)
    try {
      const report = await createReport(
        user.id,
        newReport.location,
        newReport.type,
        newReport.amount,
        preview || undefined, // This might be null if coming from AI Scanner without re-upload, we need to fix this
        undefined,
        pendingData ? JSON.stringify(pendingData) : undefined,
        selectedLocation.lat,
        selectedLocation.lng,
        pendingData // Pass full object as impactMetadata
      )

      if (!report) throw new Error('Failed to create report.')

      toast.success("Report Submitted Successfully!")
      localStorage.removeItem('pendingReport'); // Clear pending
      router.push('/collect'); // Go to collection map

    } catch (error) {
      console.error('Error submitting report:', error)
      toast.error('Failed to submit report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] p-8 pb-24">
      <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-4 duration-700">

        <Link href="/segregate" className="flex items-center gap-2 text-[#f0e6d2]/60 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Scanner
        </Link>

        <h1 className="text-4xl font-bold mb-2 tracking-tight">Report Incident</h1>
        <p className="text-[#f0e6d2]/60 mb-8">Confirm details and pinpoint the location for collection.</p>

        <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 p-8 rounded-[2rem] shadow-2xl backdrop-blur-md">

          {/* If we have pending data, show Summary Card instead of Upload */}
          {pendingData ? (
            <div className="bg-[#4ade80]/10 border border-[#4ade80]/20 rounded-2xl p-6 mb-8 flex items-start gap-4">
              <CheckCircle className="h-6 w-6 text-[#4ade80] mt-1" />
              <div>
                <h3 className="font-bold text-white text-lg">Analysis Verification Passed</h3>
                <p className="text-[#f0e6d2]/70 text-sm mt-1">Waste Type: <span className="text-white font-medium">{pendingData.analysis[0]?.category}</span></p>
                <p className="text-[#f0e6d2]/70 text-sm">Confidence: <span className="text-white font-medium">{Math.round(pendingData.analysis[0]?.confidence * 100)}%</span></p>
              </div>
            </div>
          ) : (
            <div className="mb-8 p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
              <p className="text-red-300">No scan data found. Please use the AI Scanner first.</p>
              <Link href="/segregate">
                <Button className="mt-4 bg-[#f0e6d2] text-[#1a2e1a] font-bold">Rescan Waste</Button>
              </Link>
            </div>
          )}

          {/* Map */}
          <div className="mb-8">
            <label className="block text-sm font-bold text-[#f0e6d2]/80 uppercase tracking-widest mb-3">
              Pinpoint Location
            </label>
            <div className="rounded-2xl overflow-hidden border border-white/20">
              <LocationPicker
                onLocationSelect={loc => {
                  setSelectedLocation({ lat: loc.lat, lng: loc.lng, address: loc.address || '' })
                  setNewReport(prev => ({ ...prev, location: loc.address || `${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}` }))
                }}
              />
            </div>
            {selectedLocation.lat && (
              <p className="mt-3 text-sm text-[#4ade80] flex items-center gap-2">
                <MapPin className="h-4 w-4" /> {newReport.location}
              </p>
            )}
          </div>

          {/* Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <label className="block text-xs font-bold text-[#f0e6d2]/60 uppercase mb-2">Waste Type</label>
              <input type="text" value={newReport.type} readOnly className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#f0e6d2]/60 uppercase mb-2">Amount</label>
              <input type="text" value={newReport.amount} readOnly className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white" />
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-[#4ade80] hover:bg-[#22c55e] text-[#1a2e1a] font-bold py-6 text-lg rounded-xl shadow-lg shadow-green-900/20 transition-all hover:scale-[1.02]"
            disabled={isSubmitting || !pendingData}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2"><Loader className="animate-spin h-5 w-5" /> Submitting...</span>
            ) : (
              'CONFIRM & SUBMIT REPORT'
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}