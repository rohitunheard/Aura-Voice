import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Layout from '../components/Layout';
import type { IDashboardStats, IChat, IVoiceProfile } from '../../../shared/types';
import {
  MessageSquare,
  Music,
  Clock,
  MessageCircle,
  Plus,
  Play,
  ArrowRight,
  Mic,
  Loader2,
  Sparkles,
  Heart
} from 'lucide-react';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  // Fetch Stats
  const { data: stats, isLoading: statsLoading } = useQuery<IDashboardStats>({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/history/stats');
      return response.data;
    },
  });

  // Fetch recent conversations
  const { data: chats = [], isLoading: chatsLoading } = useQuery<IChat[]>({
    queryKey: ['chats'],
    queryFn: async () => {
      const response = await api.get('/chat');
      return response.data;
    },
  });

  // Fetch voice profiles to see active profile
  const { data: profiles = [] } = useQuery<IVoiceProfile[]>({
    queryKey: ['voiceProfiles'],
    queryFn: async () => {
      const response = await api.get('/voice');
      return response.data;
    },
  });

  const activeVoice = profiles.find((p) => p.isActive) || { name: 'Default Assistant', provider: 'System' };
  const recentChats = chats.slice(0, 5);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold mb-1">
              <Sparkles className="h-4 w-4" />
              <span>Workspace Overview</span>
            </div>
            <h1 className="font-display font-extrabold text-3xl tracking-tight">Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">
              Quick statistics, active voice config, and recent conversational history logs.
            </p>
          </div>
          <button
            onClick={() => navigate('/chat')}
            className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 transition-all font-semibold shadow-[0_0_20px_rgba(147,51,234,0.3)]"
          >
            <Mic className="h-5 w-5" />
            <span>Launch Voice Chat</span>
          </button>
        </div>

        {/* Stats Grid */}
        {statsLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Conversations count */}
            <div className="glassmorphism-card p-6 rounded-3xl border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Conversations</span>
                <h3 className="font-display font-black text-2xl text-white mt-1">
                  {stats?.totalConversations || 0}
                </h3>
              </div>
              <div className="p-3 bg-purple-600/10 border border-purple-500/20 rounded-2xl text-purple-400">
                <MessageSquare className="h-6 w-6" />
              </div>
            </div>

            {/* Total messages count */}
            <div className="glassmorphism-card p-6 rounded-3xl border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Messages</span>
                <h3 className="font-display font-black text-2xl text-white mt-1">
                  {stats?.totalMessages || 0}
                </h3>
              </div>
              <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-2xl text-blue-400">
                <MessageCircle className="h-6 w-6" />
              </div>
            </div>

            {/* Cloned voice profiles */}
            <div className="glassmorphism-card p-6 rounded-3xl border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Voice Profiles</span>
                <h3 className="font-display font-black text-2xl text-white mt-1">
                  {stats?.totalVoiceProfiles || 0}
                </h3>
              </div>
              <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl text-indigo-400">
                <Music className="h-6 w-6" />
              </div>
            </div>

            {/* Usage Minutes */}
            <div className="glassmorphism-card p-6 rounded-3xl border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Audio Generated</span>
                <h3 className="font-display font-black text-2xl text-white mt-1">
                  {stats?.usageMinutes || 0} min
                </h3>
              </div>
              <div className="p-3 bg-green-600/10 border border-green-500/20 rounded-2xl text-green-400">
                <Clock className="h-6 w-6" />
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Main layout: Left (Recent Chats) - Right (Active Voice) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Conversations */}
          <div className="lg:col-span-2 glassmorphism-card p-6 rounded-3xl border border-white/5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-bold text-lg text-white">Recent Conversations</h3>
              <button
                onClick={() => navigate('/history')}
                className="flex items-center space-x-1 text-xs font-semibold text-purple-400 hover:text-purple-300 transition"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {chatsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
              </div>
            ) : recentChats.length === 0 ? (
              <div className="text-center py-10 text-xs text-gray-500 border border-dashed border-white/5 rounded-2xl">
                No recent conversations found. Start by chatting with the assistant!
              </div>
            ) : (
              <div className="space-y-3">
                {recentChats.map((chat) => (
                  <div
                    key={chat._id}
                    onClick={() => {
                      navigate('/chat');
                      // set active chat logic can be wired or loaded inside Chat page route
                    }}
                    className="flex justify-between items-center p-4 bg-[#0a0d14] border border-white/5 hover:border-white/10 rounded-2xl cursor-pointer transition"
                  >
                    <div className="flex items-center space-x-3 truncate">
                      <div className="p-2 bg-purple-600/10 border border-purple-500/20 rounded-xl text-purple-400">
                        <MessageSquare className="h-4.5 w-4.5" />
                      </div>
                      <span className="text-sm font-semibold truncate text-gray-200">{chat.title}</span>
                    </div>
                    <span className="text-xs text-gray-500 shrink-0 font-medium">
                      {new Date(chat.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Voice Info & Tips */}
          <div className="glassmorphism-card p-6 rounded-3xl border border-white/5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h3 className="font-display font-bold text-lg text-white">Active Profile</h3>
              <div className="p-4 bg-[#0a0d14] border border-white/5 rounded-2xl space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-indigo-600/10 border border-indigo-500/20 rounded-xl text-indigo-400">
                    <Music className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-200">{activeVoice.name}</h4>
                    <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">
                      {activeVoice.provider} Provider
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed pt-1">
                  This voice profile is currently selected. The assistant will formulate all vocal responses using this voice.
                </p>
              </div>
            </div>

            {/* Quick Tip */}
            <div className="p-4 bg-purple-600/5 border border-purple-500/10 rounded-2xl text-xs text-gray-400 space-y-1.5 leading-relaxed">
              <div className="flex items-center space-x-1.5 font-bold text-purple-300">
                <Sparkles className="h-4 w-4" />
                <span>Quick Tip</span>
              </div>
              <p>
                Clone multiple voices inside the <strong className="text-white">Voice Studio</strong> to represent different assistant personas or language speakers, then switch active profiles instantly!
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
