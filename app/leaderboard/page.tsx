'use client'
import { useState, useEffect } from 'react'
import { getAllRewards, getUserByEmail } from '@/utils/db/actions'
import { Loader, Award, User, Trophy, Crown, Sparkles, TrendingUp } from 'lucide-react'
import { toast } from 'react-hot-toast'

type Reward = {
  id: number
  userId: number
  points: number
  level: number
  createdAt: Date
  userName: string | null
}

export default function LeaderboardPage() {
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)

  useEffect(() => {
    const fetchRewardsAndUser = async () => {
      setLoading(true)
      try {
        const fetchedRewards = await getAllRewards()
        setRewards(fetchedRewards)

        const userEmail = localStorage.getItem('userEmail')
        if (userEmail) {
          const fetchedUser = await getUserByEmail(userEmail)
          if (fetchedUser) {
            setUser(fetchedUser)
          }
        }
      } catch (error) {
        console.error('Error fetching rewards and user:', error)
        toast.error('Failed to load leaderboard.')
      } finally {
        setLoading(false)
      }
    }

    fetchRewardsAndUser()
  }, [])

  return (
    <div className="min-h-screen bg-[#1a2e1a] text-[#f0e6d2] p-4 sm:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-12">

        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-white mb-2 font-display">
            Impact Leaders
          </h1>
          <p className="text-[#f0e6d2]/60 text-lg max-w-2xl mx-auto">
            Celebrating the top contributors to a cleaner planet. Join the elite circle of waste warriors.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-[#f0e6d2]/50">
            <Loader className="animate-spin h-10 w-10 mb-4" />
            <p>Loading Rankings...</p>
          </div>
        ) : (
          <>
            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/5 backdrop-blur-md p-8 rounded-3xl border border-[#f0e6d2]/10 flex flex-col items-center text-center transform hover:scale-105 transition-transform duration-300 shadow-xl">
                <div className="p-4 bg-[#4ade80]/20 rounded-full mb-4 ring-2 ring-[#4ade80]/30">
                  <User className="h-8 w-8 text-[#4ade80]" />
                </div>
                <h3 className="text-4xl font-bold text-white mb-1">{rewards.length}</h3>
                <p className="text-[#f0e6d2]/60 text-sm font-bold uppercase tracking-widest">Active Heroes</p>
              </div>

              <div className="bg-gradient-to-br from-[#f0e6d2]/20 to-white/5 backdrop-blur-md p-8 rounded-3xl border border-[#f0e6d2]/20 flex flex-col items-center text-center transform scale-110 shadow-2xl z-10 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-[#f0e6d2]/10 to-transparent pointer-events-none"></div>
                <div className="p-5 bg-[#f0e6d2] rounded-full mb-4 shadow-lg shadow-[#f0e6d2]/20">
                  <Award className="h-10 w-10 text-[#1a2e1a]" />
                </div>
                <h3 className="text-5xl font-bold text-white mb-1 shadow-black drop-shadow-lg">
                  {rewards.reduce((acc, curr) => acc + curr.points, 0).toLocaleString()}
                </h3>
                <p className="text-[#f0e6d2] text-sm font-bold uppercase tracking-widest">Total Impact Points</p>
              </div>

              <div className="bg-white/5 backdrop-blur-md p-8 rounded-3xl border border-[#f0e6d2]/10 flex flex-col items-center text-center transform hover:scale-105 transition-transform duration-300 shadow-xl">
                <div className="p-4 bg-orange-500/20 rounded-full mb-4 ring-2 ring-orange-500/30">
                  <TrendingUp className="h-8 w-8 text-orange-400" />
                </div>
                <h3 className="text-4xl font-bold text-white mb-1">Top 3</h3>
                <p className="text-[#f0e6d2]/60 text-sm font-bold uppercase tracking-widest">Leading the Charge</p>
              </div>
            </div>

            {/* Leaderboard Table */}
            <div className="bg-[#f0e6d2]/5 backdrop-blur-sm rounded-[2.5rem] p-1 border border-[#f0e6d2]/10 shadow-2xl overflow-hidden">
              <div className="bg-[#1a2e1a]/80 p-6 md:p-8 rounded-[2rem] overflow-x-auto">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-6 w-6 text-[#ffd700]" />
                    <h2 className="text-2xl font-bold text-white">Top Performers</h2>
                  </div>
                  <div className="text-sm text-[#f0e6d2]/50 italic">
                    Updated Live
                  </div>
                </div>

                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#f0e6d2]/10">
                      <th className="px-6 py-4 text-left text-xs font-bold text-[#f0e6d2]/40 uppercase tracking-widest">Rank</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-[#f0e6d2]/40 uppercase tracking-widest">User</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-[#f0e6d2]/40 uppercase tracking-widest">Points</th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-[#f0e6d2]/40 uppercase tracking-widest">Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rewards.map((reward, index) => (
                      <tr key={reward.id} className={`
                        group transition-colors duration-300 rounded-xl
                        ${user && user.id === reward.userId ? 'bg-[#f0e6d2]/10' : 'hover:bg-white/5'}
                      `}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {index === 0 && <Crown className="h-6 w-6 text-[#ffd700] drop-shadow-glow animate-pulse" />}
                            {index === 1 && <Crown className="h-5 w-5 text-gray-300" />}
                            {index === 2 && <Crown className="h-5 w-5 text-amber-700" />}
                            <span className={`text-lg font-bold ${index < 3 ? 'text-white' : 'text-[#f0e6d2]/60'}`}>#{index + 1}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-[#f0e6d2]/20 to-[#f0e6d2]/5 rounded-full flex items-center justify-center ring-2 ring-[#f0e6d2]/10 group-hover:ring-[#f0e6d2]/30 transition-all">
                              <User className="h-5 w-5 text-[#f0e6d2]" />
                            </div>
                            <div className="ml-4">
                              <div className="text-base font-bold text-white group-hover:text-[#4ade80] transition-colors">{reward.userName || "Anonymous Hero"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-[#ffd700]" />
                            <div className="text-base font-bold text-[#f0e6d2]">{reward.points.toLocaleString()}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-[#f0e6d2]/10 text-[#f0e6d2] border border-[#f0e6d2]/20">
                            Lvl {reward.level}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}