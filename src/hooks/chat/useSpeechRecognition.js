import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-hot-toast';

export const useSpeechRecognition = ({ onTranscript }) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onerror = (e) => {
      console.warn('🎤 Speech recognition error:', e?.error || e);
      setIsListening(false);
      toast.error('Microphone error. Please allow mic access and try again.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      try {
        const transcript = Array.from(event.results)
          .map(r => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (transcript) {
          onTranscript(transcript);
        } else {
          toast('Did not catch that. Please try again.');
        }
      } catch (_e) {
        console.error('Speech recognition processing error:', _e);
        toast.error('Unable to process speech.');
      }
    };

    recognitionRef.current = recognition;
    return () => {
      try { recognition.stop(); } catch (_e) { }
      recognitionRef.current = null;
    };
  }, [onTranscript]);

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      toast.error('Speech recognition not supported in this browser.');
      return;
    }
    try {
      recognition.start();
    } catch (_e) {
      console.error('Failed to start speech recognition:', _e);
      toast.error('Unable to start voice input');
    }
  }, []);

  const stopListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    try {
      recognition.stop();
      toast.success('Stopped listening');
    } catch (_e) {
      console.error('Failed to stop speech recognition:', _e);
    }
  }, []);

  return {
    isListening,
    startListening,
    stopListening,
    isSupported: !!(window.SpeechRecognition || window.webkitSpeechRecognition)
  };
};
