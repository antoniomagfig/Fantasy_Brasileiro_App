import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

function TabIcon({ name, color }: { name: SymbolViewProps['name']; color: ColorValue }) {
  return <SymbolView name={name} tintColor={color} size={24} />;
}

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border },
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ligas',
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: 'trophy', android: 'trophy', web: 'trophy' }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="tabela"
        options={{
          title: 'Tabela',
          headerTitle: 'Brasileirão',
          tabBarIcon: ({ color }) => (
            <TabIcon
              name={{ ios: 'list.number', android: 'leaderboard', web: 'leaderboard' }}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => (
            <TabIcon
              name={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
