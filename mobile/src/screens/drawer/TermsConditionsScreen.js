import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';

export default function TermsConditionsScreen() {
  const navigation = useNavigation();

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Terms & Conditions</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.lastUpdated}>Last Updated: June 26, 2026</Text>

        <Text style={styles.introduction}>
          Welcome to AgroMind AI. Please read these Terms & Conditions carefully before using our mobile application and related API services. By registering or using the app, you agree to comply with and be bound by these terms.
        </Text>

        {/* Section 1 */}
        <Text style={styles.sectionHeading}>1. Acceptable Use</Text>
        <Text style={styles.bodyText}>
          You agree to use AgroMind AI only for lawful purposes related to agriculture, crop health, farm management, and community interactions. You must not post harmful, fraudulent, obscene, or offensive content in the community forums, nor attempt to disrupt our servers or prediction pipelines.
        </Text>

        {/* Section 2 */}
        <Text style={styles.sectionHeading}>2. AI Prediction Disclaimer</Text>
        <View style={styles.warningBox}>
          <Ionicons name="warning-outline" size={20} color={theme.colors.warning} />
          <Text style={styles.warningText}>
            AgroMind AI crop disease detection is powered by automated computer vision models (MobileNetV2). While our models have high validation accuracy (96.8%), AI predictions are automatically generated estimation results only.
          </Text>
        </View>
        <Text style={styles.bodyText}>
          The accuracy of disease detection can be heavily affected by image blur, lighting conditions, leaves blocking the cameras, or atypical disease variants. Predictions should NOT be used as absolute proof of crop condition.
        </Text>

        {/* Section 3 */}
        <Text style={styles.sectionHeading}>3. Agricultural Advice Disclaimer</Text>
        <Text style={styles.bodyText}>
          All information, predictions, treatment suggestions, next steps, and insights provided by the application (including advice from the Voice/Text Assistant or Community Forums) are for **informational and educational purposes only**.
        </Text>
        <Text style={styles.bodyText}>
          AgroMind AI does NOT provide professional agronomic or legal consultation. You must independently consult a local qualified agronomist, crop consultant, or agricultural extension officer before purchasing, applying, or utilizing chemical pesticides, fungicides, fertilizers, or modifying farming strategies.
        </Text>

        {/* Section 4 */}
        <Text style={styles.sectionHeading}>4. User Responsibilities</Text>
        <Text style={styles.bodyText}>
          As a user of AgroMind AI, you are fully responsible for:
        </Text>
        <Text style={styles.bulletPoint}>
          • Ensuring that you have necessary rights and permissions to capture and upload photos of crops and locations.
        </Text>
        <Text style={styles.bulletPoint}>
          • Safeguarding your login credentials and securing your account.
        </Text>
        <Text style={styles.bulletPoint}>
          • Following safety guidelines, protective gear mandates, and product instructions when implementing any chemical/organic treatment suggestions.
        </Text>

        {/* Section 5 */}
        <Text style={styles.sectionHeading}>5. Intellectual Property</Text>
        <Text style={styles.bodyText}>
          The application software, source code, design elements, logo, custom AI models, and databases are the exclusive property of AgroMind AI. User-generated community posts and content belong to the respective authors, but you grant AgroMind AI a worldwide license to host, display, and analyze such content.
        </Text>

        {/* Section 6 */}
        <Text style={styles.sectionHeading}>6. Limitation of Liability</Text>
        <Text style={styles.bodyText}>
          AgroMind AI and its developers shall not be liable for any direct, indirect, incidental, or consequential damages, crop losses, financial losses, or resource failures resulting from your use of, or inability to use, the application or reliance on its automated suggestions.
        </Text>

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
  warningBox: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    backgroundColor: `${theme.colors.warning}10`,
    borderWidth: 1,
    borderColor: `${theme.colors.warning}30`,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginVertical: theme.spacing.sm,
  },
  warningText: {
    flex: 1,
    color: theme.colors.warning,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    fontWeight: '500',
  },
});
