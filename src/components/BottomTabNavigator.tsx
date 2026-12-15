import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

import NoteScreen from '../screens/NoteScreen';
import ExpenditureScreen from '../screens/ExpenditureScreen';
import TaskScreen from '../screens/TaskScreen';

export type RootTabParamList = {
  Notes: undefined;
  Task: undefined;
  Expenditure: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const NotesIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome name="sticky-note-o" color={color} size={size} />
);

const ExpenditureIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome name="money" color={color} size={size} />
);

const TaskIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome name="tasks" color={color} size={size} />
);

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#03791c',
        tabBarInactiveTintColor: '#888888',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        tabBarStyle: {
          height: 65,
          paddingBottom: 8,
          paddingTop: 8,
          backgroundColor: '#FFFFFF',
        },
        sceneStyle: {
          backgroundColor: '#F0F8FF',
        },
      }}
    >
      <Tab.Screen
        name="Notes"
        component={NoteScreen}
        options={{
          tabBarIcon: NotesIcon,
        }}
      />

      <Tab.Screen
        name="Task"
        component={TaskScreen}
        options={{
          tabBarIcon: TaskIcon,
        }}
      />

      <Tab.Screen
        name="Expenditure"
        component={ExpenditureScreen}
        options={{
          tabBarIcon: ExpenditureIcon,
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
