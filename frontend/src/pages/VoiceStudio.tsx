import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import Layout from '../components/Layout';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import type { IVoiceProfile } from '../../../shared/types';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Music,
  Plus,
  Mic,
  Square,
  Upload,
  Play,
  Pause,
  Trash2,
  Check,
  CheckCircle,
  AlertCircle,
  Loader2,
  Volume2,
  X,
  Sparkles
} from 'lucide-react';

interface NewVoiceForm {
  name: string;
  description: string;
}

const VoiceStudio: React.FC = () => {
  const queryClient = useQueryClient();
  const { isRecording, duration, audioBlob, audioUrl: recordedAudioUrl, startRecording, stopRecording, resetRecorder } = useVoiceRecorder();
  const { isPlaying, activeUrl, toggle: togglePlayback } = useAudioPlayer();

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<NewVoiceForm>({ name: '', description: '' });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [recordedClips, setRecordedClips] = useState<{ blob: Blob; url: string; name: string }[]>([]);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(false);
  const [creationMode, setCreationMode] = useState<'upload' | 'id'>('upload');
  const [customVoiceIdInput, setCustomVoiceIdInput] = useState('');
  const [customProvider, setCustomProvider] = useState<'elevenlabs' | 'gradium'>('elevenlabs');

  // Fetch voice profiles
  const { data: profiles = [], isLoading } = useQuery<IVoiceProfile[]>({
    queryKey: ['voiceProfiles'],
    queryFn: async () => {
      const response = await api.get('/voice');
      return response.data;
    },
  });

  // Activate voice profile mutation
  const activateMutation = useMutation({
    mutationFn: async (voiceId: string) => {
      await api.post('/voice/activate', { voiceId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voiceProfiles'] });
    },
  });

  // Delete voice profile mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/voice/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['voiceProfiles'] });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...filesArray]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveRecording = () => {
    if (audioBlob && recordedAudioUrl) {
      const name = `Recording Sample #${recordedClips.length + 1}`;
      setRecordedClips((prev) => [...prev, { blob: audioBlob, url: recordedAudioUrl, name }]);
      resetRecorder();
    }
  };

  const removeRecordedClip = (index: number) => {
    const clip = recordedClips[index];
    if (clip) {
      URL.revokeObjectURL(clip.url);
    }
    setRecordedClips((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Voice profile name is required');
      return;
    }

    if (creationMode === 'id') {
      if (!customVoiceIdInput.trim()) {
        setError(`${customProvider === 'elevenlabs' ? 'ElevenLabs' : 'Gradium'} Voice ID is required`);
        return;
      }
    } else {
      if (selectedFiles.length === 0 && recordedClips.length === 0) {
        setError('Please provide at least one audio sample (upload or recording)');
        return;
      }
    }

    setUploadProgress(true);

    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('description', form.description);

      if (creationMode === 'id') {
        formData.append('voiceId', customVoiceIdInput.trim());
        formData.append('provider', customProvider);
      } else {
        // Append files uploaded via file selector
        selectedFiles.forEach((file) => {
          formData.append('files', file);
        });

        // Append recorded clips
        recordedClips.forEach((clip, index) => {
          const file = new File([clip.blob], `recording-${index}.webm`, { type: clip.blob.type });
          formData.append('files', file);
        });
      }

      await api.post('/voice', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Reset form and close modal
      setForm({ name: '', description: '' });
      setCustomVoiceIdInput('');
      setCreationMode('upload');
      setSelectedFiles([]);
      recordedClips.forEach((c) => URL.revokeObjectURL(c.url));
      setRecordedClips([]);
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['voiceProfiles'] });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to clone voice');
    } finally {
      setUploadProgress(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold mb-1">
              <Sparkles className="h-4 w-4" />
              <span>Voice Manager</span>
            </div>
            <h1 className="font-display font-extrabold text-3xl tracking-tight">Voice Studio</h1>
            <p className="text-gray-400 text-sm mt-1">
              Create and manage cloned voice profiles. Activate a voice to use it in your conversations.
            </p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center space-x-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 transition-all font-semibold shadow-[0_0_20px_rgba(147,51,234,0.3)]"
          >
            <Plus className="h-5 w-5" />
            <span>Clone New Voice</span>
          </button>
        </div>

        {/* Profiles Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-10 w-10 text-purple-500 animate-spin mb-4" />
            <span className="text-gray-400 text-sm">Loading voice profiles...</span>
          </div>
        ) : profiles.length === 0 ? (
          <div className="glassmorphism p-12 rounded-3xl border border-white/5 text-center max-w-xl mx-auto space-y-6">
            <div className="p-4 bg-white/5 border border-white/5 rounded-full inline-block">
              <Music className="h-10 w-10 text-purple-400" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display font-semibold text-lg">No custom voices cloned yet</h3>
              <p className="text-gray-400 text-sm max-w-md mx-auto">
                Upload recordings or record your voice directly. Once cloned, the assistant will reply in your voice.
              </p>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="px-6 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition font-semibold"
            >
              Get Started
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Standard Default Voice Card */}
            <div className={`glassmorphism-card p-6 rounded-3xl border transition-all duration-300 relative ${
              profiles.every(p => !p.isActive)
                ? 'border-purple-500 glow-purple bg-purple-950/5'
                : 'border-white/5 hover:border-white/10'
            }`}>
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-purple-600/10 border border-purple-500/20 rounded-2xl">
                  <Volume2 className="h-5 w-5 text-purple-400" />
                </div>
                {profiles.every(p => !p.isActive) ? (
                  <span className="flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                    <Check className="h-3.5 w-3.5" />
                    <span>Active</span>
                  </span>
                ) : (
                  <button
                    onClick={() => activateMutation.mutate('default')}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/5 transition"
                  >
                    Activate
                  </button>
                )}
              </div>
              <h3 className="font-display font-bold text-lg text-white">Default Assistant</h3>
              <p className="text-gray-400 text-xs mt-1.5 leading-relaxed min-h-[40px]">
                Standard helpful system synthesizer voice profile. Works out-of-the-box.
              </p>
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-gray-500 font-medium">
                <span>System Voice</span>
                <span>Ready</span>
              </div>
            </div>

            {/* Cloned Custom Voice Cards */}
            {profiles.map((profile) => {
              const isProfilePlaying = isPlaying && profile.sampleUrls.includes(activeUrl || '');
              return (
                <div
                  key={profile._id}
                  className={`glassmorphism-card p-6 rounded-3xl border transition-all duration-300 relative ${
                    profile.isActive
                      ? 'border-purple-500 glow-purple bg-purple-950/5'
                      : 'border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl">
                      <Music className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div className="flex items-center space-x-2">
                      {profile.isActive ? (
                        <span className="flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                          <Check className="h-3.5 w-3.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => activateMutation.mutate(profile.voiceId)}
                          className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/5 transition"
                        >
                          Activate
                        </button>
                      )}
                      <button
                        onClick={() => deleteMutation.mutate(profile._id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 transition hover:bg-red-950/10 rounded-lg"
                        title="Delete Profile"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg text-white truncate">{profile.name}</h3>
                  <p className="text-gray-400 text-xs mt-1.5 leading-relaxed min-h-[40px] line-clamp-2">
                    {profile.description || 'No description provided.'}
                  </p>

                  <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                    <button
                      onClick={() => profile.sampleUrls[0] && togglePlayback(profile.sampleUrls[0])}
                      className="flex items-center space-x-1.5 text-xs font-semibold text-purple-400 hover:text-purple-300 transition"
                      disabled={profile.sampleUrls.length === 0}
                    >
                      {isProfilePlaying ? (
                        <>
                          <Pause className="h-4.5 w-4.5 fill-purple-400" />
                          <span>Pause Preview</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4.5 w-4.5 fill-purple-400" />
                          <span>Preview Sample</span>
                        </>
                      )}
                    </button>
                    <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                      {profile.provider === 'elevenlabs' ? 'ElevenLabs' : 'Fallback'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Clone New Voice Modal */}
        <AnimatePresence>
          {modalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-2xl bg-[#090c15] border border-white/10 rounded-3xl p-6 md:p-8 overflow-y-auto max-h-[90vh] shadow-2xl relative"
              >
                {/* Close Button */}
                <button
                  onClick={() => setModalOpen(false)}
                  className="absolute top-6 right-6 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="mb-6">
                  <h2 className="font-display font-extrabold text-2xl">Clone Custom Voice</h2>
                  <p className="text-gray-400 text-sm mt-1">
                    Upload voice recordings or record sample clips. The more audio files, the better the clone.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <div className="flex items-center space-x-2 bg-red-950/30 border border-red-500/30 p-4 rounded-2xl text-red-200 text-sm">
                      <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Text Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Voice Name</label>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200"
                        placeholder="e.g. My Custom Voice"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</label>
                      <input
                        type="text"
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200"
                        placeholder="e.g. Cloned from mic recordings"
                      />
                    </div>
                  </div>

                  {/* Tab selectors */}
                  <div className="flex border-b border-white/5 pb-2 mb-4 space-x-4">
                    <button
                      type="button"
                      onClick={() => setCreationMode('upload')}
                      className={`pb-2 text-sm font-semibold border-b-2 px-1 transition-all duration-200 ${
                        creationMode === 'upload'
                          ? 'border-purple-500 text-purple-400 font-bold'
                          : 'border-transparent text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      Record/Upload Samples
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreationMode('id')}
                      className={`pb-2 text-sm font-semibold border-b-2 px-1 transition-all duration-200 ${
                        creationMode === 'id'
                          ? 'border-purple-500 text-purple-400 font-bold'
                          : 'border-transparent text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      Paste Custom Voice ID
                    </button>
                  </div>

                  {creationMode === 'id' ? (
                    <div className="bg-white/5 border border-white/5 rounded-3xl p-6 space-y-4">
                      <h3 className="text-sm font-semibold flex items-center space-x-2 text-purple-400">
                        <Sparkles className="h-4.5 w-4.5" />
                        <span>Link Existing Custom Voice ID</span>
                      </h3>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Voice Provider</label>
                        <select
                          value={customProvider}
                          onChange={(e) => setCustomProvider(e.target.value as 'elevenlabs' | 'gradium')}
                          className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none transition-all duration-200"
                        >
                          <option value="elevenlabs">ElevenLabs</option>
                          <option value="gradium">Gradium AI</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                          {customProvider === 'elevenlabs' ? 'ElevenLabs Voice ID' : 'Gradium Voice UID'}
                        </label>
                        <input
                          type="text"
                          value={customVoiceIdInput}
                          onChange={(e) => setCustomVoiceIdInput(e.target.value)}
                          className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3.5 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200"
                          placeholder={customProvider === 'elevenlabs' ? 'e.g. 21m00Tcm4TlvDq8ikWAM' : 'e.g. lgqTA2WqH7a4s_jo'}
                          required={creationMode === 'id'}
                        />
                        <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
                          {customProvider === 'elevenlabs' ? (
                            <>
                              You can clone your voice directly inside the <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline font-semibold">ElevenLabs Web Dashboard</a>. Once cloned, copy its <strong>Voice ID</strong> and paste it here!
                            </>
                          ) : (
                            <>
                              You can clone your voice directly inside the <a href="https://gradium.ai" target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline font-semibold">Gradium Studio Dashboard</a>. Once cloned, copy its <strong>Voice ID / UID</strong> and paste it here!
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Step 1: Record from Mic */}
                      <div className="bg-white/5 border border-white/5 rounded-3xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold flex items-center space-x-2">
                          <Mic className="h-4.5 w-4.5 text-purple-400" />
                          <span>Record Directly from Mic</span>
                        </h3>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-[#0b0e17] border border-white/5 rounded-2xl">
                          <div className="flex items-center space-x-3">
                            {isRecording ? (
                              <div className="flex items-center space-x-2 text-red-500">
                                <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                                <span className="font-mono text-sm font-semibold">Recording... ({formatDuration(duration)})</span>
                              </div>
                            ) : recordedAudioUrl ? (
                              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Recording Clip Ready</span>
                            ) : (
                              <span className="text-xs text-gray-500">Click start to record voice sample</span>
                            )}
                          </div>

                          <div className="flex items-center space-x-2">
                            {isRecording ? (
                              <button
                                type="button"
                                onClick={stopRecording}
                                className="flex items-center space-x-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-semibold transition"
                              >
                                <Square className="h-3.5 w-3.5 fill-white" />
                                <span>Stop</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={startRecording}
                                className="flex items-center space-x-1.5 px-4 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 rounded-xl text-xs font-semibold transition"
                              >
                                <Mic className="h-3.5 w-3.5" />
                                <span>Start Recording</span>
                              </button>
                            )}

                            {recordedAudioUrl && !isRecording && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => togglePlayback(recordedAudioUrl)}
                                  className="p-2 bg-white/5 border border-white/5 text-gray-300 hover:text-white rounded-xl"
                                  title="Listen Preview"
                                >
                                  {isPlaying && activeUrl === recordedAudioUrl ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSaveRecording}
                                  className="flex items-center space-x-1 px-3 py-2 bg-purple-600 text-white text-xs font-semibold rounded-xl"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Add Clip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={resetRecorder}
                                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-950/10 rounded-xl"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Step 2: Upload Files */}
                      <div className="bg-white/5 border border-white/5 rounded-3xl p-5 space-y-4">
                        <h3 className="text-sm font-semibold flex items-center space-x-2">
                          <Upload className="h-4.5 w-4.5 text-indigo-400" />
                          <span>Upload Pre-recorded Audio Files</span>
                        </h3>

                        <label className="flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-purple-500/40 hover:bg-white/5 transition-all py-8 rounded-2xl cursor-pointer">
                          <Upload className="h-8 w-8 text-gray-400 mb-2" />
                          <span className="text-sm font-medium">Click to select files</span>
                          <span className="text-xs text-gray-500 mt-1">Supports MP3, WAV or WEBM up to 10MB</span>
                          <input
                            type="file"
                            multiple
                            accept="audio/mp3,audio/mpeg,audio/wav,audio/webm"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>

                        {/* Selected & Recorded Samples List */}
                        {(selectedFiles.length > 0 || recordedClips.length > 0) && (
                          <div className="space-y-2 mt-4">
                            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Samples to upload ({selectedFiles.length + recordedClips.length})</h4>
                            <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                              {/* File list */}
                              {selectedFiles.map((file, idx) => (
                                <div key={`file-${idx}`} className="flex justify-between items-center bg-[#0b0e17] border border-white/5 px-3 py-2 rounded-xl text-xs">
                                  <span className="truncate text-gray-300 font-medium">{file.name}</span>
                                  <div className="flex items-center space-x-2 shrink-0">
                                    <span className="text-gray-500 font-mono">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                                    <button
                                      type="button"
                                      onClick={() => removeFile(idx)}
                                      className="text-gray-400 hover:text-red-400 transition"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ))}

                              {/* Recorded clips list */}
                              {recordedClips.map((clip, idx) => (
                                <div key={`rec-${idx}`} className="flex justify-between items-center bg-purple-950/10 border border-purple-500/10 px-3 py-2 rounded-xl text-xs">
                                  <span className="truncate text-purple-300 font-medium">{clip.name}</span>
                                  <div className="flex items-center space-x-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => togglePlayback(clip.url)}
                                      className="text-purple-400 hover:text-purple-300 transition"
                                    >
                                      {isPlaying && activeUrl === clip.url ? <Pause className="h-4.5 w-4.5 fill-purple-400" /> : <Play className="h-4.5 w-4.5 fill-purple-400" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeRecordedClip(idx)}
                                      className="text-gray-400 hover:text-red-400 transition"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* Submit buttons */}
                  <div className="flex items-center justify-end space-x-3 pt-4 border-t border-white/5">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-5 py-3 rounded-2xl bg-white/5 border border-white/5 text-gray-300 hover:bg-white/10 transition font-semibold text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={uploadProgress}
                      className="flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(147,51,234,0.3)]"
                    >
                      {uploadProgress ? (
                        <>
                          <Loader2 className="h-4.5 w-4.5 animate-spin" />
                          <span>Cloning Voice...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4.5 w-4.5" />
                          <span>Clone Voice Profile</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
};

export default VoiceStudio;
