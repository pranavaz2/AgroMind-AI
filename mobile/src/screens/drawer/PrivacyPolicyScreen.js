import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>Last Updated: June 26, 2026</Text>

        <Text style={styles.introduction}>
          At AgroMind AI, we are committed to protecting your privacy. This Privacy Policy explains how we collect, use, store, and secure your personal and agricultural data when you use the AgroMind AI mobile application and backend services.
        </Text>

        {/* Section 1 */}
        <Text style={styles.sectionHeading}>1. Information We Collect</Text>
        <Text style={styles.bodyText}>
          We collect personal and account information to provide and improve our smart farming tools:
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Account Information:</Text> Full name, email address, password hash, language preference, and location when you register.
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Farming Records:</Text> Crop names, farm locations, sizes (in acres or hectares), and crop scan histories.
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Usage Data:</Text> Diagnostic logs, AI assistant conversations, community posts, comments, likes, and voice files.
        </Text>

        {/* Section 2 */}
        <Text style={styles.sectionHeading}>2. Device Permissions</Text>
        <Text style={styles.bodyText}>
          To enable smart farming features on your mobile device, we require access to the following permissions:
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Camera Permission:</Text> Used to capture live photos of affected crop leaves inside the crop scan interface.
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Gallery Permission:</Text> Allows you to select previously captured leaf images from your storage roll.
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Location Permission (GPS):</Text> Required to fetch accurate regional weather insights, schedule farming reminders, and configure crop logs.
        </Text>
        <Text style={styles.bulletPoint}>
          • <Text style={styles.boldText}>Notifications:</Text> Sends real-time disease alerts, extreme weather forecasts, scan processing completions, and scheduling updates.
        </Text>

        {/* Section 3 */}
        <Text style={styles.sectionHeading}>3. Cloudinary Uploads & AI Processing</Text>
        <Text style={styles.bodyText}>
          When you upload or capture a leaf photo for crop scan diagnosis:
        </Text>
        <Text style={styles.bulletPoint}>
          • The image is securely uploaded to Cloudinary servers.
        </Text>
        <Text style={styles.bulletPoint}>
          • The image URL is passed to our in-process TensorFlow prediction models.
        </Text>
        <Text style={styles.bulletPoint}>
          • Our systems run transfer learning predictions to identify potato, tomato, or lemon diseases.
        </Text>
        <Text style={styles.bulletPoint}>
          • The resulting disease prediction (confidence, category, summary, prevention tips, and treatment advice) is saved alongside the image URL in the database for history tracking.
        </Text>

        {/* Section 4 */}
        <Text style={styles.sectionHeading}>4. Data Security & Storage</Text>
        <Text style={styles.bodyText}>
          Your data is stored securely in our Neon PostgreSQL database. We use industry-standard encryption, SSL transport layers, hashed passwords (via bcrypt), and secure JWT signatures to prevent unauthorized access.
        </Text>

        {/* Section 5 */}
        <Text style={styles.sectionHeading}>5. User Rights</Text>
        <Text style={styles.bodyText}>
          You have the right to access your personal data, update your profile options, change location preferences, or request full account deletion. Deleting your account will remove all associated farms, scans, community logs, and records from our database.
        </Text>

        {/* Section 6 */}
        <Text style={styles.sectionHeading}>6. Contact Information</Text>
        <Text style={styles.bodyText}>
          If you have any questions, concerns, or requests regarding this Privacy Policy, please contact our support team at:
        </Text>
        <Text style={styles.emailText}>support@agromind.ai</Text>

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
  lastUpdated: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.xs,
    marginBottom: theme.spacing.sm,
  },
  introduction: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.lg,
  },
  sectionHeading: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: theme.typography.weight.bold,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  bodyText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.sm,
  },
  bulletPoint: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
    paddingLeft: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  boldText: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  emailText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    fontSize: theme.typography.size.sm,
    marginTop: theme.spacing.xs,
  },
});
