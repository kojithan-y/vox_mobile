import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { useVoiceRecognition } from '@/hooks/use-voice-recognition';
import { Language, LANGUAGE_MAP } from '@/types/language';
import { TranscriptionRecord, transcriptionStorage } from '@/utils/storage';

const LANGUAGES: Language[] = ['en-US', 'ta-IN', 'si-LK'];

export default function VoiceToTextScreen() {
  const theme = useTheme();
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('en-US');
  const [history, setHistory] = useState<TranscriptionRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const {
    isListening,
    recognizedText,
    isBusy,
    error,
    startListening,
    stopListening,
    reset,
    recordingTime,
  } = useVoiceRecognition(selectedLanguage);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setIsLoadingHistory(true);
      const records = await transcriptionStorage.getAll();
      setHistory(records);
    } catch (loadError) {
      console.error('Failed to load history:', loadError);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleStartListening = () => {
    reset();
    startListening();
  };

  const handleStopListening = async () => {
    await stopListening();
  };

  const handleSaveTranscription = async () => {
    if (!recognizedText.trim()) {
      Alert.alert('Empty Text', 'Please record something before saving.');
      return;
    }

    try {
      await transcriptionStorage.addTranscription(
        recognizedText,
        selectedLanguage,
        recordingTime
      );
      Alert.alert('Saved', 'Transcription saved to history');
      reset();
      loadHistory();
    } catch {
      Alert.alert('Error', 'Failed to save transcription');
    }
  };

  const handleCopyText = async () => {
    if (recognizedText.trim()) {
      await Clipboard.setStringAsync(recognizedText);
      Alert.alert('Copied', 'Text copied to clipboard');
    }
  };

  const handleShareText = async () => {
    if (recognizedText.trim()) {
      try {
        await Share.share({
          message: recognizedText,
          title: `Transcription (${LANGUAGE_MAP[selectedLanguage]})`,
        });
      } catch {
        Alert.alert('Error', 'Failed to share text');
      }
    }
  };

  const handleDeleteHistory = async (id: string) => {
    Alert.alert('Delete', 'Are you sure you want to delete this item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await transcriptionStorage.deleteTranscription(id);
            loadHistory();
          } catch {
            Alert.alert('Error', 'Failed to delete item');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all transcription history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        onPress: async () => {
          try {
            await transcriptionStorage.clearAll();
            loadHistory();
          } catch {
            Alert.alert('Error', 'Failed to clear history');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const isDark = theme.background === '#000000';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['bottom']}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Record audio and send it to the backend for transcription in English, Tamil, or Sinhala.
        </Text>

        <View style={[styles.section, { borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Language</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.languageContainer}
          >
            {LANGUAGES.map((lang) => (
              <TouchableOpacity
                key={lang}
                onPress={() => {
                  if (isListening) return;
                  reset();
                  setSelectedLanguage(lang);
                }}
                style={[
                  styles.languageButton,
                  selectedLanguage === lang
                    ? { backgroundColor: theme.tint }
                    : { backgroundColor: isDark ? '#333' : '#e8e8e8' },
                ]}
              >
                <Text
                  style={[
                    styles.languageButtonText,
                    { color: selectedLanguage === lang ? '#fff' : theme.text },
                  ]}
                >
                  {LANGUAGE_MAP[lang]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={[styles.section, { borderColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Voice Recording</Text>

          <View style={styles.timeDisplay}>
            <Text style={[styles.timeText, { color: theme.text }]}>
              {String(Math.floor(recordingTime / 60)).padStart(2, '0')}:
              {String(recordingTime % 60).padStart(2, '0')}
            </Text>
          </View>

          <TouchableOpacity
            onPress={isListening ? handleStopListening : handleStartListening}
            style={[
              styles.micButton,
              { backgroundColor: isListening ? '#ff6b6b' : theme.tint },
            ]}
            disabled={isBusy && !isListening}
          >
            <Text style={styles.micButtonText}>
              {isListening ? 'Stop Recording' : 'Start Recording'}
            </Text>
          </TouchableOpacity>

          {isBusy && (
            <View style={styles.busyIndicator}>
              <ActivityIndicator color={theme.tint} />
              <Text style={[styles.busyText, { color: theme.text }]}>Processing...</Text>
            </View>
          )}

          {error && (
            <View style={[styles.errorBox, { backgroundColor: isDark ? '#3d2020' : '#ffe0e0' }]}>
              <Text style={[styles.errorText, { color: '#d32f2f' }]}>{error}</Text>
            </View>
          )}
        </View>

        {recognizedText ? (
          <View style={[styles.section, { borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Transcription</Text>
            <View
              style={[
                styles.resultBox,
                {
                  backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
                  borderColor: theme.tint,
                },
              ]}
            >
              <Text style={[styles.resultText, { color: theme.text }]}>{recognizedText}</Text>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity
                onPress={handleCopyText}
                style={[styles.actionButton, { backgroundColor: theme.tint }]}
              >
                <Text style={styles.actionButtonText}>Copy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShareText}
                style={[styles.actionButton, { backgroundColor: theme.tint }]}
              >
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveTranscription}
                style={[styles.actionButton, { backgroundColor: '#4caf50' }]}
              >
                <Text style={styles.actionButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={[styles.section, { borderColor: theme.border }]}>
          <View style={styles.historyHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>History</Text>
            {history.length > 0 && (
              <TouchableOpacity onPress={handleClearAll}>
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>

          {isLoadingHistory ? (
            <ActivityIndicator color={theme.tint} />
          ) : history.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No transcriptions yet
            </Text>
          ) : (
            <View>
              {history.map((record) => (
                <View
                  key={record.id}
                  style={[
                    styles.historyItem,
                    {
                      backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.historyContent}>
                    <Text style={[styles.historyLanguage, { color: theme.tint }]}>
                      {LANGUAGE_MAP[record.language as Language] ?? record.language}
                    </Text>
                    <Text numberOfLines={2} style={[styles.historyText, { color: theme.text }]}>
                      {record.text}
                    </Text>
                    <Text style={[styles.historyTime, { color: theme.textSecondary }]}>
                      {new Date(record.timestamp).toLocaleString()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteHistory(record.id)}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  languageContainer: {
    flexDirection: 'row',
    marginHorizontal: -8,
    paddingHorizontal: 8,
  },
  languageButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  languageButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  timeDisplay: {
    alignItems: 'center',
    marginVertical: 16,
  },
  timeText: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  micButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 12,
  },
  micButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  busyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  busyText: {
    marginLeft: 12,
    fontSize: 14,
  },
  errorBox: {
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  errorText: {
    fontSize: 14,
  },
  resultBox: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 80,
    marginVertical: 12,
  },
  resultText: {
    fontSize: 16,
    lineHeight: 24,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ff6b6b',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 14,
    paddingVertical: 20,
  },
  historyItem: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  historyContent: {
    flex: 1,
  },
  historyLanguage: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  historyText: {
    fontSize: 14,
    marginBottom: 4,
  },
  historyTime: {
    fontSize: 12,
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  deleteButtonText: {
    fontSize: 18,
    color: '#ff6b6b',
    fontWeight: 'bold',
  },
});
