import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useAuthStore } from '../store/authStore';

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
      ]}
    >
      <TouchableOpacity
        style={styles.backButton}
        activeOpacity={0.7}
        onPress={() => navigation.goBack()}
      >
        <FontAwesome name="arrow-left" size={16} color="#172554" />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>

      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Account Information</Text>

        <View style={styles.infoRow}>
          <FontAwesome name="user" size={18} color="#2563EB" />
          <View style={styles.infoContent}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{user?.name || 'Not available'}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <FontAwesome name="at" size={18} color="#2563EB" />
          <View style={styles.infoContent}>
            <Text style={styles.label}>Username</Text>
            <Text style={styles.value}>
              {user?.username || 'Not available'}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <FontAwesome name="envelope" size={18} color="#2563EB" />
          <View style={styles.infoContent}>
            <Text style={styles.label}>Email Address</Text>
            <Text style={styles.value}>{user?.email || 'Not available'}</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.logoutButton}
        activeOpacity={0.8}
        onPress={handleLogout}
      >
        <FontAwesome name="sign-out" size={20} color="#FFFFFF" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F8FF',
    padding: 20,
  },

  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },

  backText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#172554',
  },

  infoCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#172554',
    marginBottom: 20,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  infoContent: {
    marginLeft: 15,
    flex: 1,
  },

  label: {
    fontSize: 12,
    color: '#888888',
    marginBottom: 4,
  },

  value: {
    fontSize: 15,
    color: '#172554',
    fontWeight: '500',
  },

  logoutButton: {
    flexDirection: 'row',
    backgroundColor: '#DC2626',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
    gap: 10,
  },

  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
