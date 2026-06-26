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
import { useLanguage } from '../../context/LanguageContext';
import { submitFeedback } from '../../services/feedbackService';

export default function FeedbackScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState('General Feedback');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: '', type: '' });

  const categories = [
    'General Feedback',
    'Bug Report',
    'Feature Request',
    'App Experience',
    'Other',
  ];

  const handleSubmit = async () => {
    if (rating === 0) {
      setStatusMessage({ text: t('feedback.errorStar') || 'Please select a star rating.', type: 'error' });
      return;
    }
    if (!subject.trim()) {
      setStatusMessage({ text: t('feedback.errorSubject') || 'Please enter a subject.', type: 'error' });
      return;
    }
    if (!description.trim()) {
      setStatusMessage({ text: t('feedback.errorDesc') || 'Please enter a description.', type: 'error' });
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
        text: t('feedback.success') || 'Thank you! Your feedback has been submitted successfully.',
        type: 'success',
      });
      setRating(0);
      setSubject('');
      setDescription('');
    } catch (error) {
      setStatusMessage({
        text: error.message || t('feedback.errorSubmit') || 'Failed to submit feedback. Please try again.',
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
        {/* Custom Header Row with accessible touch target */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('feedback.title') || 'Send Feedback'}</Text>
          <View style={styles.backButtonPlaceholder} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.introText}>
            {t('feedback.intro') || 'Your feedback helps us make AgroMind AI better.'}
          </Text>

          {statusMessage.text ? (
            <View
              style={[
                styles.statusBox,
                statusMessage.type === 'error' ? styles.statusBoxError : styles.statusBoxSuccess,
              ]}
            >
              <Ionicons
                name={statusMessage.type === 'error' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
                size={22}
                color={statusMessage.type === 'error' ? theme.colors.danger : theme.colors.success}
              />
              <Text
                style={[
                  styles.statusText,
                  statusMessage.type === 'error' ? styles.statusTextError : styles.statusTextSuccess,
                ]}
              >
                {statusMessage.text}
              </Text>
            </View>
          ) : null}

          {/* Star Rating Section */}
          <Text style={styles.label}>{t('feedback.rating') || 'Select Rating'}</Text>
          <View style={styles.starRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setRating(star)}
                activeOpacity={0.7}
                style={styles.starTouchTarget}
              >
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={32}
                  color={star <= rating ? '#F59E0B' : theme.colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* Category Dropdown */}
          <Text style={styles.label}>{t('feedback.category') || 'Select Category'}</Text>
          <View style={styles.categoryContainer}>
            {categories.map((cat) => {
              const isSelected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                  onPress={() => setCategory(cat)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[styles.categoryText, isSelected && styles.categoryTextActive]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Subject Line */}
          <Text style={styles.label}>{t('feedback.subject') || 'Subject'}</Text>
          <TextInput
            style={styles.input}
            value={subject}
            onChangeText={setSubject}
            placeholder={t('feedback.subjectPlaceholder') || 'Enter a brief title'}
            placeholderTextColor={theme.colors.textSoft}
          />

          {/* Description Box */}
          <Text style={styles.label}>{t('feedback.description') || 'Description'}</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder={t('feedback.descriptionPlaceholder') || 'Provide as much detail as possible...'}
            placeholderTextColor={theme.colors.textSoft}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />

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
              <Text style={styles.submitButtonText}>{t('feedback.submit') || 'Submit Feedback'}</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: theme.spacing.xl }} />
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
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPlaceholder: {
    width: 48,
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
    marginBottom: theme.spacing.lg,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
  },
  statusBoxError: {
    backgroundColor: `${theme.colors.danger}10`,
    borderColor: `${theme.colors.danger}30`,
  },
  statusBoxSuccess: {
    backgroundColor: `${theme.colors.success}10`,
    borderColor: `${theme.colors.success}30`,
  },
  statusText: {
    flex: 1,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.semibold,
  },
  statusTextError: {
    color: theme.colors.danger,
  },
  statusTextSuccess: {
    color: theme.colors.success,
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.bold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: theme.spacing.xs,
    marginTop: theme.spacing.md,
  },
  starRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  starTouchTarget: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  categoryPill: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.round,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    minHeight: 36,
    justifyContent: 'center',
  },
  categoryPillActive: {
    backgroundColor: `${theme.colors.primary}12`,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    fontWeight: theme.typography.weight.medium,
  },
  categoryTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weight.bold,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    height: 48,
    marginBottom: theme.spacing.sm,
  },
  textArea: {
    height: 120,
    paddingVertical: theme.spacing.sm,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing.lg,
    ...theme.shadows.glow,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: theme.colors.background,
    fontWeight: theme.typography.weight.bold,
    fontSize: theme.typography.size.sm,
  },
});
