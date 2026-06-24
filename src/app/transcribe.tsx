import { useTheme } from '@/hooks/use-theme';
import { Language, LANGUAGE_MAP, useVoiceRecognition } from '@/hooks/use-voice-recognition';
import { TranscriptionRecord, transcriptionStorage } from '@/utils/storage';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Clipboard,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const LANGUAGES: Language[] = ['en-US', 'ta-IN', 'si-LK', 'en-IN'];

export default function TranscriptionScreen() {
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

  // Load history on mount
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setIsLoadingHistory(true);
      const records = await transcriptionStorage.getAll();
      setHistory(records);
    } catch (error) {
      console.error('Failed to load history:', error);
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
    } catch (error) {
      Alert.alert('Error', 'Failed to save transcription');
    }
  };

  const handleCopyText = () => {
    if (recognizedText.trim()) {
      Clipboard.setString(recognizedText);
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
      } catch (error) {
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
          } catch (error) {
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
          } catch (error) {
            Alert.alert('Error', 'Failed to clear history');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const colors = theme.colors;
  const isDark = colors.background === '#000000' || colors.text === '#ffffff';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Language Selection */}
      <View style={[styles.section, { borderColor: colors.tabIconDefault }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Language
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.languageContainer}
        >
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang}
              onPress={() => {
                reset();
                setSelectedLanguage(lang);
              }}
              style={[
                styles.languageButton,
                selectedLanguage === lang && {
                  backgroundColor: colors.tint,
                },
                selectedLanguage !== lang && {
                  backgroundColor: isDark ? '#333' : '#e0e0e0',
                },
              ]}
            >
              <Text
                style={[
                  styles.languageButtonText,
                  {
                    color:
                      selectedLanguage === lang ? '#fff' : colors.text,
                  },
                ]}
              >
                {LANGUAGE_MAP[lang]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Recording Section */}
      <View style={[styles.section, { borderColor: colors.tabIconDefault }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Voice Recording
        </Text>

        {/* Recording Time */}
        <View style={styles.timeDisplay}>
          <Text style={[styles.timeText, { color: colors.text }]}>
            {String(Math.floor(recordingTime / 60)).padStart(2, '0')}:
            {String(recordingTime % 60).padStart(2, '0')}
          </Text>
        </View>

        {/* Microphone Button */}
        <TouchableOpacity
          onPress={isListening ? handleStopListening : handleStartListening}
          style={[
            styles.micButton,
            {
              backgroundColor: isListening ? '#ff6b6b' : colors.tint,
            },
          ]}
          disabled={isBusy}
        >
          <Text style={styles.micButtonText}>
            {isListening ? '⏹ Stop Recording' : '🎤 Start Recording'}
          </Text>
        </TouchableOpacity>

        {isBusy && (
          <View style={styles.busyIndicator}>
            <ActivityIndicator color={colors.tint} />
            <Text style={[styles.busyText, { color: colors.text }]}>
              Processing...
            </Text>
          </View>
        )}

        {error && (
          <View style={[styles.errorBox, { backgroundColor: '#ffe0e0' }]}>
            <Text style={[styles.errorText, { color: '#d32f2f' }]}>
              {error}
            </Text>
          </View>
        )}
      </View>

      {/* Transcription Result */}
      {recognizedText && (
        <View style={[styles.section, { borderColor: colors.tabIconDefault }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Transcription
          </Text>
          <View
            style={[
              styles.resultBox,
              {
                backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
                borderColor: colors.tint,
              },
            ]}
          >
            <Text style={[styles.resultText, { color: colors.text }]}>
              {recognizedText}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={handleCopyText}
              style={[styles.actionButton, { backgroundColor: colors.tint }]}
            >
              <Text style={styles.actionButtonText}>📋 Copy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShareText}
              style={[styles.actionButton, { backgroundColor: colors.tint }]}
            >
              <Text style={styles.actionButtonText}>🔗 Share</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSaveTranscription}
              style={[styles.actionButton, { backgroundColor: '#4caf50' }]}
            >
              <Text style={styles.actionButtonText}>💾 Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* History Section */}
      <View style={[styles.section, { borderColor: colors.tabIconDefault }]}>
        <View style={styles.historyHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            History
          </Text>
          {history.length > 0 && (
            <TouchableOpacity onPress={handleClearAll}>
              <Text style={[styles.clearAllText, { color: '#ff6b6b' }]}>
                Clear All
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isLoadingHistory ? (
          <ActivityIndicator color={colors.tint} />
        ) : history.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.tabIconDefault }]}>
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
                    borderColor: colors.tabIconDefault,
                  },
                ]}
              >
                <View style={styles.historyContent}>
                  <Text
                    style={[styles.historyLanguage, { color: colors.tint }]}
                  >
                    {LANGUAGE_MAP[record.language as Language]}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.historyText, { color: colors.text }]}
                  >
                    {record.text}
                  </Text>
                  <Text
                    style={[
                      styles.historyTime,
                      { color: colors.tabIconDefault },
                    ]}
                  >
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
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
