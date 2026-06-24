+import Voice from '@react-native-voice/voice';
import { useCallback, useEffect, useState } from 'react';

export type Language = 'en-US' | 'en-IN' | 'ta-IN' | 'si-LK';

export interface VoiceRecognitionState {
  isListening: boolean;
  recognizedText: string;
  isBusy: boolean;
  error: string | null;
  isSupported: boolean;
}

export const LANGUAGE_MAP: Record<Language, string> = {
  'en-US': 'English (US)',
  'en-IN': 'English (India)',
  'ta-IN': 'Tamil',
  'si-LK': 'Sinhala',
};

let listenerCount = 0;

export const useVoiceRecognition = (language: Language = 'en-US') => {
  const [state, setState] = useState<VoiceRecognitionState>({
    isListening: false,
    recognizedText: '',
    isBusy: false,
    error: null,
    isSupported: true,
  });

  const [recordingTime, setRecordingTime] = useState(0);
  let recordingTimer: ReturnType<typeof setInterval> | null = null;

  useEffect(() => {
    // Initialize voice recognition
    Voice.onSpeechStart = () => {
      setState((prev) => ({ ...prev, isListening: true, error: null }));
      setRecordingTime(0);
      if (recordingTimer) clearInterval(recordingTimer);
      recordingTimer = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    };

    Voice.onSpeechRecognized = () => {
      setState((prev) => ({ ...prev, isBusy: true }));
    };

    Voice.onSpeechEnd = () => {
      setState((prev) => ({ ...prev, isListening: false }));
      if (recordingTimer) {
        clearInterval(recordingTimer);
      }
    };

    Voice.onSpeechError = (error: any) => {
      setState((prev) => ({
        ...prev,
        error: error.error?.toString() || 'An error occurred',
        isListening: false,
      }));
      if (recordingTimer) {
        clearInterval(recordingTimer);
      }
    };

    Voice.onSpeechResults = (result: any) => {
      const text = result.value?.[0] || '';
      setState((prev) => ({
        ...prev,
        recognizedText: text,
        isBusy: false,
      }));
    };

    Voice.onSpeechPartialResults = (result: any) => {
      const text = result.value?.[0] || '';
      if (text) {
        setState((prev) => ({
          ...prev,
          recognizedText: text,
        }));
      }
    };

    listenerCount++;

    return () => {
      listenerCount--;
      if (listenerCount === 0) {
        Voice.destroy().catch(() => {});
      }
      if (recordingTimer) {
        clearInterval(recordingTimer);
      }
    };
  }, []);

  const startListening = useCallback(async () => {
    try {
      await Voice.start(language);
      setState((prev) => ({ ...prev, error: null }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to start listening',
      }));
    }
  }, [language]);

  const stopListening = useCallback(async () => {
    try {
      await Voice.stop();
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to stop listening',
      }));
    }
  }, []);

  const reset = useCallback(() => {
    setState((prev) => ({
      ...prev,
      recognizedText: '',
      error: null,
      isListening: false,
      isBusy: false,
    }));
    setRecordingTime(0);
  }, []);

  return {
    ...state,
    startListening,
    stopListening,
    reset,
    recordingTime,
  };
};
