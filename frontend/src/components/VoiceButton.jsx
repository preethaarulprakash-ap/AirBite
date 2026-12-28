import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { createSpeechRecognizer, isSpeechRecognitionSupported } from '../services/speech';

/**
 * Fully functional microphone button supporting English (en-IN), Tamil (ta-IN), and Hindi (hi-IN).
 * States: idle | listening | processing | error
 * Never auto-sends text; places transcript into input for review and editing.
 */
export default function VoiceButton({ language = 'en', onTranscript, onStatusMessage }) {
  const { t } = useTranslation();
  const [state, setState] = useState('idle');
  const recognizerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognizerRef.current) {
        try {
          recognizerRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleToggle = () => {
    if (!isSpeechRecognitionSupported()) {
      setState('error');
      onStatusMessage?.(t('ai.micUnsupported'), 'error');
      return;
    }

    if (state === 'listening') {
      setState('processing');
      onStatusMessage?.(t('ai.micProcessing'), 'info');
      try {
        recognizerRef.current?.stop();
      } catch {
        setState('idle');
      }
      return;
    }

    const recognizer = createSpeechRecognizer({
      language,
      onStart: () => {
        setState('listening');
        onStatusMessage?.(t('ai.micListening'), 'listening');
      },
      onResult: ({ finalTranscript, interimTranscript }) => {
        const text = finalTranscript || interimTranscript;
        if (text) {
          onTranscript?.(text);
        }
        if (finalTranscript) {
          onStatusMessage?.('', 'idle');
        }
      },
      onError: (code) => {
        setState('error');
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          onStatusMessage?.(t('ai.micDenied'), 'error');
        } else if (code === 'no-speech') {
          onStatusMessage?.(t('ai.micNoSpeech'), 'error');
        } else {
          onStatusMessage?.(t('ai.micError'), 'error');
        }
        setTimeout(() => setState('idle'), 2000);
      },
      onEnd: () => {
        setState((prev) => (prev === 'error' ? 'error' : 'idle'));
      },
    });

    if (!recognizer) {
      setState('error');
      onStatusMessage?.(t('ai.micUnsupported'), 'error');
      return;
    }

    recognizerRef.current = recognizer;
    try {
      recognizer.start();
    } catch {
      setState('error');
      onStatusMessage?.(t('ai.micError'), 'error');
    }
  };

  const buttonStyles =
    state === 'listening'
      ? 'border-rose-500 bg-rose-600 text-white animate-pulse'
      : state === 'processing'
      ? 'border-navy-700 bg-navy-700 text-white'
      : state === 'error'
      ? 'border-amber-400 bg-amber-50 text-amber-700'
      : 'border-navy-200 bg-white text-navy-700 hover:border-navy-900 hover:text-navy-900';

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={state === 'listening' ? t('ai.micListening') : t('ai.micIdle')}
      aria-label={state === 'listening' ? t('ai.micListening') : t('ai.micIdle')}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition ${buttonStyles}`}
    >
      {state === 'listening' ? (
        <Square className="h-4 w-4 fill-current" />
      ) : state === 'processing' ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : state === 'error' ? (
        <MicOff className="h-4 w-4" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </button>
  );
}
