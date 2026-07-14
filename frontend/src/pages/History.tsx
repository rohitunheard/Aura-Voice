import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import Layout from '../components/Layout';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import type { IChat, IMessage } from '../../../shared/types';
import {
  History as HistoryIcon,
  Search,
  MessageSquare,
  Trash2,
  Download,
  Play,
  Pause,
  Copy,
  Star,
  Pin,
  Loader2,
  Sparkles,
  ExternalLink,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

const History: React.FC = () => {
  const queryClient = useQueryClient();
  const { isPlaying, activeUrl, toggle: togglePlayback } = useAudioPlayer();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Fetch chats list
  const { data: chats = [], isLoading: chatsLoading } = useQuery<IChat[]>({
    queryKey: ['chats'],
    queryFn: async () => {
      const response = await api.get('/chat');
      return response.data;
    },
  });

  // Fetch messages for detail view
  const { data: messages = [], isLoading: messagesLoading } = useQuery<IMessage[]>({
    queryKey: ['messages', selectedChatId],
    queryFn: async () => {
      if (!selectedChatId) return [];
      const response = await api.get(`/chat/${selectedChatId}/messages`);
      return response.data;
    },
    enabled: !!selectedChatId,
  });

  // Delete chat mutation
  const deleteMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.delete(`/chat/${chatId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      if (selectedChatId) setSelectedChatId(null);
    },
  });

  // Pin chat mutation
  const pinMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.put(`/history/${chatId}/pin`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Favorite chat mutation
  const favoriteMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.put(`/history/${chatId}/favorite`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Filter conversations list
  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Copy response text
  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Export Chat history as Markdown file download
  const handleExportMarkdown = (chat: IChat) => {
    if (!messages || messages.length === 0) return;

    let content = `# Conversation: ${chat.title}\n`;
    content += `Date: ${new Date(chat.createdAt).toLocaleString()}\n\n`;
    content += `---\n\n`;

    messages.forEach((msg) => {
      const roleName = msg.sender === 'user' ? 'User' : 'Assistant';
      content += `### **${roleName}** (${new Date(msg.createdAt).toLocaleTimeString()}):\n`;
      content += `${msg.text}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${chat.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_transcript.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedChat = chats.find((c) => c._id === selectedChatId);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold mb-1">
            <Sparkles className="h-4 w-4" />
            <span>Archive Logs</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl tracking-tight">Conversation History</h1>
          <p className="text-gray-400 text-sm mt-1">
            Search previous chats, listen to voice outputs, toggle favorites, and export complete conversation transcripts.
          </p>
        </div>

        {/* Search bar */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 h-5 w-5 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chat contents..."
            className="w-full bg-[#0a0d15] border border-white/5 rounded-2xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500 transition"
          />
        </div>

        {/* Master-Detail Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Master List (Left Column) */}
          <div className="glassmorphism-card rounded-3xl border border-white/5 overflow-hidden flex flex-col max-h-[600px]">
            <div className="p-4 border-b border-white/5 shrink-0 bg-[#080b13]/40">
              <h3 className="text-sm font-bold text-gray-300">All Conversations ({filteredChats.length})</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {chatsLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="text-center py-10 text-xs text-gray-500">No chats found.</div>
              ) : (
                filteredChats.map((chat) => (
                  <div
                    key={chat._id}
                    onClick={() => setSelectedChatId(chat._id)}
                    className={`group flex items-center justify-between p-3 rounded-2xl cursor-pointer transition text-left ${
                      chat._id === selectedChatId
                        ? 'bg-purple-600/15 border border-purple-500/20'
                        : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      <div className="p-2 bg-slate-900 border border-white/5 rounded-xl text-gray-400 group-hover:text-purple-400 transition-colors">
                        <MessageSquare className="h-4.5 w-4.5" />
                      </div>
                      <div className="truncate">
                        <div className="text-sm font-semibold text-gray-200 truncate">{chat.title}</div>
                        <div className="text-[10px] text-gray-500 font-medium mt-0.5">
                          {new Date(chat.updatedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0 ml-2">
                      {chat.isPinned && <Pin className="h-3.5 w-3.5 text-purple-400" />}
                      {chat.isFavorite && <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />}
                      <ChevronRight className="h-4 w-4 text-gray-500 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Detail View (Right Column) */}
          <div className="lg:col-span-2 glassmorphism-card rounded-3xl border border-white/5 min-h-[400px] flex flex-col max-h-[600px]">
            {!selectedChatId ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
                <div className="p-4 bg-purple-600/10 border border-purple-500/20 rounded-full text-purple-400">
                  <HistoryIcon className="h-8 w-8" />
                </div>
                <h3 className="font-display font-semibold text-lg">No conversation selected</h3>
                <p className="text-gray-400 text-sm max-w-xs">
                  Click a conversation from the list to view its complete transcript logs.
                </p>
              </div>
            ) : (
              <>
                {/* Detail Header */}
                <header className="p-4 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#080b13]/40">
                  <div className="truncate pr-4">
                    <h3 className="font-display font-bold text-base text-gray-200 truncate">{selectedChat?.title}</h3>
                    <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                      Created: {new Date(selectedChat?.createdAt || '').toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => selectedChat && handleExportMarkdown(selectedChat)}
                      disabled={messages.length === 0}
                      className="p-2 text-gray-400 hover:text-white bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition"
                      title="Export transcript as Markdown"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => selectedChat && pinMutation.mutate(selectedChat._id)}
                      className={`p-2 border rounded-xl transition ${
                        selectedChat?.isPinned
                          ? 'bg-purple-600/20 text-purple-400 border-purple-500/30 hover:bg-purple-600/30'
                          : 'text-gray-400 bg-white/5 border-white/5 hover:bg-white/10'
                      }`}
                      title={selectedChat?.isPinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => selectedChat && favoriteMutation.mutate(selectedChat._id)}
                      className={`p-2 border rounded-xl transition ${
                        selectedChat?.isFavorite
                          ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30 hover:bg-yellow-500/30'
                          : 'text-gray-400 bg-white/5 border-white/5 hover:bg-white/10'
                      }`}
                      title={selectedChat?.isFavorite ? 'Remove Favorite' : 'Add Favorite'}
                    >
                      <Star className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => selectedChat && deleteMutation.mutate(selectedChat._id)}
                      className="p-2 text-gray-400 hover:text-red-400 bg-white/5 border border-white/5 hover:bg-red-950/15 rounded-xl transition"
                      title="Delete Conversation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </header>

                {/* Detail Messages body */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-10 text-xs text-gray-500">No messages in this chat.</div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg._id}
                        className={`flex flex-col max-w-[85%] ${
                          msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        <div
                          className={`px-4 py-3 rounded-2xl text-xs.5 leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-purple-600 text-white rounded-tr-sm'
                              : 'bg-white/5 border border-white/5 text-gray-200 rounded-tl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        <div className="flex items-center space-x-2 mt-1.5 text-[9px] text-gray-500 font-medium px-2">
                          <span>{msg.sender === 'user' ? 'You' : 'Assistant'}</span>
                          <span>•</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {msg.sender === 'assistant' && (
                            <>
                              <span>•</span>
                              <button
                                onClick={() => copyToClipboard(msg._id, msg.text)}
                                className="hover:text-white transition flex items-center space-x-0.5"
                              >
                                <Copy className="h-2.5 w-2.5" />
                                <span>{copiedId === msg._id ? 'Copied!' : 'Copy'}</span>
                              </button>
                              {msg.audioUrl && (
                                <>
                                  <span>•</span>
                                  <button
                                    onClick={() => togglePlayback(msg.audioUrl || '')}
                                    className="hover:text-white transition flex items-center space-x-0.5"
                                  >
                                    {isPlaying && activeUrl === msg.audioUrl ? (
                                      <>
                                        <Pause className="h-2.5 w-2.5 fill-current" />
                                        <span>Pause Speech</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="h-2.5 w-2.5 fill-current" />
                                        <span>Play Speech</span>
                                      </>
                                    )}
                                  </button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default History;
