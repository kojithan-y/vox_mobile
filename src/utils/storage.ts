import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TranscriptionRecord {
  id: string;
  text: string;
  language: string;
  timestamp: number;
  duration: number;
}

const TRANSCRIPTIONS_KEY = '@voicemobile_transcriptions';

export const transcriptionStorage = {
  async addTranscription(
    text: string,
    language: string,
    duration: number
  ): Promise<TranscriptionRecord> {
    const record: TranscriptionRecord = {
      id: Date.now().toString(),
      text,
      language,
      timestamp: Date.now(),
      duration,
    };

    try {
      const existing = await this.getAll();
      const updated = [record, ...existing];
      await AsyncStorage.setItem(
        TRANSCRIPTIONS_KEY,
        JSON.stringify(updated)
      );
      return record;
    } catch (error) {
      console.error('Failed to save transcription:', error);
      throw error;
    }
  },

  async getAll(): Promise<TranscriptionRecord[]> {
    try {
      const data = await AsyncStorage.getItem(TRANSCRIPTIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to retrieve transcriptions:', error);
      return [];
    }
  },

  async deleteTranscription(id: string): Promise<void> {
    try {
      const all = await this.getAll();
      const filtered = all.filter((record) => record.id !== id);
      await AsyncStorage.setItem(
        TRANSCRIPTIONS_KEY,
        JSON.stringify(filtered)
      );
    } catch (error) {
      console.error('Failed to delete transcription:', error);
      throw error;
    }
  },

  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TRANSCRIPTIONS_KEY);
    } catch (error) {
      console.error('Failed to clear transcriptions:', error);
      throw error;
    }
  },
};
