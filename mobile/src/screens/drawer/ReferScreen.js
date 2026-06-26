import React, { useState } from 'react';
import {
  Alert,
  Clipboard, // Fallback for standard RN clipboard
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';

export default function ReferScreen() {
  const navigation = useNavigation();
  const [copied, setCopied] = useState(false);

  const referralLink = 'https://agromind.ai/invite?code=AGRO42';
  const shareMessage = `Hey! I am using AgroMind AI to diagnose crop diseases and get smart farming tips. Try it out to save your crops: ${referralLink}`;

  const handleNativeShare = async () => {
    try {
      const result = await Share.share({
        message: shareMessage,
        url: referralLink,
        title: 'Join AgroMind AI',
      });
      if (result.action === Share.sharedAction) {
        // Shared successfully
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to share. Please try again.');
    }
  };

  const handleCopyLink = () => {
    Clipboard.setString(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSocialShare = (platform) => {
    // Standard social share utilizes the native Share sheet, pre-filtering or prompting
    handleNativeShare();
  };

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Refer AgroMind</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Referral Illustration Card */}
        <View style={styles.referCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="gift-outline" size={54} color={theme.colors.primary} />
          </View>
          <Text style={styles.referTitle}>Share & Help a Farmer</Text>
          <Text style={styles.referSub}>
            Invite your neighboring farmers to join AgroMind. Together we can detect crop diseases, reduce pesticide costs, and increase crop yields.
          </Text>
        </View>

        {/* Link Copy Box */}
        <Text style={styles.sectionLabel}>Your Invitation Link</Text>
        <View style={styles.linkContainer}>
          <Text style={styles.linkText} numberOfLines={1}>
            {referralLink}
          </Text>
          <TouchableOpacity style={styles.copyButton} onPress={handleCopyLink} activeOpacity={0.8}>
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={18}
              color={copied ? theme.colors.success : theme.colors.background}
            />
            <Text style={styles.copyButtonText}>{copied ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>
        </View>

        {/* Share Button Row */}
        <TouchableOpacity style={styles.shareButton} onPress={handleNativeShare} activeOpacity={0.8}>
          <Ionicons name="share-social" size={20} color={theme.colors.background} />
          <Text style={styles.shareButtonText}>Share Invitation Link</Text>
        </TouchableOpacity>

        {/* Social Shortcuts Grid */}
        <Text style={styles.sectionLabel}>Share via Social Apps</Text>
        <View style={styles.socialGrid}>
          <TouchableOpacity style={styles.socialItem} onPress={() => handleSocialShare('whatsapp')}>
            <View style={[styles.socialIconBox, { backgroundColor: '#25D366' }]}>
              <Ionicons name="logo-whatsapp" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialItem} onPress={() => handleSocialShare('instagram')}>
            <View style={[styles.socialIconBox, { backgroundColor: '#E1306C' }]}>
              <Ionicons name="logo-instagram" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Instagram</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialItem} onPress={() => handleSocialShare('telegram')}>
            <View style={[styles.socialIconBox, { backgroundColor: '#0088cc' }]}>
              <Ionicons name="paper-plane" size={22} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Telegram</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.socialItem} onPress={() => handleSocialShare('email')}>
            <View style={[styles.socialIconBox, { backgroundColor: theme.colors.primary }]}>
              <Ionicons name="mail" size={24} color="#FFF" />
            </View>
            <Text style={styles.socialLabel}>Email</Text>
          </TouchableOpacity>
        </View>

        {/* Rewards Info Placeholder (Future Ready) */}
        <View style={styles.futureRewardsBox}>
          <Ionicons name="trophy-outline" size={22} color={theme.colors.primary} />
          <View style={styles.rewardsTextContainer}>
            <Text style={styles.rewardsTitle}>Referral Program Coming Soon</Text>
            <Text style={styles.rewardsDesc}>
              In the future, earn badges, unlock advanced crop reports, and get diagnostic guides for every farmer who signs up with your link.
            </Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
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
    width: 90,
    height: 90,
    borderRadius: 45,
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
    marginBottom: theme.spacing.xs,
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
    marginBottom: 6,
  },
  socialLabel: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  futureRewardsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
    backgroundColor: `${theme.colors.primary}08`,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}18`,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  rewardsTextContainer: {
    flex: 1,
  },
  rewardsTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.xs,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  rewardsDesc: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    lineHeight: theme.typography.lineHeight.base,
  },
});
