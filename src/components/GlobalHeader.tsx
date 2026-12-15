import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type GlobalHeaderProps = {
  screenTitle: string;
  onProfilePress: () => void;
};

const GlobalHeader = ({ screenTitle, onProfilePress }: GlobalHeaderProps) => {
  const insets = useSafeAreaInsets();

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}>
      <View>
        <Text style={styles.date}>{currentDate}</Text>
        <Text style={styles.appName}>{screenTitle}</Text>
      </View>

      <TouchableOpacity
        style={styles.profileButton}
        activeOpacity={0.7}
        onPress={onProfilePress}
      >
        <FontAwesome name="user" size={28} color="#2563EB" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#F0F8FF',
  },
  appName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172554',
  },
  date: {
    fontSize: 13,
    color: '#666666',
  },
  profileButton: {
    padding: 8,
  },
});

export default GlobalHeader;
