import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import Layout from '../components/Layout';
import Waveform from '../components/Waveform';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import type { IChat, IMessage, ISettings } from '../../../shared/types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Mic,
  Send,
  Volume2,
  VolumeX,
  Keyboard,
  Compass,
  ArrowLeft,
  Search,
  Plus,
  Loader2,
  Trash2,
  CheckCircle,
  Copy,
  Download,
  AlertCircle,
  Pin,
  Star,
  Square
} from 'lucide-react';

const Chat: React.FC = () => {
  const queryClient = useQueryClient();
  const { isRecording, duration, audioBlob, startRecording, stopRecording, resetRecorder } = useVoiceRecorder();

  // Chat Mode: 'text' or 'voice' (ChatGPT Voice Mode layout)
  const [chatMode, setChatMode] = useState<'text' | 'voice'>('text');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [textInput, setTextInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const [autoListen, setAutoListen] = useState(true);
  const [streamingText, setStreamingText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Audio Playback references
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch settings
  const { data: settings } = useQuery<ISettings>({
    queryKey: ['settings'],
    queryFn: async () => {
      const response = await api.get('/settings');
      return response.data;
    },
  });

  // Fetch chats list
  const { data: chats = [], isLoading: chatsLoading } = useQuery<IChat[]>({
    queryKey: ['chats'],
    queryFn: async () => {
      const response = await api.get('/chat');
      return response.data;
    },
  });

  // Fetch messages in active chat
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<IMessage[]>({
    queryKey: ['messages', activeChatId],
    queryFn: async () => {
      if (!activeChatId) return [];
      const response = await api.get(`/chat/${activeChatId}/messages`);
      return response.data;
    },
    enabled: !!activeChatId,
  });

  // Create Chat Mutation
  const createChatMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/chat', { title: 'New Conversation' });
      return response.data;
    },
    onSuccess: (newChat) => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      setActiveChatId(newChat._id);
      setChatMode('text');
    },
  });

  // Delete Chat Mutation
  const deleteChatMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.delete(`/chat/${chatId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      if (activeChatId) {
        setActiveChatId(null);
      }
    },
  });

  // Pin Chat Mutation
  const pinMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.put(`/history/${chatId}/pin`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Favorite Chat Mutation
  const favoriteMutation = useMutation({
    mutationFn: async (chatId: string) => {
      await api.put(`/history/${chatId}/favorite`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
  });

  // Auto-scroll messages to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  // Clean up audio playback on unmount
  useEffect(() => {
    return () => {
      stopVoicePlayback();
    };
  }, []);

  // Interruption handling (Stop playback instantly when user taps mic to speak)
  const handleInterrupt = () => {
    stopVoicePlayback();
    setStatus('idle');
  };

  // Keyboard Shortcuts hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is typing in input, don't trigger shortcuts
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') {
        return;
      }

      if (e.key === ' ' && activeChatId) {
        e.preventDefault();
        if (status === 'listening') {
          handleStopListening();
        } else if (status === 'idle') {
          handleStartListening();
        }
      }

      if (e.key === 'Escape') {
        handleInterrupt();
      }

      if (e.ctrlKey && e.key === 'm') {
        e.preventDefault();
        setChatMode((prev) => (prev === 'text' ? 'voice' : 'text'));
        handleInterrupt();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [status, chatMode, activeChatId]);

  const stopVoicePlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    window.speechSynthesis.cancel();
  };

  // Speak assistant text using either generated audio URL or Web Speech API fallback
  const speakText = (text: string, audioUrl?: string) => {
    stopVoicePlayback();

    if (audioUrl) {
      setStatus('speaking');
      const audio = new Audio(audioUrl);
      audioPlayerRef.current = audio;

      // Handle speech speed setting
      const speed = settings?.speakingSpeed || 1.0;
      audio.playbackRate = speed;

      audio.play().catch((err) => {
        console.warn('Playback failed, reverting to local speech synthesis:', err);
        localSpeechSynthesisFallback(text);
      });

      audio.onended = () => {
        setStatus('idle');
        if (chatMode === 'voice' && autoListen) {
          triggerAutoListening();
        }
      };
    } else {
      localSpeechSynthesisFallback(text);
    }
  };

  const localSpeechSynthesisFallback = (text: string) => {
    setStatus('speaking');
    const utterance = new SpeechSynthesisUtterance(text);
    const speed = settings?.speakingSpeed || 1.0;
    utterance.rate = speed;

    utterance.onend = () => {
      setStatus('idle');
      if (chatMode === 'voice' && autoListen) {
        triggerAutoListening();
      }
    };

    utterance.onerror = (e) => {
      console.error('Speech synthesis error:', e);
      setStatus('idle');
    };

    window.speechSynthesis.speak(utterance);
  };

  const triggerAutoListening = () => {
    setTimeout(() => {
      handleStartListening();
    }, 500);
  };

  // Start Mic Recording
  const handleStartListening = () => {
    handleInterrupt();
    setStatus('listening');
    startRecording();
  };

  // Stop Mic Recording and send to STT
  const handleStopListening = async () => {
    stopRecording();
    setStatus('processing');
  };

  // Send voice chunk to backend for Speech-To-Text & completion
  useEffect(() => {
    const processVoiceSubmission = async () => {
      if (!audioBlob || status !== 'processing' || !activeChatId) return;

      try {
        // 1. Upload audio clip to STT endpoint
        const formData = new FormData();
        formData.append('audio', audioBlob, 'input.webm');

        const sttResponse = await api.post('/stt', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        const transcribedText = sttResponse.data.text;
        if (!transcribedText || transcribedText.trim() === '') {
          setStatus('idle');
          resetRecorder();
          return;
        }

        // 2. Submit transcribed text to SSE completion
        await sendTextMessage(transcribedText);
      } catch (err: any) {
        console.error('STT Voice processing error:', err);
        setStatus('idle');
        alert('Voice recognition failed. Check API key configurations.');
      } finally {
        resetRecorder();
      }
    };

    processVoiceSubmission();
  }, [audioBlob, status]);

  // Send standard text message & stream response
  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || !activeChatId) return;

    const message = textInput;
    setTextInput('');
    sendTextMessage(message);
  };

  const sendTextMessage = async (text: string) => {
    if (!activeChatId) return;
    setStatus('processing');
    setStreamingText('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${api.defaults.baseURL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          chatId: activeChatId,
          messageText: text,
        }),
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported');
      }

      // Read SSE stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let replyAccumulator = '';

      // Invalidate chats list queries to update title immediately
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      // Refetch messages list to append user's typed message
      refetchMessages();

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter((l) => l.trim() !== '');

          for (const line of lines) {
            const cleanLine = line.replace(/^data: /, '');
            if (cleanLine === '[DONE]') break;

            try {
              const parsed = JSON.parse(cleanLine);
              if (parsed.text) {
                replyAccumulator += parsed.text;
                setStreamingText(replyAccumulator);
              }
              if (parsed.done) {
                // Final response details
                refetchMessages();
                setStreamingText('');
                speakText(replyAccumulator, parsed.audioUrl);
              }
            } catch (err) {
              // chunk boundaries
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Chat response streaming error:', err);
      setStatus('idle');
      alert('Error fetching response. Please configure settings and try again.');
    }
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeChat = chats.find((c) => c._id === activeChatId);

  return (
    <Layout>
      <div className="flex h-[calc(100vh-120px)] border border-white/5 bg-[#080b13]/55 rounded-3xl overflow-hidden glassmorphism">
        {/* Sidebar: Chats list */}
        <aside className="w-80 border-r border-white/5 flex flex-col bg-[#06080e]/45 shrink-0">
          {/* Header & New Chat button */}
          <div className="p-4 border-b border-white/5 space-y-3">
            <button
              onClick={() => createChatMutation.mutate()}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-purple-600/10 border border-purple-500/20 text-purple-300 hover:bg-purple-600 hover:text-white rounded-2xl text-sm font-semibold transition"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>New Conversation</span>
            </button>
            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                className="w-full bg-[#0a0d15] border border-white/5 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-purple-500 transition"
              />
            </div>
          </div>

          {/* Conversations scrolling */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {chatsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-purple-500" />
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="text-center text-xs text-gray-500 py-10">No chats found</div>
            ) : (
              filteredChats.map((chat) => (
                <div
                  key={chat._id}
                  onClick={() => {
                    setActiveChatId(chat._id);
                    setChatMode('text');
                    handleInterrupt();
                  }}
                  className={`group flex items-center justify-between p-3 rounded-2xl cursor-pointer transition text-left ${
                    chat._id === activeChatId
                      ? 'bg-purple-600/15 border border-purple-500/20'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                    <MessageSquare className={`h-4.5 w-4.5 ${chat._id === activeChatId ? 'text-purple-400' : 'text-gray-500'}`} />
                    <span className={`text-xs font-medium truncate ${chat._id === activeChatId ? 'text-white' : 'text-gray-300'}`}>
                      {chat.title}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        pinMutation.mutate(chat._id);
                      }}
                      className={`p-1 rounded hover:bg-white/5 ${chat.isPinned ? 'text-purple-400' : 'text-gray-500'}`}
                      title={chat.isPinned ? 'Unpin Chat' : 'Pin Chat'}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        favoriteMutation.mutate(chat._id);
                      }}
                      className={`p-1 rounded hover:bg-white/5 ${chat.isFavorite ? 'text-yellow-500' : 'text-gray-500'}`}
                      title={chat.isFavorite ? 'Remove Favorite' : 'Add Favorite'}
                    >
                      <Star className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteChatMutation.mutate(chat._id);
                      }}
                      className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-red-950/10"
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Chat Window Panel */}
        <section className="flex-1 flex flex-col bg-slate-950/10 min-w-0">
          {!activeChatId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-4">
              <div className="p-4 bg-purple-600/10 border border-purple-500/20 rounded-full">
                <Compass className="h-8 w-8 text-purple-400" />
              </div>
              <h3 className="font-display font-semibold text-lg">No active conversation</h3>
              <p className="text-gray-400 text-sm max-w-sm">
                Select a conversation from the sidebar or start a new chat to begin speaking.
              </p>
              <button
                onClick={() => createChatMutation.mutate()}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold transition"
              >
                Create Chat
              </button>
            </div>
          ) : chatMode === 'text' ? (
            /* TEXT CHAT MODE LAYOUT */
            <>
              {/* Text Header */}
              <header className="p-4 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#080b13]/40">
                <div>
                  <h3 className="font-display font-bold text-sm text-gray-200">{activeChat?.title}</h3>
                  <div className="flex items-center space-x-1 mt-0.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${status !== 'idle' ? 'bg-purple-500 animate-pulse' : 'bg-green-500'}`} />
                    <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                      {status === 'idle' ? 'Ready' : status}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setChatMode('voice')}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-purple-600/10 border border-purple-500/20 text-purple-300 hover:bg-purple-600 hover:text-white rounded-xl text-xs font-semibold transition"
                >
                  <Mic className="h-4 w-4" />
                  <span>Voice Mode</span>
                </button>
              </header>

              {/* Messages Body */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
                {messagesLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 text-sm space-y-2">
                    <MessageSquare className="h-8 w-8 text-gray-600" />
                    <span>Send a message to start conversing</span>
                  </div>
                ) : (
                  <>
                    {messages.map((msg) => (
                      <div
                        key={msg._id}
                        className={`flex flex-col max-w-[80%] ${
                          msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        <div
                          className={`px-4.5 py-3 rounded-3xl text-sm leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-purple-600 text-white rounded-tr-sm shadow-md'
                              : 'bg-white/5 border border-white/5 text-gray-200 rounded-tl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        <div className="flex items-center space-x-2 mt-1.5 text-[10px] text-gray-500 font-medium px-2">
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
                                <Copy className="h-3 w-3" />
                                <span>{copiedId === msg._id ? 'Copied!' : 'Copy'}</span>
                              </button>
                              {msg.audioUrl && (
                                <>
                                  <span>•</span>
                                  <a
                                    href={msg.audioUrl}
                                    download={`aura-speech-${msg._id}.mp3`}
                                    className="hover:text-white transition flex items-center space-x-0.5"
                                    title="Download Audio File"
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>Audio</span>
                                  </a>
                                  <span>•</span>
                                  <button
                                    onClick={() => speakText(msg.text, msg.audioUrl)}
                                    className="hover:text-white transition"
                                  >
                                    <Volume2 className="h-3 w-3" />
                                  </button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Live Streaming Text Block */}
                    {streamingText && (
                      <div className="flex flex-col max-w-[80%] mr-auto items-start">
                        <div className="px-4.5 py-3 rounded-3xl text-sm leading-relaxed bg-white/5 border border-purple-500/20 text-gray-200 rounded-tl-sm">
                          <p className="whitespace-pre-wrap">{streamingText}</p>
                        </div>
                        <div className="flex items-center space-x-2 mt-1.5 text-[10px] text-gray-500 px-2 font-medium">
                          <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-ping" />
                          <span>Streaming Assistant...</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Text Input Footer */}
              <footer className="p-4 border-t border-white/5 shrink-0 bg-[#080b13]/40">
                <form onSubmit={handleTextSubmit} className="flex space-x-2">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-[#0b0e17] border border-white/5 focus:border-purple-500 rounded-2xl px-5 py-3.5 text-sm text-white focus:outline-none transition"
                  />
                  {status === 'speaking' ? (
                    <button
                      type="button"
                      onClick={handleInterrupt}
                      className="p-3.5 bg-red-600/10 border border-red-500/20 text-red-300 hover:bg-red-600 hover:text-white rounded-2xl transition"
                      title="Mute Assistant"
                    >
                      <VolumeX className="h-5 w-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setChatMode('voice');
                        handleStartListening();
                      }}
                      className="p-3.5 bg-white/5 border border-white/5 text-gray-400 hover:text-white rounded-2xl transition"
                      title="Record Voice"
                    >
                      <Mic className="h-5 w-5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="p-3.5 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl transition shadow-[0_0_15px_rgba(147,51,234,0.3)]"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </form>
              </footer>
            </>
          ) : (
            /* VOICE CHAT MODE LAYOUT (ChatGPT style) */
            <div className="flex-1 flex flex-col justify-between items-center p-8 bg-gradient-to-b from-[#080a12] via-[#05070c] to-[#080a12] relative overflow-hidden">
              {/* Voice Header */}
              <div className="w-full flex justify-between items-center shrink-0 z-10">
                <button
                  onClick={() => {
                    setChatMode('text');
                    handleInterrupt();
                  }}
                  className="flex items-center space-x-2 text-gray-400 hover:text-white text-sm font-semibold transition bg-white/5 border border-white/5 px-4 py-2 rounded-xl"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Exit Voice</span>
                </button>
                <div className="flex items-center space-x-4">
                  {/* Auto listening toggle */}
                  <label className="flex items-center space-x-2 cursor-pointer text-xs text-gray-400 font-semibold bg-white/5 px-3 py-2 rounded-xl border border-white/5">
                    <input
                      type="checkbox"
                      checked={autoListen}
                      onChange={(e) => setAutoListen(e.target.checked)}
                      className="rounded accent-purple-600"
                    />
                    <span>Auto Listen</span>
                  </label>
                </div>
              </div>

              {/* Central Glowing Waveform Orb */}
              <div className="flex-1 flex flex-col justify-center items-center w-full max-w-lg z-10 relative">
                {/* Status Badges */}
                <div className="mb-6 flex flex-col items-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={status}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      className={`inline-flex items-center space-x-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest ${
                        status === 'listening'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                          : status === 'processing'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : status === 'speaking'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          : 'bg-white/5 text-gray-500 border border-white/5'
                      }`}
                    >
                      {status === 'listening' ? (
                        <>
                          <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                          <span>Listening</span>
                        </>
                      ) : status === 'processing' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                          <span>Processing</span>
                        </>
                      ) : status === 'speaking' ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-purple-400 animate-bounce" />
                          <span>Assistant Speaking</span>
                        </>
                      ) : (
                        <span>Tap Mic to Talk</span>
                      )}
                    </motion.div>
                  </AnimatePresence>
                  {isRecording && (
                    <span className="font-mono text-xs text-red-400 mt-2 font-semibold">
                      {duration}s
                    </span>
                  )}
                </div>

                {/* Morphing Visualizer Container */}
                <div
                  onClick={handleInterrupt}
                  className={`w-64 h-64 rounded-full flex items-center justify-center cursor-pointer transition-all duration-500 relative border ${
                    status === 'listening'
                      ? 'border-red-500/40 bg-red-500/5 glow-red'
                      : status === 'speaking'
                      ? 'border-purple-500/40 bg-purple-500/5 glow-purple'
                      : 'border-white/5 bg-white/5 hover:border-white/10'
                  }`}
                  title="Click to interrupt"
                >
                  <Waveform status={status} />
                </div>

                <div className="mt-8 text-center text-xs text-gray-500 max-w-xs leading-relaxed font-sans">
                  {status === 'speaking'
                    ? 'Assistant is replying. Tap the glowing center circle to interrupt.'
                    : status === 'listening'
                    ? 'Speak naturally. Tap the Stop button below when finished.'
                    : 'Aura is listening. Switch back to keyboard text mode anytime.'}
                </div>
              </div>

              {/* Bottom Voice Controls */}
              <div className="w-full max-w-sm flex justify-center items-center gap-6 shrink-0 z-10">
                <button
                  onClick={() => setChatMode('text')}
                  className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white rounded-2xl transition"
                  title="Switch to Keyboard"
                >
                  <Keyboard className="h-6 w-6" />
                </button>

                {status === 'listening' ? (
                  <button
                    onClick={handleStopListening}
                    className="p-6 bg-red-600 hover:bg-red-500 text-white rounded-full transition shadow-[0_0_20px_rgba(239,68,68,0.4)] animate-pulse"
                    title="Stop Listening"
                  >
                    <Square className="h-8 w-8 fill-white" />
                  </button>
                ) : (
                  <button
                    onClick={handleStartListening}
                    disabled={status === 'processing'}
                    className={`p-6 text-white rounded-full transition ${
                      status === 'processing'
                        ? 'bg-gray-800 cursor-not-allowed text-gray-500'
                        : 'bg-purple-600 hover:bg-purple-500 shadow-[0_0_25px_rgba(147,51,234,0.4)] hover:scale-105'
                    }`}
                    title="Speak"
                  >
                    <Mic className="h-8 w-8" />
                  </button>
                )}

                <button
                  onClick={handleInterrupt}
                  className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 text-gray-400 hover:text-white rounded-2xl transition"
                  title="Interrupt Playback"
                  disabled={status !== 'speaking'}
                >
                  <VolumeX className="h-6 w-6" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Chat;
