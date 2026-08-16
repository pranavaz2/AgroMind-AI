import React, { useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  ScrollView,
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
import { useLanguage } from '../../context/LanguageContext';

// Enable LayoutAnimation for Android on Old Architecture
const isNewArch = global.RN$Bridgeless || global.nativeFabricUIManager;
if (!isNewArch && Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HelpCentreScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const FAQS = [
    {
      id: '1',
      category: 'Getting Started',
      question: t('help.faq1_q') || 'What is AgroMind AI?',
      answer: t('help.faq1_a') || 'AgroMind AI is a smart farming assistant mobile application that uses advanced AI technology to help farmers detect crop diseases, receive weather alerts, and get advice.',
    },
    {
      id: '2',
      category: 'Getting Started',
      question: t('help.faq2_q') || 'How do I register an account?',
      answer: t('help.faq2_a') || 'To create an account, open the app, tap the Sign Up link at the login screen, enter your details, and click Register.',
    },
    {
      id: '3',
      category: 'Crop Scan',
      question: t('help.faq3_q') || 'How do I scan a crop for disease detection?',
      answer: t('help.faq3_a') || 'Navigate to the Scan tab from the bottom tab bar. Point your camera at the affected crop leaf and click the Capture button.',
    },
    {
      id: '4',
      category: 'Crop Scan',
      question: t('help.faq4_q') || 'Can I scan multiple crop diseases?',
      answer: t('help.faq4_a') || 'Yes! The AI currently supports classification for several major leaf diseases in Potatoes, Tomatoes, and Lemons.',
    },
    {
      id: '5',
      category: 'AI Accuracy',
      question: t('help.faq5_q') || 'How accurate is the AgroMind AI prediction?',
      answer: t('help.faq5_a') || 'AgroMind AI is built on a highly trained MobileNetV2 architecture with a 96.8% validation accuracy under test datasets.',
    },
    {
      id: '6',
      category: 'Internet Issues',
      question: t('help.faq6_q') || 'Does the app require an internet connection?',
      answer: t('help.faq6_a') || 'Yes, AgroMind AI connects to our cloud AI service to analyze crop leaves in real-time with comprehensive multi-crop disease detection.',
    },
  ];

  const categories = ['All', 'Getting Started', 'Crop Scan', 'AI Accuracy', 'Internet Issues'];

  const handleToggleExpand = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  const filteredFaqs = FAQS.filter((faq) => {
    const matchesCategory = selectedCategory === 'All' || faq.category === selectedCategory;
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const renderFaqItem = ({ item }) => {
    const isExpanded = expandedId === item.id;
    return (
      <View style={styles.faqCard}>
        <TouchableOpacity
          style={styles.faqHeader}
          onPress={() => handleToggleExpand(item.id)}
          activeOpacity={0.7}
        >
          <Text style={styles.faqQuestion}>{item.question}</Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={theme.colors.primary}
          />
        </TouchableOpacity>
        {isExpanded && (
          <View style={styles.faqAnswerContainer}>
            <Text style={styles.faqAnswer}>{item.answer}</Text>
          </View>
        )}
      </View>
    );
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
        <Text style={styles.headerTitle}>{t('help.title') || 'Help Centre'}</Text>
        <View style={styles.backButtonPlaceholder} />
      </View>

      {/* Search and Categories inside static header area to keep layout clean */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={theme.colors.textSoft} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('help.searchPlaceholder') || 'Search FAQs...'}
            placeholderTextColor={theme.colors.textSoft}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* FlatList for FAQ items */}
      <FlatList
        data={filteredFaqs}
        keyExtractor={(item) => item.id}
        renderItem={renderFaqItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.categoriesWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesList}>
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                    onPress={() => setSelectedCategory(cat)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.categoryText, isSelected && styles.categoryTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="help-circle-outline" size={48} color={theme.colors.textSoft} />
            <Text style={styles.emptyText}>{t('common.noData') || 'No FAQs found.'}</Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footerContainer}>
            <Text style={styles.supportTitle}>{t('help.supportTitle') || 'Need More Help?'}</Text>
            <Text style={styles.supportDesc}>
              {t('help.supportDesc') || 'If you cannot find the answer in our FAQ, get in touch with our team.'}
            </Text>
            <TouchableOpacity
              style={styles.contactButton}
              onPress={() => navigation.navigate(DRAWER_ROUTES.CONTACT_SUPPORT)}
              activeOpacity={0.8}
            >
              <Ionicons name="mail-outline" size={18} color={theme.colors.background} />
              <Text style={styles.contactButtonText}>{t('help.contactCta') || 'Contact Support'}</Text>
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
  searchContainer: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xs,
    backgroundColor: theme.colors.background,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    height: 48,
    paddingHorizontal: theme.spacing.md,
  },
  searchIcon: {
    marginRight: theme.spacing.xs,
  },
  searchInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
  },
  listContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  categoriesWrapper: {
    marginVertical: theme.spacing.md,
  },
  categoriesList: {
    gap: theme.spacing.xs,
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
    minHeight: 52,
  },
  faqQuestion: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.semibold,
    paddingRight: theme.spacing.sm,
  },
  faqAnswerContainer: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSubtle,
    backgroundColor: theme.colors.surfaceSoft,
  },
  faqAnswer: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl * 2,
    gap: theme.spacing.md,
  },
  emptyText: {
    color: theme.colors.textSoft,
    fontSize: theme.typography.size.sm,
  },
  footerContainer: {
    marginTop: theme.spacing.xl,
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    alignItems: 'center',
  },
  supportTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size.sm,
    fontWeight: theme.typography.weight.bold,
    marginBottom: theme.spacing.xs,
  },
  supportDesc: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size.xs,
    lineHeight: theme.typography.lineHeight.base,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    height: 48,
    width: '100%',
  },
  contactButtonText: {
    color: theme.colors.background,
    fontWeight: theme.typography.weight.bold,
    fontSize: theme.typography.size.sm,
  },
});
