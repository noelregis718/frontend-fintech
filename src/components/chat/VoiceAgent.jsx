import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Volume2, VolumeX, Activity, Sparkles, Zap, Loader2, Clock, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getToken } from '../../services/storage/tokenStorage';
import VoiceService from '../../services/api/voiceService';

const API_URL = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:3003/api'
).replace(/\/$/, '');

const SILENCE_THRESHOLD = parseFloat(import.meta.env.VITE_VOICE_AGENT_SILENCE_THRESHOLD) || 0.01;
const SILENCE_FRAMES_FOR_COMMIT = parseInt(import.meta.env.VITE_VOICE_AGENT_SILENCE_FRAMES_FOR_COMMIT) || 5;

/**
 * Voice Agent Component - Real-time voice conversation using OpenAI Realtime API
 * Works alongside text chat for hybrid interaction
 */
const VoiceAgent = ({ isOpen, onClose, userId, conversationId = null, sessionId = null }) => {
    // Connection state
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState(null);

    // Past session information
    const [pastSessionInfo, setPastSessionInfo] = useState(null);
    const [isLoadingPastSession, setIsLoadingPastSession] = useState(false);
    
    // Session end confirmation
    const [sessionEnded, setSessionEnded] = useState(false);

    // Voice state
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [uiLevel, setUiLevel] = useState(0); // UI-only mic level (0..1)
    // Eye animation state (pupil offsets and overall eye roll)
    const [eyeState, setEyeState] = useState({ dx: 0, dy: 0, roll: 0 });
  // Intro wave state for mascot
  const [waveIntro, setWaveIntro] = useState(true);

    // Transcripts
    const [transcripts, setTranscripts] = useState([]);
    const [currentFunction, setCurrentFunction] = useState(null);

    // WebSocket and Audio
    const wsRef = useRef(null);
    const sessionIdRef = useRef(null);
    const audioContextRef = useRef(null);
    const audioStreamRef = useRef(null);
    const audioProcessorRef = useRef(null);
    const playbackQueueRef = useRef([]);
    const isPlayingRef = useRef(false);
    const isTransmittingRef = useRef(false);
    const silenceFramesRef = useRef(0);

    /**
     * Initialize audio context and microphone
     */
    const initializeAudio = async () => {
        try {
            console.log('Initializing audio...');
            // Create audio context
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioContextRef.current = new AudioContext({ sampleRate: 24000 });

            // Request microphone access
            console.log('Requesting microphone access...');
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 24000
                }
            });

            audioStreamRef.current = stream;

            // Create audio processor for sending to backend
            const source = audioContextRef.current.createMediaStreamSource(stream);
            const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);

            processor.onaudioprocess = (e) => {
                if (!isMuted && wsRef.current?.readyState === WebSocket.OPEN) {
                    const audioData = e.inputBuffer.getChannelData(0);

                    // Calculate audio amplitude
                    let maxAmplitude = 0;
                    for (let i = 0; i < audioData.length; i++) {
                        const absSample = Math.abs(audioData[i]);
                        if (absSample > maxAmplitude) {
                            maxAmplitude = absSample;
                        }
                    }

                    // Broadcast UI level for mascot animation (0..1)
                    try {
                        window.dispatchEvent(new CustomEvent('voice-level', { detail: { level: Math.min(1, maxAmplitude * 2) } }));
                    } catch {}
                    // Local UI level with light smoothing
                    setUiLevel(prev => {
                        const target = Math.min(1, maxAmplitude * 2);
                        return prev * 0.8 + target * 0.2;
                    });

                    // Track silence/speech state
                    if (maxAmplitude >= SILENCE_THRESHOLD) {
                        silenceFramesRef.current = 0;
                        if (!isTransmittingRef.current) {
                            console.log('🎤 Speech detected, starting transmission');
                            isTransmittingRef.current = true;
                        }
                    } else if (isTransmittingRef.current) {
                        silenceFramesRef.current += 1;
                    }

                    // Only send audio when actively speaking
                    if (isTransmittingRef.current) {
                        const pcm16 = new Int16Array(audioData.length);
                        for (let i = 0; i < audioData.length; i++) {
                            const s = Math.max(-1, Math.min(1, audioData[i]));
                            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                        }

                        const base64 = btoa(
                            String.fromCharCode(...new Uint8Array(pcm16.buffer))
                        );

                        wsRef.current.send(JSON.stringify({
                            type: 'audio',
                            audio: base64
                        }));

                        // Check for end of speech
                        if (silenceFramesRef.current >= SILENCE_FRAMES_FOR_COMMIT) {
                            console.log('🔇 Silence detected, committing audio buffer');
                            wsRef.current.send(JSON.stringify({ type: 'audio.commit' }));
                            silenceFramesRef.current = 0;
                            isTransmittingRef.current = false;
                        }
                    }
                }
            };

            source.connect(processor);
            processor.connect(audioContextRef.current.destination);
            audioProcessorRef.current = processor;

            return true;
        } catch (err) {
            console.error('Failed to initialize audio:', err);
            setError('Microphone access denied. Please allow microphone access to use voice chat.');
            return false;
        }
    };

    /**
     * Load past session information
     */
    const loadPastSessionInfo = async (sessionId) => {
        try {
            setIsLoadingPastSession(true);
            setError(null);

            console.log('🔍 Loading past session info for:', sessionId);
            const response = await VoiceService.getSessionInfo(sessionId);

            if (response.success && response.data) {
                setPastSessionInfo(response.data);
                console.log('✅ Past session info loaded:', response.data);
            } else {
                setError(response.error || 'Failed to load past session information');
            }
        } catch (error) {
            console.error('❌ Error loading past session info:', error);
            setError('Failed to load past session information');
        } finally {
            setIsLoadingPastSession(false);
        }
    };

    /**
     * Connect to voice agent
     */
    const connectToVoiceAgent = async () => {
        try {
            setIsConnecting(true);
            setError(null);

            // Get JWT token
            const token = getToken();
            if (!token) {
                throw new Error('Not authenticated. Please sign in again.');
            }

            // Initialize voice session
            const initResponse = await fetch(`${API_URL}/voice/session`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ conversationId })
            });

            if (!initResponse.ok) {
                const errorData = await initResponse.json().catch(() => ({}));
                throw new Error(errorData.error?.message || 'Failed to initialize voice session');
            }

            const { data } = await initResponse.json();
            sessionIdRef.current = data.sessionId;

            // Initialize audio
            const audioReady = await initializeAudio();
            if (!audioReady) {
                return;
            }

            // Connect WebSocket
            const wsUrl = `${API_URL}/voice/ws?sessionId=${data.sessionId}&token=${token}`
                .replace('http://', 'ws://')
                .replace('https://', 'wss://');

            console.log('Connecting to WebSocket:', wsUrl);
            const ws = new WebSocket(wsUrl);
            wsRef.current = ws;

            ws.onopen = () => {
                console.log('🎉 Voice agent WebSocket connected successfully');
                console.log('📡 Session ID:', data.sessionId);
                console.log('🔑 Token authenticated');
                setIsConnected(true);
                setIsConnecting(false);
                setIsListening(true);
                try { window.dispatchEvent(new CustomEvent('voice-state', { detail: { connected: true, listening: true, speaking: false } })); } catch {}
            };

            ws.onmessage = (event) => {
                handleWebSocketMessage(JSON.parse(event.data));
            };

            ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                console.error('WebSocket readyState:', ws.readyState);
                console.error('WebSocket URL:', wsUrl);
                setError('Voice connection error occurred. Please check your internet connection and try again.');
                try { window.dispatchEvent(new CustomEvent('voice-state', { detail: { connected: false } })); } catch {}
            };

            ws.onclose = (event) => {
                console.log('🔌 Voice agent WebSocket disconnected');
                console.log('📊 Close code:', event.code, 'Reason:', event.reason);
                
                // Handle different close codes
                if (event.code === 1006) {
                    console.warn('⚠️ Abnormal closure - connection lost unexpectedly');
                    setError('Connection lost unexpectedly. Please try reconnecting.');
                } else if (event.code === 1000) {
                    console.log('✅ Normal closure');
                } else if (event.code === 4001) {
                    console.error('❌ Authentication failed');
                    setError('Authentication failed. Please sign in again.');
                }
                
                setIsConnected(false);
                setIsListening(false);
                cleanupAudio();
                try { window.dispatchEvent(new CustomEvent('voice-state', { detail: { connected: false, listening: false, speaking: false } })); } catch {}
            };

        } catch (err) {
            console.error('Failed to connect:', err);
            setError(err.message || 'Failed to connect to voice agent');
            setIsConnecting(false);
        }
    };

    /**
     * Handle WebSocket messages from backend
     */
    const handleWebSocketMessage = (message) => {
        console.log('Received message:', message.type);

        switch (message.type) {
            case 'connected':
                console.log('Voice agent ready');
                break;

            case 'session.connected':
                console.log('Voice agent session established');
                break;

            case 'audio.delta':
                // Queue audio chunk for playback
                playbackQueueRef.current.push(message.delta);
                if (!isPlayingRef.current) {
                    playAudioQueue();
                }
                setIsSpeaking(true);
                // Eyes look up with a slight roll while the assistant speaks
                setEyeState({ dx: 1.5, dy: -3, roll: 8 });
                try { window.dispatchEvent(new CustomEvent('voice-state', { detail: { speaking: true, listening: false } })); } catch {}
                break;

            case 'audio.done':
                setIsSpeaking(false);
                // Return to listening look
                setEyeState({ dx: -1, dy: 2.5, roll: -6 });
                try { window.dispatchEvent(new CustomEvent('voice-state', { detail: { speaking: false, listening: true } })); } catch {}
                break;

            case 'transcript.user':
                setTranscripts(prev => [...prev, {
                    role: 'user',
                    text: message.text,
                    timestamp: new Date()
                }]);
                // While user talks, glance down-left
                setEyeState({ dx: -2, dy: 3, roll: -8 });
                break;

            case 'text.delta':
                // Update last assistant transcript
                setTranscripts(prev => {
                    const last = prev[prev.length - 1];
                    if (last?.role === 'assistant' && !last.complete) {
                        return [
                            ...prev.slice(0, -1),
                            { ...last, text: last.text + message.delta }
                        ];
                    }
                    return [...prev, {
                        role: 'assistant',
                        text: message.delta,
                        timestamp: new Date(),
                        complete: false
                    }];
                });
                break;

            case 'response.done':
                // Mark last transcript as complete
                setTranscripts(prev => {
                    const last = prev[prev.length - 1];
                    if (last?.role === 'assistant') {
                        return [
                            ...prev.slice(0, -1),
                            { ...last, complete: true }
                        ];
                    }
                    return prev;
                });
                break;

            case 'function.calling':
                setCurrentFunction({
                    name: message.name,
                    arguments: message.arguments,
                    status: 'calling'
                });
                break;

            case 'function.completed':
                setCurrentFunction({
                    name: message.name,
                    result: message.result,
                    status: 'completed'
                });
                setTimeout(() => setCurrentFunction(null), 3000);
                break;

            case 'error':
                console.error('Voice agent error:', message.message);
                setError(message.message);
                break;

            case 'pong':
                // Keepalive response
                break;

            default:
                console.log('Unknown message type:', message.type);
        }
    };

    /**
     * Play queued audio chunks
     */
    const playAudioQueue = async () => {
        if (isPlayingRef.current || playbackQueueRef.current.length === 0) {
            return;
        }

        isPlayingRef.current = true;

        while (playbackQueueRef.current.length > 0) {
            const base64Audio = playbackQueueRef.current.shift();

            try {
                // Decode base64 to PCM16
                const binaryString = atob(base64Audio);
                const bytes = new Uint8Array(binaryString.length);
                for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                }

                const pcm16 = new Int16Array(bytes.buffer);

                // Convert PCM16 to Float32 for Web Audio API
                const float32 = new Float32Array(pcm16.length);
                for (let i = 0; i < pcm16.length; i++) {
                    float32[i] = pcm16[i] / (pcm16[i] < 0 ? 0x8000 : 0x7FFF);
                }

                // Create audio buffer
                const audioBuffer = audioContextRef.current.createBuffer(
                    1, // mono
                    float32.length,
                    24000 // sample rate
                );
                audioBuffer.getChannelData(0).set(float32);

                // Play audio
                const source = audioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(audioContextRef.current.destination);

                await new Promise((resolve) => {
                    source.onended = resolve;
                    source.start();
                });

            } catch (err) {
                console.error('Error playing audio:', err);
            }
        }

        isPlayingRef.current = false;
    };

    /**
     * Disconnect from voice agent
     */
    const disconnect = async () => {
        try {
            if (wsRef.current?.readyState === WebSocket.OPEN && isTransmittingRef.current) {
                try {
                    wsRef.current.send(JSON.stringify({ type: 'audio.commit' }));
                } catch (commitError) {
                    console.warn('Failed to send final audio.commit:', commitError);
                }
            }

            // Close WebSocket
            if (wsRef.current) {
                wsRef.current.close();
                wsRef.current = null;
            }

            // End session on backend
            if (sessionIdRef.current) {
                try {
                    console.log('🔚 Ending voice session:', sessionIdRef.current);
                    const result = await VoiceService.endSession(sessionIdRef.current);
                    if (result.success) {
                        console.log('✅ Voice session ended successfully:', result.data);
                    } else {
                        console.warn('⚠️ Failed to end voice session:', result.error);
                    }
                } catch (error) {
                    console.error('❌ Error ending voice session:', error);
                } finally {
                    sessionIdRef.current = null;
                }
            }

            cleanupAudio();
            setIsConnected(false);
            setIsListening(false);
            setSessionEnded(true);
            
            // Show success message briefly
            setTimeout(() => {
                setSessionEnded(false);
                onClose(); // Close the modal after showing success
            }, 2000);
        } catch (err) {
            console.error('Error disconnecting:', err);
        }
    };

    /**
     * Cleanup audio resources
     */
    const cleanupAudio = () => {
        if (audioProcessorRef.current) {
            audioProcessorRef.current.disconnect();
            audioProcessorRef.current = null;
        }

        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach(track => track.stop());
            audioStreamRef.current = null;
        }

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }

        isTransmittingRef.current = false;
        silenceFramesRef.current = 0;
    };

    /**
     * Toggle mute
     */
    const toggleMute = () => {
        setIsMuted(!isMuted);
    };

    /**
     * Send keepalive ping
     */
    useEffect(() => {
        if (!isConnected) return;

        const interval = setInterval(() => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'ping' }));
            }
        }, 30000);

        return () => clearInterval(interval);
    }, [isConnected]);

    /**
     * Listen for start voice session event
     */
    useEffect(() => {
        const handleStartVoiceSession = () => {
            if (isOpen && !isConnected && !isConnecting) {
                console.log('🚀 Auto-starting voice session...');
                connectToVoiceAgent();
            }
        };

        window.addEventListener('start-voice-session', handleStartVoiceSession);
        
        return () => {
            window.removeEventListener('start-voice-session', handleStartVoiceSession);
        };
    }, [isOpen, isConnected, isConnecting]);

    /**
     * Load past session info when sessionId is provided
     */
    useEffect(() => {
        if (isOpen && sessionId && !isConnected && !isConnecting) {
            console.log('🔄 Loading past session for sessionId:', sessionId);
            loadPastSessionInfo(sessionId);
        }
    }, [isOpen, sessionId, isConnected, isConnecting]);

    /**
     * Cleanup when modal is closed
     */
    useEffect(() => {
        if (!isOpen && isConnected) {
            console.log('🚪 Modal closed, cleaning up voice session...');
            disconnect();
        }
    }, [isOpen, isConnected]);

    /**
     * Cleanup on unmount
     */
    useEffect(() => {
        return () => {
            disconnect();
        };
    }, []);

  // End wave intro after a short time
  useEffect(() => {
    const timer = setTimeout(() => setWaveIntro(false), 2200);
    return () => clearTimeout(timer);
  }, []);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 flex items-center justify-center p-4 z-[9999] bg-black/60"
                onClick={onClose}
            >
                <motion.div 
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col border border-white/20"
                    onClick={(e) => e.stopPropagation()}
                >
                {/* Header */}
                    <motion.div 
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.1 }}
                        className="p-6 border-b border-gray-200/50 flex items-center justify-between bg-gradient-to-r from-blue-50/50 to-purple-50/50"
                    >
                        <div className="flex items-center gap-3">
                            <motion.div
                                animate={isConnected ? { 
                                    scale: [1, 1.1, 1],
                                    rotate: [0, 5, -5, 0]
                                } : {}}
                                transition={{ 
                                    duration: 2,
                                    repeat: isConnected ? Infinity : 0,
                                    repeatDelay: 1
                                }}
                                className="relative"
                            >
                                <Volume2 className="w-6 h-6 text-blue-600" />
                                {isConnected && (
                                    <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full"
                                    />
                                )}
                            </motion.div>
                            <div>
                                <h2 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                                    Voice Assistant
                                </h2>
                                <p className="text-sm text-gray-600">AI-powered conversation</p>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                            <AnimatePresence>
                        {isConnected && (
                                    <motion.div
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        exit={{ scale: 0, opacity: 0 }}
                                        className="flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium"
                                    >
                                        <motion.div
                                            animate={{ scale: [1, 1.2, 1] }}
                                            transition={{ 
                                                duration: 1.5,
                                                repeat: Infinity,
                                                ease: "easeInOut"
                                            }}
                                        >
                                            <Activity className="w-4 h-4" />
                                        </motion.div>
                                Connected
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            
                            <motion.button
                                whileHover={{ scale: 1.1, rotate: 90 }}
                                whileTap={{ scale: 0.9 }}
                        onClick={onClose}
                                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        ✕
                            </motion.button>
                </div>
                    </motion.div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    <AnimatePresence>
                    {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 shadow-sm"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                                    <p className="text-red-800 text-sm font-medium">{error}</p>
                        </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Mascot Animation (split-face bot) */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="flex flex-col items-center justify-center py-8 mb-6"
                    >
                        <motion.div
                            animate={{ 
                                // subtle bounce + squash
                                y: -16 * Math.min(1, (isSpeaking ? 0.5 : isListening ? 0.25 : 0) + uiLevel),
                                scaleX: 1 + 0.06 * Math.min(1, (isSpeaking || isListening ? 0.35 : 0) + uiLevel),
                                scaleY: 1 - 0.06 * Math.min(1, (isSpeaking || isListening ? 0.35 : 0) + uiLevel)
                            }}
                            transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                            className="relative"
                            aria-hidden
                        >
                            <svg width="240" height="240" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                                {/* Head */}
                                <g>
                                    <defs>
                                        <linearGradient id="botBlue" x1="0" y1="0" x2="1" y2="0">
                                            <stop offset="0%" stopColor="#2c7df0" />
                                            <stop offset="100%" stopColor="#1b5ed6" />
                                        </linearGradient>
                                    </defs>
                                    {/* Split face background */}
                                    <path d="M60 14c-18 0-32 14-32 32s14 32 32 32 32-14 32-32S78 14 60 14z" fill="#e9eef5" />
                                    <path d="M60 14c-18 0-32 14-32 32 0 18 14 32 32 32V14z" fill="url(#botBlue)" />
                                    <circle cx="60" cy="46" r="33.5" fill="none" stroke="#144fb3" strokeWidth="2" />
                                    {/* Ears */}
                                    <motion.ellipse cx="26" cy="46" rx="5" ry="7" fill="url(#botBlue)" animate={{ y: isSpeaking ? [-1,1,-1] : 0 }} transition={{ duration: 1.2, repeat: isSpeaking ? Infinity : 0 }} />
                                    <motion.ellipse cx="94" cy="46" rx="5" ry="7" fill="#e9eefb" animate={{ y: isSpeaking ? [1,-1,1] : 0 }} transition={{ duration: 1.2, repeat: isSpeaking ? Infinity : 0 }} />
                                    {/* Eyes */}
                                    <motion.g animate={{ rotate: eyeState.roll }} transformOrigin="60 46">
                                        <motion.circle cx={48 + eyeState.dx} cy={44 + eyeState.dy} r="9" fill="#ffffff" animate={isSpeaking ? { scaleY: [1,0.8,1.05,1] } : { scaleY: [1,1,0.05,1] }} transition={isSpeaking ? { duration: 0.6, repeat: Infinity } : { duration: 0.18, repeat: Infinity, repeatDelay: 3.2 }} />
                                        <motion.circle cx={72 + eyeState.dx} cy={44 + eyeState.dy} r="9" fill="#ffffff" animate={isSpeaking ? { scaleY: [1,0.8,1.05,1] } : { scaleY: [1,1,0.05,1] }} transition={isSpeaking ? { duration: 0.6, repeat: Infinity, delay: 0.05 } : { duration: 0.18, repeat: Infinity, repeatDelay: 4.4 }} />
                                        <motion.circle cx={48 + eyeState.dx} cy={44 + eyeState.dy} r="3.2" fill="#111827" />
                                        <motion.circle cx={72 + eyeState.dx} cy={44 + eyeState.dy} r="3.2" fill="#111827" />
                                    </motion.g>
                                    {/* Mouth */}
                                    {(() => {
                                        const baseOpen = isSpeaking ? 0.35 : 0;
                                        const openness = Math.min(1, baseOpen + uiLevel);
                                        const h = 3 + 8 * openness; // height
                                        const w = 16 + 8 * openness;
                                        const y = 64 - h / 2;
                                        return (
                                            <g>
                                                <rect x={60 - w / 2} y={y} width={w} height={h} rx="4" ry="4" fill="#111827" />
                                                {openness > 0.35 && (
                                                    <rect x={60 - (w - 6) / 2} y={y + 2} width={w - 6} height={h / 3} rx="2" ry="2" fill="#f8fafc" />
                                                )}
                                            </g>
                                        );
                                    })()}
                                </g>
                                {/* Body */}
                                <g>
                                    <rect x="40" y="78" width="40" height="26" rx="10" fill="#ffffff" stroke="#d1d5db" />
                                    {/* Chest logo */}
                                    <circle cx="60" cy="91" r="6.5" fill="#e6eefc" stroke="#c7d2fe" />
                                    <circle cx="60" cy="91" r="3.2" fill="#2563eb" />
                                    {/* Arms and Hands - bigger, waving */}
                                    {/* Left arm */}
                                    <motion.g transform="translate(0,0)" style={{ transformOrigin: '40px 86px' }}
                                        animate={ waveIntro 
                                            ? { rotate: [0, -25, 15, -15, 0] } 
                                            : (isSpeaking || isListening) 
                                                ? { rotate: [-8, 4, -6, 6, -2] } 
                                                : { rotate: [-2, 2, -2] } }
                                        transition={{ duration: waveIntro ? 1.6 : (isSpeaking || isListening ? 1.2 : 2.2), repeat: waveIntro ? 1 : Infinity, ease: 'easeInOut' }}>
                                        <rect x="34" y="82" width="12" height="10" rx="5" fill="#ffffff" stroke="#d1d5db" />
                                        <motion.circle cx="30" cy="88" r="6" fill="#e6eefc" 
                                            animate={ isSpeaking ? { y: [-2,-4,-2] } : (isListening ? { y: [-1,-2,-1] } : { y: [-0.6, 0.6, -0.6] }) }
                                            transition={{ duration: isSpeaking ? 0.8 : 1.8, repeat: Infinity }} />
                                    </motion.g>
                                    {/* Right arm (thumbs-up wave on intro) */}
                                    <motion.g style={{ transformOrigin: '80px 86px' }}
                                        animate={ waveIntro 
                                            ? { rotate: [0, 28, 12, 22, 0] } 
                                            : (isSpeaking || isListening) 
                                                ? { rotate: [8, -4, 6, -6, 2] } 
                                                : { rotate: [2, -2, 2] } }
                                        transition={{ duration: waveIntro ? 1.6 : (isSpeaking || isListening ? 1.2 : 2.2), repeat: waveIntro ? 1 : Infinity, ease: 'easeInOut' }}>
                                        <rect x="74" y="82" width="12" height="10" rx="5" fill="#ffffff" stroke="#d1d5db" />
                                        {/* Hand group */}
                                        <motion.g style={{ transformOrigin: '92px 88px' }}
                                            animate={ waveIntro 
                                                ? { scale: [1, 1.25, 1.15, 1], x: [-1, 0, -0.5, 0], y: [-2, -5, -3, 0] } 
                                                : (isSpeaking ? { y: [-2, -4, -2] } : (isListening ? { y: [-1, -2, -1] } : { y: [-0.6, 0.6, -0.6] })) }
                                            transition={{ duration: waveIntro ? 1.6 : (isSpeaking ? 0.8 : 1.8), repeat: waveIntro ? 1 : Infinity }}>
                                            {/* Fingers (vertical rounded rect) */}
                                            <rect x="88" y="83" width="8" height="12" rx="3" fill="#e6eefc" stroke="#cbd5e1" />
                                            {/* Thumb circle to look like thumbs-up */}
                                            <circle cx="97" cy="88" r="4" fill="#e6eefc" stroke="#cbd5e1" />
                                        </motion.g>
                                    </motion.g>
                                    {/* Ground shadow to emphasize visible legs */}
                                    <motion.ellipse cx="60" cy="118" rx="24" ry="3.5" fill="#cbd5e1" opacity="0.55"
                                        animate={{ scaleX: (isSpeaking || isListening) ? [1, 1.08, 1] : [1, 1.03, 1] }}
                                        transition={{ duration: (isSpeaking || isListening) ? 1.1 : 2.0, repeat: Infinity }} />
                                    {/* Legs with boots - larger and more dynamic */}
                                    {/* Left leg */}
                                    <motion.g
                                        animate={ isSpeaking 
                                            ? { y: [0, -1, 0], x: [-1, 1, -1], rotate: [-2, 2, -2] } 
                                            : isListening ? { y: [0, -0.5, 0], rotate: [-1, 1, -1] } : { y: [0, -0.4, 0] } }
                                        transition={{ duration: (isSpeaking || isListening) ? 1.0 : 2.0, repeat: Infinity }}>
                                        <rect x="44" y="100" width="14" height="18" rx="5" fill="#2040bb" />
                                        <motion.ellipse cx="51" cy="118" rx="9" ry="3.5" fill="#0f2e9c" 
                                            animate={{ rotate: isSpeaking ? [-3, 3, -3] : (isListening ? [-2, 2, -2] : [0, 0.5, 0]) }}
                                            transition={{ duration: (isSpeaking || isListening) ? 1.0 : 2.0, repeat: Infinity }} />
                                    </motion.g>
                                    {/* Right leg */}
                                    <motion.g
                                        animate={ isSpeaking 
                                            ? { y: [0, -1, 0], x: [1, -1, 1], rotate: [2, -2, 2] } 
                                            : isListening ? { y: [0, -0.5, 0], rotate: [1, -1, 1] } : { y: [0, -0.4, 0] } }
                                        transition={{ duration: (isSpeaking || isListening) ? 1.0 : 2.0, repeat: Infinity }}>
                                        <rect x="62" y="100" width="14" height="18" rx="5" fill="#2040bb" />
                                        <motion.ellipse cx="69" cy="118" rx="9" ry="3.5" fill="#0f2e9c" 
                                            animate={{ rotate: isSpeaking ? [3, -3, 3] : (isListening ? [2, -2, 2] : [0, -0.5, 0]) }}
                                            transition={{ duration: (isSpeaking || isListening) ? 1.0 : 2.0, repeat: Infinity }} />
                                    </motion.g>
                                </g>
                            </svg>
                        </motion.div>

                        {/* Status Text */}
                        <motion.div
                            key={isListening ? 'listening' : isSpeaking ? 'speaking' : isConnected ? 'connected' : 'disconnected'}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center mt-4"
                        >
                            <p className="text-lg font-semibold text-gray-800 mb-1">
                                {isListening ? 'Listening...' : 
                                    isSpeaking ? 'Speaking...' : 
                                    isConnected ? 'Ready to chat' : 'Not connected'}
                            </p>
                            <p className="text-sm text-gray-600">
                                {isListening ? 'Speak naturally into your microphone' :
                                    isSpeaking ? 'AI is responding to your message' :
                                    isConnected ? 'Click the microphone to start talking' : 'Click connect to start'}
                            </p>
                        </motion.div>
                    </motion.div>

                    {/* Function Call Indicator */}
                    {currentFunction && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                            <p className="text-sm text-blue-800">
                                <span className="font-semibold">Calling function:</span> {currentFunction.name}
                                {currentFunction.status === 'completed' && ' ✓'}
                            </p>
                        </div>
                    )}

                    {/* Past Session Information */}
                    {pastSessionInfo && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 mb-6"
                        >
                            <div className="flex items-center gap-3 mb-3">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Clock className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-800">Past Voice Session</h3>
                                    <p className="text-sm text-gray-600">Session ID: {pastSessionInfo.sessionId}</p>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="font-medium text-gray-700">Created:</span>
                                    <p className="text-gray-600">
                                        {new Date(pastSessionInfo.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div>
                                    <span className="font-medium text-gray-700">Last Activity:</span>
                                    <p className="text-gray-600">
                                        {new Date(pastSessionInfo.lastActivity).toLocaleString()}
                                    </p>
                                </div>
                                <div>
                                    <span className="font-medium text-gray-700">Status:</span>
                                    <p className={`font-medium ${pastSessionInfo.isConnected ? 'text-green-600' : 'text-gray-600'}`}>
                                        {pastSessionInfo.isConnected ? 'Connected' : 'Disconnected'}
                                    </p>
                                </div>
                                <div>
                                    <span className="font-medium text-gray-700">Messages:</span>
                                    <p className="text-gray-600">
                                        {pastSessionInfo.transcripts?.length || 0} transcripts
                                    </p>
                                </div>
                            </div>

                            {pastSessionInfo.transcripts && pastSessionInfo.transcripts.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-blue-200">
                                    <div className="flex items-center gap-2 mb-3">
                                        <MessageSquare className="w-4 h-4 text-blue-600" />
                                        <span className="font-medium text-gray-700">Session Transcripts</span>
                                    </div>
                                    <div className="space-y-2 max-h-32 overflow-y-auto">
                                        {pastSessionInfo.transcripts.map((transcript, index) => (
                                            <div
                                                key={index}
                                                className={`text-xs p-2 rounded ${
                                                    transcript.role === 'user' 
                                                        ? 'bg-blue-100 text-blue-800' 
                                                        : 'bg-purple-100 text-purple-800'
                                                }`}
                                            >
                                                <span className="font-medium">{transcript.role}:</span> {transcript.text}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* Loading Past Session */}
                    {isLoadingPastSession && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6"
                        >
                            <div className="flex items-center gap-3">
                                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                                <span className="text-gray-700">Loading past session information...</span>
                            </div>
                        </motion.div>
                    )}

                    {/* Session Ended Confirmation */}
                    {sessionEnded && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <PhoneOff className="w-5 h-5 text-green-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-green-800">Session Ended Successfully</h3>
                                    <p className="text-sm text-green-600">Voice session has been saved and closed.</p>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Transcripts */}
                    <div className="space-y-4">
                        {transcripts.map((transcript, index) => (
                            <div
                                key={index}
                                className={`flex ${transcript.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-lg px-4 py-2 ${transcript.role === 'user'
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-gray-100 text-gray-800'
                                        }`}
                                >
                                    <p className="text-sm">{transcript.text}</p>
                                    <p className="text-xs opacity-70 mt-1">
                                        {new Date(transcript.timestamp).toLocaleTimeString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Speaking Indicator */}
                    {isSpeaking && (
                        <div className="flex items-center justify-center gap-2 mt-4 text-blue-600">
                            <Volume2 className="w-5 h-5 animate-pulse" />
                            <span className="text-sm">Speaking...</span>
                        </div>
                    )}

                    {/* Listening Indicator */}
                    {isListening && !isSpeaking && (
                        <div className="flex items-center justify-center gap-2 mt-4 text-green-600">
                            <Mic className="w-5 h-5 animate-pulse" />
                            <span className="text-sm">Listening...</span>
                        </div>
                    )}
                </div>

                {/* Controls */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="p-6 border-t border-gray-200/50 bg-gradient-to-r from-gray-50/50 to-blue-50/30"
                >
                    {!isConnected ? (
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={connectToVoiceAgent}
                            disabled={isConnecting}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all duration-200"
                        >
                            {isConnecting ? (
                                <>
                                    <motion.div
                                        animate={{ rotate: 360 }}
                                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                    >
                                        <Loader2 className="w-5 h-5" />
                                    </motion.div>
                                    Initializing Voice Session...
                                </>
                            ) : (
                                <>
                                    <motion.div
                                        whileHover={{ rotate: [0, -10, 10, 0] }}
                                        transition={{ duration: 0.3 }}
                        >
                            <Phone className="w-5 h-5" />
                                    </motion.div>
                                    Start Voice Chat
                                </>
                            )}
                        </motion.button>
                    ) : (
                        <div className="flex gap-3">
                            {/* Mute/Unmute Button */}
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={toggleMute}
                                className={`flex-1 py-4 px-4 rounded-xl font-semibold flex items-center justify-center gap-3 transition-all duration-200 shadow-md hover:shadow-lg ${
                                    isMuted 
                                        ? 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-200' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                                }`}
                            >
                                <motion.div
                                    animate={isMuted ? { scale: [1, 1.2, 1] } : {}}
                                    transition={{ duration: 0.5, repeat: isMuted ? Infinity : 0 }}
                            >
                                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                                </motion.div>
                                {isMuted ? 'Unmute' : 'Mute'}
                            </motion.button>
                            
                            {/* End Call Button */}
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={disconnect}
                                className="flex-1 py-4 px-4 rounded-xl font-semibold bg-red-100 text-red-700 hover:bg-red-200 border border-red-200 flex items-center justify-center gap-3 transition-all duration-200 shadow-md hover:shadow-lg"
                            >
                                <motion.div
                                    whileHover={{ rotate: [0, -15, 15, 0] }}
                                    transition={{ duration: 0.3 }}
                            >
                                <PhoneOff className="w-5 h-5" />
                                </motion.div>
                                End Call
                            </motion.button>
                        </div>
                    )}
                </motion.div>
            </motion.div>
        </motion.div>
        </AnimatePresence>
    );
};

export default VoiceAgent;
