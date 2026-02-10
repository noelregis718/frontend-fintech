import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';

export const useTTS = (initialTtsEnabled = true) => {
  const [ttsEnabled, setTtsEnabled] = useState(initialTtsEnabled);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voice, setVoice] = useState(null);
  const [speechRate, setSpeechRate] = useState(1.0);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => /en(-|_)?(US|GB)?/i.test(v.lang)) || voices[0] || null;
      setVoice(preferred);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speakText = useCallback((text, isManual = false) => {
    if (!ttsEnabled && !isManual) return;
    if (!('speechSynthesis' in window)) {
      toast.error('Speech synthesis is not supported in this browser.');
      return;
    }
    if (!text) {
      toast('Nothing to speak yet. Send a message or wait for a reply.');
      return;
    }
    try {
      try { window.speechSynthesis.resume(); } catch (_e) { }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      if (voice) utter.voice = voice;
      utter.rate = speechRate;
      utter.volume = 1;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = (event) => {
        setIsSpeaking(false);
        if (event.error !== 'interrupted') {
          toast.error('Speech synthesis error occurred.');
        }
      };
      window.speechSynthesis.speak(utter);
    } catch (_e) {
      console.error('Failed to start speech synthesis:', _e);
      setIsSpeaking(false);
      toast.error('Unable to start speech.');
    }
  }, [ttsEnabled, voice, speechRate]);

  const warmupTTS = useCallback(() => {
    if (!('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      if (voice) u.voice = voice;
      u.rate = 1;
      u.volume = 0;
      u.onend = () => {
        try { window.speechSynthesis.cancel(); } catch (_e) { }
      };
      try { window.speechSynthesis.resume(); } catch (_e) { }
      window.speechSynthesis.speak(u);
    } catch (_e) { }
  }, [voice]);

  const stopSpeaking = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } catch (_e) {
      console.error('Error stopping speech:', _e);
      setIsSpeaking(false);
    }
  }, []);

  return {
    ttsEnabled,
    setTtsEnabled,
    isSpeaking,
    speechRate,
    setSpeechRate,
    speakText,
    warmupTTS,
    stopSpeaking,
    voice
  };
};
