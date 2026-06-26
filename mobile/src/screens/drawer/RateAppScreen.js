import React, { useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

export default function RateAppScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [rating, setRating] = useState(0);
  const [rated, setRated] = useState(false);

  const handleRateSubmit = () => {
    if (rating === 0) {
      alert(t('rate.errorStar'));
      return;
    }

    setRated(true);

    // Play Store Review link redirection (future integration)
    const appId = 'com.agromind.ai'; // Mock App ID
    const url = Platform.select({
      android: `market://details?id=${appId}`,
      ios: `itms-apps://itunes.apple.com/app/viewContentsUserReviews/id${appId}?action=write-review`,
      default: `https://play.google.com/store/apps/details?id=${appId}`,
    });

    setTimeout(() => {
      Linking.canOpenURL(url)
        .then((supported) => {
          if (supported) {
            Linking.openURL(url);
          } else {
            // Fallback to web link
            Linking.openURL(`https://play.google.com/store/apps/details?id=${appId}`);
          }
        })
        .catch(() => null);
    }, 1200);
  };

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('rate.title')}</Text>
        <View style={{ width: theme.spacing.xl }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.centerCard}>
          <View style={styles.iconContainer}>
            <Ionicons name="star" size={54} color={theme.colors.warning} />
          </View>

          <Text style={styles.title}>{t('rate.question')}</Text>
          <Text style={styles.desc}>
            {t('rate.desc')}
          </Text>

          {rated ? (
            <View style={styles.successBlock}>
              <Ionicons name="checkmark-circle" size={40} color={theme.colors.success} />
              <Text style={styles.successText}>{t('rate.success')}</Text>
            </View>
          ) : (
            <>
              {/* Rating stars */}
              <View style={styles.starRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setRating(star)}
                    activeOpacity={0.7}
                    style={styles.starTouchable}
                  >
                    <Ionicons
                      name={star <= rating ? 'star' : 'star-outline'}
                      size={42}
                      color={star <= rating ? theme.colors.warning : theme.colors.textMuted}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.rateButton} onPress={handleRateSubmit} activeOpacity={0.8}>
                <Text style={styles.rateButtonText}>{t('rate.submit')}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Ionicons name="sparkles-outline" size={20} color={theme.colors.primary} />
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoTitle}>{t('rate.whyTitle')}</Text>
            <Text style={styles.infoDesc}>
              {t('rate.whyDesc')}
            </Text>
          </View>
        </View>
      </ScrollView>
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
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
  },
  content: {
    padding: theme.spacing.lg,
  },
  centerCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: `${theme.colors.warning}10`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size.lg,
    fontWeight: 'bold',
    marginBottom: theme.spacing.sm,
  },
  desc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    textAlign: 'center',
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.lg,
  },
  starRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
  },
  starTouchable: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rateButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    minHeight: 48,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateButtonText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
  },
  successBlock: {
    alignItems: 'center',
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  successText: {
    color: theme.colors.success,
    fontSize: theme.typography.size.sm,
    fontWeight: 'bold',
  },
  infoBox: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    backgroundColor: `${theme.colors.primary}08`,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}18`,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xxs,
  },
  infoDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
  },
});
