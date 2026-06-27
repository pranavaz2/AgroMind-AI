import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { useLanguage } from '../../context/LanguageContext';

export default function ReferScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const referralLink = 'https://agromind.ai/invite?code=AGRO42';
  
  const handleNativeShare = async () => {
    try {
      const result = await Share.share({
        message: `${t('refer.giftDesc') || 'Invite your neighboring farmers to join AgroMind.'} ${referralLink}`,
        url: referralLink,
        title: t('refer.title') || 'Refer AgroMind',
      });
      if (result.action === Share.sharedAction) {
        // Shared successfully
      }
    } catch (error) {
      Alert.alert(t('common.error') || 'Error', t('common.retry') || 'Unable to share. Please try again.');
    }
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ScreenContainer padded={false}>
      {/* Header with accessible target */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('refer.title') || 'Refer AgroMind'}</Text>
        <View style={styles.backButtonPlaceholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Referral Card */}
        <View style={styles.referCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="gift-outline" size={48} color={theme.colors.primary} />
          </View>
          <Text style={styles.referTitle}>{t('refer.giftTitle') || 'Share & Help a Farmer'}</Text>
          <Text style={styles.referSub}>
            {t('refer.giftDesc') || 'Invite neighboring farmers to join AgroMind.'}
          </Text>
        </View>

        {/* Link Copy Box */}
        <Text style={styles.sectionLabel}>{t('refer.linkTitle') || 'Your Invitation Link'}</Text>
        <View style={styles.linkContainer}>
          <Text style={styles.linkText} numberOfLines={1}>
            {referralLink}
          </Text>
          <TouchableOpacity
            style={styles.copyButton}
            onPress={handleCopyLink}
            activeOpacity={0.8}
          >
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={18}
              color={copied ? theme.colors.success : theme.colors.background}
            />
            <Text style={styles.copyButtonText}>
              {copied ? (t('refer.copied') || 'Copied') : (t('refer.copy') || 'Copy')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Share Button */}
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleNativeShare}
          activeOpacity={0.8}
        >
          <Ionicons name="share-social" size={20} color={theme.colors.background} />
          <Text style={styles.shareButtonText}>{t('refer.shareCta') || 'Share Invitation Link'}</Text>
        </TouchableOpacity>

        {/* Social App Grid */}
        <Text style={styles.sectionLabel}>{t('refer.socialTitle') || 'Share via Social Apps'}</Text>
        <View style={styles.socialGrid}>
          <TouchableOpacity
            style={styles.socialItem}
            onPress={handleNativeShare}
            activeOpacity={0.7}
          >
            <View style={[styles.socialIconBox, { backgroundColor: '#25D366' }]}>
              <Ionicons name="logo-whatsapp" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialItem}
            onPress={handleNativeShare}
            activeOpacity={0.7}
          >
            <View style={[styles.socialIconBox, { backgroundColor: '#E1306C' }]}>
              <Ionicons name="logo-instagram" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Instagram</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialItem}
            onPress={handleNativeShare}
            activeOpacity={0.7}
          >
            <View style={[styles.socialIconBox, { backgroundColor: '#0088cc' }]}>
              <Ionicons name="paper-plane" size={22} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Telegram</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.socialItem}
            onPress={handleNativeShare}
            activeOpacity={0.7}
          >
            <View style={[styles.socialIconBox, { backgroundColor: theme.colors.primary }]}>
              <Ionicons name="mail" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Email</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: theme.spacing.xl }} />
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
  referCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    padding: theme.spacing.lg,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${theme.colors.primary}12`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  referTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  referSub: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    textAlign: 'center',
  },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: 'bold',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  linkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    paddingLeft: theme.spacing.md,
    height: 48,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
  },
  linkText: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    height: '100%',
    paddingHorizontal: theme.spacing.lg,
    minWidth: 80,
  },
  copyButtonText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.xs,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    marginVertical: theme.spacing.md,
    ...theme.shadows.glow,
  },
  shareButtonText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
  },
  socialGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: theme.spacing.sm,
  },
  socialItem: {
    alignItems: 'center',
    width: '22%',
  },
  socialIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.xs,
  },
  socialLabel: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
});
