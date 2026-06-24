import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Language } from '@/types/language';
import { transcribeAudioFile } from '@/services/transcription-api';

export interface VoiceRecognitionState {
  isListening: boolean;
  recognizedText: string;
  isBusy: boolean;
  error: string | null;
  isSupported: boolean;
}

export const useVoiceRecognition = (language: Language = 'en-US') => {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [state, setState] = useState<VoiceRecognitionState>({
    isListening: false,
    recognizedText: '',
    isBusy: false,
    error: null,
    isSupported: true,
  });
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const languageRef = useRef(language);

  languageRef.current = language;

  const clearTimer = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    setRecordingTime(0);
    recordingTimerRef.current = setInterval(() => {
      setRecordingTime((prev) => prev + 1);
    }, 1000);
  }, [clearTimer]);

  useEffect(() => {
    (async () => {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setState((prev) => ({
          ...prev,
          error: 'Microphone permission is required to record audio.',
          isSupported: false,
        }));
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    })();

    return () => clearTimer();
  }, [clearTimer]);

  const startListening = useCallback(async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setState((prev) => ({
          ...prev,
          error: 'Microphone permission is required to record audio.',
        }));
        return;
      }

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      setState((prev) => ({
        ...prev,
        isListening: true,
        error: null,
        isBusy: false,
        recognizedText: '',
      }));
      startTimer();
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to start recording',
        isListening: false,
      }));
      clearTimer();
    }
  }, [audioRecorder, clearTimer, startTimer]);

  const stopListening = useCallback(async () => {
    if (!state.isListening) return;

    try {
      setState((prev) => ({ ...prev, isListening: false, isBusy: true }));
      clearTimer();

      await audioRecorder.stop();
      const uri = audioRecorder.uri;

      if (!uri) {
        throw new Error('No audio was recorded.');
      }

      const result = await transcribeAudioFile(uri, languageRef.current);

      setState((prev) => ({
        ...prev,
        recognizedText: result.text,
        isBusy: false,
        error: null,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Transcription failed',
        isBusy: false,
        isListening: false,
      }));
    }
  }, [audioRecorder, clearTimer, state.isListening]);

  const reset = useCallback(() => {
    setState((prev) => ({
      ...prev,
      recognizedText: '',
      error: null,
      isListening: false,
      isBusy: false,
    }));
    setRecordingTime(0);
    clearTimer();
  }, [clearTimer]);

  return {
    ...state,
    startListening,
    stopListening,
    reset,
    recordingTime,
  };
};
