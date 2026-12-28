export function getSpeechLangCode(appLang) {
  switch (appLang) {
    case 'ta':
      return 'ta-IN';
    case 'hi':
      return 'hi-IN';
    default:
      return 'en-IN';
  }
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createSpeechRecognizer({ language = 'en', onStart, onResult, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = getSpeechLangCode(language);
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const res = event.results[i];
      if (res.isFinal) {
        finalTranscript += res[0].transcript;
      } else {
        interimTranscript += res[0].transcript;
      }
    }
    onResult?.({ finalTranscript: finalTranscript.trim(), interimTranscript: interimTranscript.trim() });
  };

  recognition.onerror = (event) => {
    const code = event?.error || 'unknown';
    onError?.(code);
  };

  recognition.onend = () => {
    onEnd?.();
  };

  return recognition;
}
