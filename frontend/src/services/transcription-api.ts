import { API_BASE_URL, API_KEY } from '@/config/api';
import { Language } from '@/types/language';

function mimeFromUri(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.webm')) return 'audio/webm';
  if (lower.endsWith('.caf')) return 'audio/x-caf';
  return 'audio/m4a';
}

function fileNameFromUri(uri: string): string {
  const parts = uri.split('/');
  const last = parts[parts.length - 1];
  return last && last.includes('.') ? last : 'recording.m4a';
}

export interface TranscribeResponse {
  text: string;
  language: string;
  source: string;
}

export async function transcribeAudioFile(
  audioUri: string,
  language: Language
): Promise<TranscribeResponse> {
  const formData = new FormData();

  formData.append('audio', {
    uri: audioUri,
    name: fileNameFromUri(audioUri),
    type: mimeFromUri(audioUri),
  } as unknown as Blob);
  formData.append('language', language);

  const headers: Record<string, string> = {};
  if (API_KEY) {
    headers.Authorization = `Bearer ${API_KEY}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/transcribe`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    text?: string;
    language?: string;
    source?: string;
  };

  if (!response.ok) {
    throw new Error(body.error ?? `Server error (${response.status})`);
  }

  if (!body.text) {
    throw new Error('Server returned an empty transcription.');
  }

  return {
    text: body.text,
    language: body.language ?? language,
    source: body.source ?? 'unknown',
  };
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
