import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, type ColorValue } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

function TabIcon({ name, color }: { name: SymbolViewProps['name']; color: ColorValue }) {
  return <SymbolView name={name} tintColor={color} size={24} />;
}

export default function TabsLayout() {
  const theme = useTheme();
  const { signOut } = useAuth();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: { backgroundColor: theme.background, borderTopColor: theme.border },
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            onPress={() => signOut()}
            style={{ paddingHorizontal: Spacing.three }}>
            <ThemedText type="link">Sair</ThemedText>
          </Pressable>
        ),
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
        name="meu-time"
        options={{
          title: 'Meu time',
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: 'tshirt', android: 'apparel', web: 'apparel' }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="free-agency"
        options={{
          title: 'Free agency',
          tabBarIcon: ({ color }) => (
            <TabIcon
              name={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tabela"
        options={{
          title: 'Tabela',
          tabBarIcon: ({ color }) => (
            <TabIcon
              name={{ ios: 'list.number', android: 'leaderboard', web: 'leaderboard' }}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
