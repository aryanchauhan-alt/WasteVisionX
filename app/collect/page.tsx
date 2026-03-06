'use client'
import { useState, useEffect } from 'react'
import { Trash2, MapPin, CheckCircle, Clock, Upload, Loader, Calendar, Weight, Search, LayoutGrid, Map as MapIcon, ArrowRight, Filter, X } from 'lucide-react'
import dynamic from 'next/dynamic'

const WasteMap = dynamic(() => import('@/components/WasteMap'), {
  ssr: false,
  loading: () => <div className="h-[500px] w-full bg-[#1a2e1a]/20 animate-pulse rounded-3xl border border-[#f0e6d2]/20 flex items-center justify-center text-[#f0e6d2]">Loading Map...</div>
})
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'react-hot-toast'
import { getWasteCollectionTasks, updateTaskStatus, saveReward, saveCollectedWaste, getUserByEmail, verifyWaste, verifyCollectionAction, createUser } from '@/utils/db/actions'

interface CollectionTask {
  id: number;
  location: string;
  wasteType: string;
  amount: string;
  status: 'pending' | 'in_progress' | 'completed' | 'verified';
  date: string;
  collectorId: number | null;
  latitude?: number | null;
  longitude?: number | null;
  imageUrl?: string | null;
}

import VerificationScanner from '@/components/VerificationScanner'

const ITEMS_PER_PAGE = 5

