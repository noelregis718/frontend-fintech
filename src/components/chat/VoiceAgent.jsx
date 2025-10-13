import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Volume2, VolumeX, Activity } from 'lucide-react';
import { getToken } from '../../services/storage/tokenStorage';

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
const VoiceAgent = ({ isOpen, onClose, userId, conversationId = null }) => {
    // Connection state
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState(null);

    // Voice state
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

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
                console.log('Voice agent connected');
                setIsConnected(true);
                setIsConnecting(false);
                setIsListening(true);
            };

            ws.onmessage = (event) => {
                handleWebSocketMessage(JSON.parse(event.data));
            };

            ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                console.error('WebSocket readyState:', ws.readyState);
                console.error('WebSocket URL:', wsUrl);
                setError('Connection error occurred');
            };

            ws.onclose = (event) => {
                console.log('Voice agent disconnected');
                console.log('Close code:', event.code, 'Reason:', event.reason);
                setIsConnected(false);
                setIsListening(false);
                cleanupAudio();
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
                break;

            case 'audio.done':
                setIsSpeaking(false);
                break;

            case 'transcript.user':
                setTranscripts(prev => [...prev, {
                    role: 'user',
                    text: message.text,
                    timestamp: new Date()
                }]);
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
                const token = getToken();
                await fetch(
                    `${API_URL}/voice/session/${sessionIdRef.current}`,
                    {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    }
                );
                sessionIdRef.current = null;
            }

            cleanupAudio();
            setIsConnected(false);
            setIsListening(false);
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
     * Cleanup on unmount
     */
    useEffect(() => {
        return () => {
            disconnect();
        };
    }, []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
                {/* Header */}
                <div className="p-4 border-b flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Volume2 className="w-5 h-5 text-blue-600" />
                        <h2 className="text-xl font-semibold">Voice Assistant</h2>
                        {isConnected && (
                            <span className="flex items-center gap-1 text-sm text-green-600">
                                <Activity className="w-4 h-4 animate-pulse" />
                                Connected
                            </span>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4">
                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                            <p className="text-red-800 text-sm">{error}</p>
                        </div>
                    )}

                    {/* Function Call Indicator */}
                    {currentFunction && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                            <p className="text-sm text-blue-800">
                                <span className="font-semibold">Calling function:</span> {currentFunction.name}
                                {currentFunction.status === 'completed' && ' ✓'}
                            </p>
                        </div>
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
                <div className="p-4 border-t bg-gray-50">
                    {!isConnected ? (
                        <button
                            onClick={connectToVoiceAgent}
                            disabled={isConnecting}
                            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            <Phone className="w-5 h-5" />
                            {isConnecting ? 'Connecting...' : 'Start Voice Chat'}
                        </button>
                    ) : (
                        <div className="flex gap-2">
                            <button
                                onClick={toggleMute}
                                className={`flex-1 py-3 rounded-lg font-medium flex items-center justify-center gap-2 ${isMuted
                                        ? 'bg-red-600 text-white hover:bg-red-700'
                                        : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                                    }`}
                            >
                                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                                {isMuted ? 'Unmute' : 'Mute'}
                            </button>
                            <button
                                onClick={disconnect}
                                className="flex-1 bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 flex items-center justify-center gap-2"
                            >
                                <PhoneOff className="w-5 h-5" />
                                End Call
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VoiceAgent;
