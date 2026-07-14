import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import Layout from '../components/Layout';
import type { ISettings, IVoiceProfile } from '../../../shared/types';
import {
  Settings as SettingsIcon,
  Sliders,
  Sparkles,
  KeyRound,
  CheckCircle,
  AlertCircle,
  Loader2,
  Moon,
  Sun,
  Eye,
  EyeOff
} from 'lucide-react';

const Settings: React.FC = () => {
  const queryClient = useQueryClient();
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Password visibility for API keys input fields
  const [showOpenAiKey, setShowOpenAiKey] = useState(false);
  const [showElevenLabsKey, setShowElevenLabsKey] = useState(false);
  const [showGradiumKey, setShowGradiumKey] = useState(false);

  // Form states matching ISettings
  const [temperature, setTemperature] = useState(0.7);
  const [speakingSpeed, setSpeakingSpeed] = useState(1.0);
  const [aiPersonality, setAiPersonality] = useState('');
  const [activeVoiceId, setActiveVoiceId] = useState('default');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [useUserKeys, setUseUserKeys] = useState(false);
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [elevenlabsApiKey, setElevenlabsApiKey] = useState('');
  const [gradiumApiKey, setGradiumApiKey] = useState('');

  // Fetch Settings
  const { data: settingsData, isLoading: settingsLoading } = useQuery<ISettings>({
    queryKey: ['settings'],
    queryFn: async () => {
      const response = await api.get('/settings');
      return response.data;
    },
  });

  // Fetch voice profiles for dropdown
  const { data: profiles = [] } = useQuery<IVoiceProfile[]>({
    queryKey: ['voiceProfiles'],
    queryFn: async () => {
      const response = await api.get('/voice');
      return response.data;
    },
  });

  // Sync state with fetched settings
  useEffect(() => {
    if (settingsData) {
      setTemperature(settingsData.temperature);
      setSpeakingSpeed(settingsData.speakingSpeed);
      setAiPersonality(settingsData.aiPersonality);
      setActiveVoiceId(settingsData.activeVoiceId);
      setTheme(settingsData.theme);
      setUseUserKeys(settingsData.useUserKeys);
      setOpenaiApiKey(settingsData.openaiApiKey || '');
      setElevenlabsApiKey(settingsData.elevenlabsApiKey || '');
      setGradiumApiKey(settingsData.gradiumApiKey || '');
    }
  }, [settingsData]);

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (updatedSettings: any) => {
      const response = await api.put('/settings', updatedSettings);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['settings'], data);
      setSuccessMsg('Settings updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'Failed to update settings');
      setTimeout(() => setErrorMsg(''), 4000);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const payload: any = {
      temperature,
      speakingSpeed,
      aiPersonality,
      activeVoiceId,
      theme,
      useUserKeys,
    };

    // Only submit key values if they have changed and are not the masked placeholders
    if (openaiApiKey && openaiApiKey !== '••••••••••••••••') {
      payload.openaiApiKey = openaiApiKey;
    }
    if (elevenlabsApiKey && elevenlabsApiKey !== '••••••••••••••••') {
      payload.elevenlabsApiKey = elevenlabsApiKey;
    }
    if (gradiumApiKey && gradiumApiKey !== '••••••••••••••••') {
      payload.gradiumApiKey = gradiumApiKey;
    }

    updateSettingsMutation.mutate(payload);
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold mb-1">
            <SettingsIcon className="h-4 w-4" />
            <span>Preferences Panel</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl tracking-tight">Settings</h1>
          <p className="text-gray-400 text-sm mt-1">
            Configure system configurations, custom prompt engineering, voice speeds, and secure API keys.
          </p>
        </div>

        {settingsLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-10 w-10 text-purple-500 animate-spin mb-4" />
            <span className="text-gray-400 text-sm">Loading configurations...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
            {successMsg && (
              <div className="flex items-center space-x-2 bg-green-950/30 border border-green-500/30 p-4 rounded-2xl text-green-200 text-sm">
                <CheckCircle className="h-5 w-5 text-green-400 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center space-x-2 bg-red-950/30 border border-red-500/30 p-4 rounded-2xl text-red-200 text-sm">
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Block 1: AI Settings */}
            <div className="glassmorphism-card p-6 md:p-8 rounded-3xl border border-white/5 space-y-6">
              <h3 className="text-base font-bold flex items-center space-x-2 text-gray-200">
                <Sliders className="h-5 w-5 text-purple-400" />
                <span>Assistant Configurations</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Temperature slider */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-wider text-gray-400">
                    <span>Creativity (Temperature)</span>
                    <span className="font-mono text-purple-400">{temperature}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-full h-2 bg-white/5 border border-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500">
                    <span>Focused/Deterministic</span>
                    <span>Creative/Random</span>
                  </div>
                </div>

                {/* Speaking Speed slider */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-wider text-gray-400">
                    <span>Speaking Speed</span>
                    <span className="font-mono text-purple-400">{speakingSpeed}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={speakingSpeed}
                    onChange={(e) => setSpeakingSpeed(parseFloat(e.target.value))}
                    className="w-full h-2 bg-white/5 border border-white/5 rounded-lg appearance-none cursor-pointer accent-purple-600"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500">
                    <span>Slow</span>
                    <span>Fast</span>
                  </div>
                </div>

                {/* Dropdown Voice Profile Selection */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Voice Profile</label>
                  <select
                    value={activeVoiceId}
                    onChange={(e) => setActiveVoiceId(e.target.value)}
                    className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3.5 text-sm text-white focus:outline-none transition"
                  >
                    <option value="default">Default Browser Voice (Free Fallback)</option>
                    <option value="21m00Tcm4TlvDq8ikWAM">ElevenLabs - Rachel (Female)</option>
                    <option value="ErXwobaYiN019PkySvjV">ElevenLabs - Antoni (Male)</option>
                    <option value="EXAVITQu4vr4xnSDxMaL">ElevenLabs - Bella (Female)</option>
                    <option value="TxGEqn7nUa5To4laHzmx">ElevenLabs - Josh (Male)</option>
                    {profiles.map((profile) => (
                      <option key={profile.voiceId} value={profile.voiceId}>
                        {profile.name} ({profile.provider === 'elevenlabs' ? 'ElevenLabs' : profile.provider === 'gradium' ? 'Gradium' : 'Fallback'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Block 2: AI Personality */}
            <div className="glassmorphism-card p-6 md:p-8 rounded-3xl border border-white/5 space-y-4">
              <h3 className="text-base font-bold flex items-center space-x-2 text-gray-200">
                <Sparkles className="h-5 w-5 text-indigo-400" />
                <span>AI Personality Instructions (System Prompt)</span>
              </h3>
              <div className="space-y-1.5">
                <textarea
                  rows={4}
                  value={aiPersonality}
                  onChange={(e) => setAiPersonality(e.target.value)}
                  className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200"
                  placeholder="Define how your voice assistant should act, speak, and format their responses..."
                  required
                />
              </div>
            </div>

            {/* Block 3: API Keys Configuration */}
            <div className="glassmorphism-card p-6 md:p-8 rounded-3xl border border-white/5 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold flex items-center space-x-2 text-gray-200">
                  <KeyRound className="h-5 w-5 text-blue-400" />
                  <span>API Credentials Configuration</span>
                </h3>
                <label className="flex items-center space-x-2 cursor-pointer text-xs font-semibold text-gray-400 bg-white/5 border border-white/5 px-3 py-1.5 rounded-xl">
                  <input
                    type="checkbox"
                    checked={useUserKeys}
                    onChange={(e) => setUseUserKeys(e.target.checked)}
                    className="rounded accent-purple-600"
                  />
                  <span>Use My Own Keys</span>
                </label>
              </div>

              {useUserKeys && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {/* OpenAI API Key */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">OpenAI API Key</label>
                    <div className="relative">
                      <input
                        type={showOpenAiKey ? 'text' : 'password'}
                        value={openaiApiKey}
                        onChange={(e) => setOpenaiApiKey(e.target.value)}
                        className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl pl-4 pr-12 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200 font-mono"
                        placeholder="sk-proj-..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowOpenAiKey(!showOpenAiKey)}
                        className="absolute right-4 top-3 text-gray-500 hover:text-white"
                      >
                        {showOpenAiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* ElevenLabs API Key */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">ElevenLabs API Key</label>
                    <div className="relative">
                      <input
                        type={showElevenLabsKey ? 'text' : 'password'}
                        value={elevenlabsApiKey}
                        onChange={(e) => setElevenlabsApiKey(e.target.value)}
                        className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl pl-4 pr-12 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200 font-mono"
                        placeholder="eleven-..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowElevenLabsKey(!showElevenLabsKey)}
                        className="absolute right-4 top-3 text-gray-500 hover:text-white"
                      >
                        {showElevenLabsKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Gradium API Key */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Gradium AI API Key</label>
                    <div className="relative">
                      <input
                        type={showGradiumKey ? 'text' : 'password'}
                        value={gradiumApiKey}
                        onChange={(e) => setGradiumApiKey(e.target.value)}
                        className="w-full bg-[#0b0e17] border border-white/10 focus:border-purple-500 rounded-2xl pl-4 pr-12 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-all duration-200 font-mono"
                        placeholder="gsk_..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowGradiumKey(!showGradiumKey)}
                        className="absolute right-4 top-3 text-gray-500 hover:text-white"
                      >
                        {showGradiumKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Block 4: Theme Toggle */}
            <div className="glassmorphism-card p-6 md:p-8 rounded-3xl border border-white/5 flex justify-between items-center">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-gray-200">Application Design Theme</h3>
                <p className="text-xs text-gray-500">Toggle between Dark Mode (recommended) and Light layouts.</p>
              </div>

              <div className="flex bg-[#0b0e17] border border-white/5 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    theme === 'light' ? 'bg-white text-gray-950 shadow-md' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    theme === 'dark' ? 'bg-purple-600 text-white shadow-md' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={updateSettingsMutation.isPending}
                className="px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-2xl transition shadow-[0_0_20px_rgba(147,51,234,0.3)] flex items-center space-x-2"
              >
                {updateSettingsMutation.isPending ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Configuration</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </Layout>
  );
};

export default Settings;
