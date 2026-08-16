/**
 * ErrorBoundary
 * ─────────────
 * Catches any uncaught JavaScript error in the React tree and shows
 * a friendly recovery screen instead of a blank white crash screen.
 *
 * Usage: Wrap the entire app in App.js:
 *   <ErrorBoundary>
 *     <AppProviders>...</AppProviders>
 *   </ErrorBoundary>
 */

import { Component } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary] Uncaught error:', error, info);
  }

  async handleRestart() {
    try {
      await Updates.reloadAsync();
    } catch {
      // If expo-updates isn't available, just reset the error state
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container}>
        <View style={styles.iconBox}>
          <Ionicons name="warning-outline" size={48} color="#EF4444" />
        </View>
        <Text style={styles.title}>Oops! Something went wrong</Text>
        <Text style={styles.subtitle}>
          AgroMind AI ran into an unexpected error. Your data is safe — please restart the app.
        </Text>
        {__DEV__ && this.state.error && (
          <Text style={styles.devError} numberOfLines={4}>
            {this.state.error.toString()}
          </Text>
        )}
        <TouchableOpacity style={styles.button} onPress={() => this.handleRestart()}>
          <Ionicons name="refresh" size={18} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.buttonText}>Restart App</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030B07',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  iconBox: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#1A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#3A1515',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F1F5F0',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#8A9E8A',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  devError: {
    fontSize: 11,
    color: '#EF4444',
    backgroundColor: '#1A0A0A',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    width: '100%',
    fontFamily: 'monospace',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22C55E',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
