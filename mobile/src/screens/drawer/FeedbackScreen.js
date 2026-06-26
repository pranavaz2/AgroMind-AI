import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { submitFeedback } from '../../services/feedbackService';

export default function FeedbackScreen() {
  const navigation = useNavigation();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState('General Feedback');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: '', type: '' }); // success or error

  const categories = [
    'General Feedback',
    'Bug Report',
    'Feature Request',
    'App Experience',
    'Other',
  ];

  const handleSubmit = async () => {
    if (rating === 0) {
      setStatusMessage({ text: 'Please select a star rating.', type: 'error' });
      return;
    }
    if (!subject.trim()) {
      setStatusMessage({ text: 'Please enter a subject.', type: 'error' });
      return;
    }
    if (!description.trim()) {
      setStatusMessage({ text: 'Please enter a description.', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage({ text: '', type: '' });

    try {
      await submitFeedback({
        rating,
        category,
        subject: subject.trim(),
        description: description.trim(),
      });
      setStatusMessage({
        text: 'Thank you! Your feedback has been submitted successfully.',
        type: 'success',
      });
      // Clear inputs
      setRating(0);
      setSubject('');
      setDescription('');
    } catch (error) {
      setStatusMessage({
        text: error.message || 'Failed to submit feedback. Please try again.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer padded={false}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Custom Header Row */}
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Send Feedback</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.introText}>
            Your feedback helps us make AgroMind AI better. Let us know what you think or report any issues!
          </Text>

          {statusMessage.text ? (
            <View
              style={[
                styles.statusBox,
                statusMessage.type === 'error' ? styles.errorBox : styles.successBox,
              ]}
            >
              <Ionicons
                name={
                  statusMessage.type === 'error'
                    ? 'alert-circle-outline'
                    : 'checkmark-circle-outline'
                }
                size={20}
                color={
                  statusMessage.type === 'error' ? theme.colors.danger : theme.colors.success
                }
              />
              <Text
                style={[
                  styles.statusText,
                  statusMessage.type === 'error' ? styles.errorText : styles.successText,
                ]}
              >
                {statusMessage.text}
              </Text>
            </View>
          ) : null}

          {/* Section: Star Rating */}
          <Text style={styles.label}>Rate your experience</Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)} activeOpacity={0.7}>
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={36}
                  color={star <= rating ? theme.colors.warning : theme.colors.textMuted}
                  style={styles.starIcon}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* Section: Category */}
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryContainer}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryPill, category === cat && styles.categoryPillActive]}
                onPress={() => setCategory(cat)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === cat && styles.categoryTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Section: Subject */}
          <Text style={styles.label}>Subject</Text>
          <TextInput
            style={styles.input}
            value={subject}
            onChangeText={setSubject}
            placeholder="e.g., App crashes during scan"
            placeholderTextColor={theme.colors.textSoft}
            autoCapitalize="sentences"
          />

          {/* Section: Description */}
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={description}
            onChangeText={setDescription}
            placeholder="Provide as much detail as possible..."
            placeholderTextColor={theme.colors.textSoft}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />

          {/* Screenshot Input Placeholder (Future Ready) */}
          <Text style={styles.label}>Attach Screenshot (Optional)</Text>
          <TouchableOpacity style={styles.screenshotBox} activeOpacity={0.8}>
            <Ionicons name="camera-outline" size={24} color={theme.colors.textSecondary} />
            <Text style={styles.screenshotText}>Add screenshot (Future ready)</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <ActivityIndicator color={theme.colors.background} />
            ) : (
              <>
                <Ionicons name="paper-plane-outline" size={20} color={theme.colors.background} />
                <Text style={styles.submitButtonText}>Submit Feedback</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.background,
  },
  backButton: {
    padding: theme.spacing.xs,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  content: {
    padding: theme.spacing.lg,
  },
  introText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.md,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  errorBox: {
    backgroundColor: `${theme.colors.danger}15`,
    borderColor: `${theme.colors.danger}30`,
  },
  successBox: {
    backgroundColor: `${theme.colors.success}15`,
    borderColor: `${theme.colors.success}30`,
  },
  statusText: {
    flex: 1,
    fontSize: theme.typography.size.sm,
  },
  errorText: {
    color: theme.colors.danger,
  },
  successText: {
    color: theme.colors.success,
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  starRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  starIcon: {
    marginRight: 4,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  categoryPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  categoryPillActive: {
    backgroundColor: theme.colors.primaryGlow,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
  },
  categoryTextActive: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    marginBottom: theme.spacing.sm,
  },
  multilineInput: {
    height: 120,
  },
  screenshotBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    height: 80,
    marginBottom: theme.spacing.lg,
  },
  screenshotText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    marginTop: theme.spacing.md,
  },
  submitButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  submitButtonText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
  },
});
