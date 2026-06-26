import React, { useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import ScreenContainer from '../../components/ScreenContainer';
import { theme } from '../../constants/theme';
import { DRAWER_ROUTES } from '../../constants/routes';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FAQS = [
  {
    id: '1',
    category: 'Getting Started',
    question: 'What is AgroMind AI?',
    answer: 'AgroMind AI is a smart farming assistant mobile application that uses advanced AI technology to help farmers detect crop diseases, receive personalized weather alerts, chat with a virtual farming assistant, and connect with a local farming community.',
  },
  {
    id: '2',
    category: 'Getting Started',
    question: 'How do I register an account?',
    answer: 'To create an account, open the app, tap the Sign Up link at the login screen, enter your full name, email, password, and click the Register button. A token will automatically keep you logged in.',
  },
  {
    id: '3',
    category: 'Crop Scan',
    question: 'How do I scan a crop for disease detection?',
    answer: 'Navigate to the Scan tab from the bottom tab bar. Point your camera at the affected crop leaf and click the Capture button, or choose a leaf photo from your gallery. Ensure the image is clear and well-lit for accurate analysis.',
  },
  {
    id: '4',
    category: 'Crop Scan',
    question: 'Can I scan multiple crop diseases?',
    answer: 'Yes! The AI currently supports classification for several major leaf diseases in Potatoes, Tomatoes, and Lemons, with regular updates expanding to other common crops.',
  },
  {
    id: '5',
    category: 'AI Accuracy',
    question: 'How accurate is the AgroMind AI prediction?',
    answer: 'AgroMind AI is built on a highly trained MobileNetV2 architecture with a 96.8% validation accuracy under test datasets. However, conditions in fields can vary, so results should be verified locally or discussed with a local agronomist.',
  },
  {
    id: '6',
    category: 'Internet Issues',
    question: 'Does the app work offline?',
    answer: 'Yes! AgroMind AI includes on-device model support so you can perform scans in areas with low or no internet connectivity. When you reconnect, the app will sync your scan history with the database in the background.',
  },
  {
    id: '7',
    category: 'Account',
    question: 'How do I update my profile details?',
    answer: 'Go to the Profile screen and scroll to your settings. You can edit your full name, update your phone number, or change your region/preferred language.',
  },
  {
    id: '8',
    category: 'Notifications',
    question: 'How do I toggle weather alerts?',
    answer: 'Go to Settings in the navigation drawer or tab bar, select Notification Settings, and toggle weather and disease alert switches on or off.',
  },
  {
    id: '9',
    category: 'Weather',
    question: 'How does the app fetch local weather?',
    answer: 'The app uses your device\'s GPS location (or manual farm location) to fetch real-time forecasts and farming insights from OpenWeatherMap.',
  },
  {
    id: '10',
    category: 'Voice Assistant',
    question: 'What is the Voice Assistant?',
    answer: 'The Voice Assistant allows you to speak or type questions in English or your local language. Powered by Gemini AI, it answers within seconds with clear agricultural advice.',
  },
];

export default function HelpCentreScreen() {
  const navigation = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Getting Started', 'Crop Scan', 'AI Accuracy', 'Internet Issues', 'Account', 'Notifications', 'Weather', 'Voice Assistant'];

  const handleToggleExpand = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  const filteredFaqs = FAQS.filter((faq) => {
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <ScreenContainer padded={false}>
      {/* Custom Header Row */}
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Centre</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={theme.colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search FAQs, problems, etc..."
          placeholderTextColor={theme.colors.textSoft}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category List */}
      <View style={styles.categoriesOuter}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoriesList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.categoryPill,
                selectedCategory === item && styles.categoryPillActive,
              ]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === item && styles.categoryTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* FAQs List */}
      <FlatList
        data={filteredFaqs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="help-circle-outline" size={48} color={theme.colors.textSoft} />
            <Text style={styles.emptyText}>No FAQs found matching your criteria.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isExpanded = expandedId === item.id;
          return (
            <View style={styles.faqCard}>
              <TouchableOpacity
                style={styles.faqHeader}
                onPress={() => handleToggleExpand(item.id)}
                activeOpacity={0.8}
              >
                <View style={styles.questionBlock}>
                  <Text style={styles.faqCategory}>{item.category}</Text>
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
              {isExpanded && (
                <View style={styles.faqAnswerContainer}>
                  <Text style={styles.faqAnswer}>{item.answer}</Text>
                </View>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <View style={styles.supportCard}>
            <Text style={styles.supportTitle}>Still need help?</Text>
            <Text style={styles.supportDesc}>
              Can't find the answer you are looking for? Reach out to our customer support team directly.
            </Text>
            <TouchableOpacity
              style={styles.supportButton}
              onPress={() => navigation.navigate(DRAWER_ROUTES.CONTACT_SUPPORT)}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbox-ellipses-outline" size={18} color={theme.colors.background} />
              <Text style={styles.supportButtonText}>Contact Support</Text>
            </TouchableOpacity>
          </View>
        }
      />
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.md,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    height: 48,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
  },
  categoriesOuter: {
    marginVertical: theme.spacing.md,
  },
  categoriesList: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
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
  listContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 40,
  },
  faqCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    marginBottom: theme.spacing.sm,
    overflow: 'hidden',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  questionBlock: {
    flex: 1,
  },
  faqCategory: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  faqQuestion: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
  },
  faqAnswerContainer: {
    padding: theme.spacing.md,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: `${theme.colors.borderSubtle}50`,
  },
  faqAnswer: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.sm,
    lineHeight: theme.typography.lineHeight.base,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.size.sm,
    textAlign: 'center',
  },
  supportCard: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    backgroundColor: `${theme.colors.primary}08`,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}20`,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  supportTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.md,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  supportDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    textAlign: 'center',
    lineHeight: theme.typography.lineHeight.base,
    marginBottom: theme.spacing.md,
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    height: 40,
  },
  supportButtonText: {
    color: theme.colors.background,
    fontWeight: 'bold',
    fontSize: theme.typography.size.xs,
  },
});
