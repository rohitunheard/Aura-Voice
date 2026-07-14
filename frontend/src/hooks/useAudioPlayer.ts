import { useState, useRef, useEffect } from 'react';

export const useAudioPlayer = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeUrl, setActiveUrl] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const play = (url: string) => {
    if (audioRef.current) {
      if (activeUrl === url) {
        audioRef.current.play();
        setIsPlaying(true);
        return;
      } else {
        audioRef.current.pause();
      }
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    setActiveUrl(url);
    setIsPlaying(true);

    audio.addEventListener('play', () => setIsPlaying(true));
    audio.addEventListener('pause', () => setIsPlaying(false));
    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      setCurrentTime(0);
    });
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });
    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.play().catch((err) => {
      console.error('Audio playback failed:', err);
      setIsPlaying(false);
    });
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    }
  };

  const toggle = (url: string) => {
    if (isPlaying && activeUrl === url) {
      pause();
    } else {
      play(url);
    }
  };

  return {
    isPlaying,
    currentTime,
    duration,
    activeUrl,
    play,
    pause,
    stop,
    toggle,
  };
};
export default useAudioPlayer;