export default function CollectPage() {
  const [tasks, setTasks] = useState<CollectionTask[]>([])
  const [loading, setLoading] = useState(true)
  const [hoveredWasteType, setHoveredWasteType] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')

  useEffect(() => {
    const fetchUserAndTasks = async () => {
      setLoading(true)
      try {
        const isLoggedIn = localStorage.getItem("isLoggedIn");
        const email = localStorage.getItem("userEmail");
        if (email) {
          let fetchedUser = await getUserByEmail(email);
          if (!fetchedUser) {
            // Fallback: Create user if missing (handles Mock DB resets)
            console.log("User not found in DB, auto-creating for session...");
            fetchedUser = await createUser(email, 'Anonymous Collector');
          }
          setUser(fetchedUser);
        }

        const fetchedTasksRaw = await getWasteCollectionTasks();
        const fetchedTasks = fetchedTasksRaw.map((t: any) => ({
          ...t,
          latitude: t.latitude ? parseFloat(t.latitude) : null,
          longitude: t.longitude ? parseFloat(t.longitude) : null,
        })) as CollectionTask[];

        setTasks(fetchedTasks);

      } catch (error) {
        console.error("Error:", error);
        toast.error("Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndTasks();
  }, []);

  const [selectedTask, setSelectedTask] = useState<CollectionTask | null>(null)
  const [verificationImage, setVerificationImage] = useState<string | null>(null)
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'verifying' | 'success' | 'failure'>('idle')
  const [verificationResult, setVerificationResult] = useState<{
    wasteTypeMatch: boolean;
    quantityMatch: boolean;
    confidence: number;
  } | null>(null)

  // NEW: Live Scanner State
  const [scanning, setScanning] = useState(false)

  const startVerification = (task: CollectionTask) => {
    setSelectedTask(task)
    setScanning(true)
  }

  // UPDATED: Handle Verification from Scanner (Using Gemini)
  const handleScannerVerify = async (image: string) => {
    if (!selectedTask || !user) return;
    setVerificationStatus('verifying');

    try {
      // Call Server Action
      const result = await verifyCollectionAction(selectedTask.id, image);

      if (result.verificationMatch) {
        // Success
        await updateTaskStatus(selectedTask.id, 'verified', user.id);
        const rewardAmount = Math.floor(Number(selectedTask.amount.split(' ')[0]) * 10) || 50;
        await saveReward(user.id, rewardAmount); // 'Waste Collection Reward'
        await saveCollectedWaste(selectedTask.id, user.id, result);

        setTasks(prev => prev.map(t => t.id === selectedTask.id ? { ...t, status: 'verified' } : t));
        toast.success(`Verified! You earned ${rewardAmount} Credits!`);
        setScanning(false);
        setSelectedTask(null);
        setVerificationStatus('success');
      } else {
        // Failure
        setVerificationStatus('failure');
        toast.error(result.failureReason || 'Verification Failed: Waste still visible or location mismatch.');
      }

    } catch (error) {
      console.error("Verification Error:", error);
      setVerificationStatus('failure');
      toast.error("Failed to verify. Please try again.");
    }
  };


  const handleStatusChange = async (taskId: number, newStatus: CollectionTask['status']) => {
    if (!user) {
      toast.error('Please log in to collect waste.')
      return
    }

    try {
      const updatedTask = await updateTaskStatus(taskId, newStatus, user.id)
      if (updatedTask) {
        setTasks(tasks.map(task =>
          task.id === taskId ? { ...task, status: newStatus, collectorId: user.id } : task
        ))
        toast.success(`Task ${newStatus === 'in_progress' ? 'claimed' : 'updated'} successfully`)
      } else {
        toast.error('Failed to update task status.')
      }
    } catch (error) {
      console.error('Error updating task status:', error)
      toast.error('Failed to update task status.')
    }
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setVerificationImage(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleVerify = async () => {
    if (!selectedTask || !verificationImage || !user) {
      toast.error('Missing required information.')
      return
    }

    setVerificationStatus('verifying')

    try {
      const base64Data = verificationImage.split(',')[1];
      const result = await verifyCollectionAction(selectedTask.id, base64Data);

      setVerificationResult({
        wasteTypeMatch: result.wasteTypeMatch,
        quantityMatch: result.quantityMatch,
        confidence: result.confidence
      })

      if (result.verificationMatch && result.confidence > 0.6) {
        setVerificationStatus('success')
        await handleStatusChange(selectedTask.id, 'verified')
        const earnedReward = 50; // Standard Reward for cleanup

        await saveReward(user.id, earnedReward)
        await saveCollectedWaste(selectedTask.id, user.id, result)

        toast.success(`Verified! You earned ${earnedReward} Credits!`)
      } else {
        setVerificationStatus('failure')
        toast.error(result.failureReason || 'Verification failed. Waste does not match report.')
      }
    } catch (error) {
      console.error('Error verifying waste:', error)
      toast.error('Verification failed.')
      setVerificationStatus('failure')
    }
  }

  const filteredTasks = tasks.filter(task =>
    task.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    task.wasteType.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const pageCount = Math.ceil(filteredTasks.length / ITEMS_PER_PAGE)
  const paginatedTasks = filteredTasks.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  return (
    <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] p-4 sm:p-8 font-sans relative">

      {/* LIVE SCANNER OVERLAY - MODAL STYLE */}
      {scanning && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#1a2e1a] border border-[#f0e6d2]/20 rounded-[2.5rem] overflow-hidden w-full max-w-md h-[80vh] shadow-2xl relative flex flex-col">
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 z-10 p-4 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent">
              <h3 className="font-bold text-white text-lg ml-2 mt-1">Verify Collection</h3>
              <Button onClick={() => setScanning(false)} size="icon" variant="ghost" className="text-white hover:bg-white/20 rounded-full h-10 w-10">
                <X className="h-6 w-6" />
              </Button>
            </div>

            <div className="flex-1 relative">
              <VerificationScanner
                onCapture={handleScannerVerify}
                isVerifying={verificationStatus === 'verifying'}
              />
            </div>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b border-[#f0e6d2]/10 pb-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-white mb-2">My Collection Tasks</h1>
            <p className="text-[#f0e6d2]/60">Find, Claim, and Clean waste to earn Crypto Rewards.</p>
          </div>
          <div className="flex bg-[#f0e6d2]/10 p-1 rounded-xl backdrop-blur-md border border-[#f0e6d2]/10">
            <button
              className={`p-3 rounded-lg flex items-center gap-2 transition-all ${viewMode === 'list' ? 'bg-[#f0e6d2] text-[#1a2e1a] shadow-lg' : 'text-[#f0e6d2] hover:bg-white/5'}`}
              onClick={() => setViewMode('list')}
            >
              <LayoutGrid className="h-5 w-5" />
              <span className="font-bold text-sm">List</span>
            </button>
            <button
              className={`p-3 rounded-lg flex items-center gap-2 transition-all ${viewMode === 'map' ? 'bg-[#f0e6d2] text-[#1a2e1a] shadow-lg' : 'text-[#f0e6d2] hover:bg-white/5'}`}
              onClick={() => setViewMode('map')}
            >
              <MapIcon className="h-5 w-5" />
              <span className="font-bold text-sm">Map</span>
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#f0e6d2]/40" />
            <input
              type="text"
              placeholder="Search by area or waste type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-[#f0e6d2]/10 rounded-2xl pl-12 pr-4 py-4 text-[#f0e6d2] placeholder-[#f0e6d2]/30 focus:outline-none focus:ring-2 focus:ring-[#4ade80]/50 transition-all hover:bg-white/10"
            />
          </div>
          <Button variant="outline" className="border-[#f0e6d2]/20 text-[#f0e6d2] bg-transparent hover:bg-[#f0e6d2]/10 h-14 rounded-2xl px-6">
            <Filter className="mr-2 h-5 w-5" /> Filter
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#f0e6d2]/50">
            <Loader className="animate-spin h-10 w-10 mb-4" />
            <p>Loading Marketplace...</p>
          </div>
        ) : (
          <>
            {viewMode === 'list' ? (
              <div className="grid grid-cols-1 gap-4">
                {paginatedTasks.map(task => (
                  <div key={task.id} className="bg-white/5 backdrop-blur-sm border border-[#f0e6d2]/10 p-6 rounded-3xl hover:bg-white/10 transition-all duration-300 group">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-[#4ade80]/20 p-3 rounded-full">
                          {task.status === 'verified' ? <CheckCircle className="h-6 w-6 text-[#4ade80]" /> : <Trash2 className="h-6 w-6 text-[#4ade80]" />}
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            {task.wasteType}
                          </h2>
                          <div className="flex items-center text-sm text-[#f0e6d2]/60 mt-1">
                            <MapPin className="w-4 h-4 mr-1" />
                            {task.location}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-black/20 p-4 rounded-2xl mb-6">
                      <div className="flex items-center gap-2 text-[#f0e6d2]/80">
                        <Weight className="w-4 h-4 text-[#f0e6d2]/40" />
                        <span className="text-sm font-medium">{task.amount}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#f0e6d2]/80">
                        <Calendar className="w-4 h-4 text-[#f0e6d2]/40" />
                        <span className="text-sm font-medium">{task.date}</span>
                      </div>
                      {/* Add Reward Pot? */}
                    </div>

                    <div className="flex justify-end gap-3 opacity-80 group-hover:opacity-100 transition-opacity">
                      {task.status === 'pending' && (
                        <Button
                          onClick={() => handleStatusChange(task.id, 'in_progress')}
                          className="bg-[#f0e6d2] text-[#1a2e1a] hover:bg-white rounded-xl px-8 font-bold"
                        >
                          Claim Task <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                      )}
                      {task.status === 'in_progress' && task.collectorId === user?.id && (
                        <Button
                          onClick={() => startVerification(task)}
                          className="bg-[#3b82f6] text-white hover:bg-[#2563eb] rounded-xl px-8 font-bold"
                        >
                          Complete & Verify
                        </Button>
                      )}
                      {task.status === 'in_progress' && task.collectorId !== user?.id && (
                        <span className="text-yellow-500 font-bold text-sm self-center">Locked by another Collector</span>
                      )}
                    </div>
                  </div>
                ))}
                {/* Pagination */}
                <div className="flex justify-center mt-8 gap-4">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="border-[#f0e6d2]/20 text-[#f0e6d2] hover:bg-[#f0e6d2]/10"
                  >
                    Previous
                  </Button>
                  <span className="self-center font-mono text-[#f0e6d2]/70">
                    Page {currentPage} / {pageCount}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, pageCount))}
                    disabled={currentPage === pageCount}
                    className="border-[#f0e6d2]/20 text-[#f0e6d2] hover:bg-[#f0e6d2]/10"
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : (
              <div className="bg-white/5 rounded-3xl overflow-hidden border border-[#f0e6d2]/10 h-[600px] shadow-2xl">
                <WasteMap
                  tasks={filteredTasks}
                  onTaskSelect={(task) => {
                    if (task.status === 'in_progress' && task.collectorId === user?.id) {
                      setSelectedTask(task);
                    } else if (task.status === 'pending') {
                      // Maybe auto-claim prompt? For now just toast
                      toast("Switch to List View to Claim this task!", { icon: 'ℹ️' });
                    }
                  }}
                />
              </div>
            )}
          </>
        )}

        {/* Verification Modal (Replaced by Scanner Overlay at Top) */}
        {/* scanner overlay is added in previous step or needs to be added now? I checked and I haven't added it yet. */}
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: CollectionTask['status'] }) {
  const statusConfig = {
    pending: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: Clock },
    in_progress: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: Trash2 },
    completed: { color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: CheckCircle },
    verified: { color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', icon: CheckCircle },
  }

  const { color, icon: Icon } = statusConfig[status]

  return (
    <span className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${color} border flex items-center gap-1.5`}>
      <Icon className="h-3 w-3" />
      {status.replace('_', ' ')}
    </span>
  )
}
