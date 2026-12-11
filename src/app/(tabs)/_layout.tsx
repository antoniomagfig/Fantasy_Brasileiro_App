import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { StyleSheet, View, type ColorValue } from 'react-native';

import { NotificationBell } from '@/components/notification-bell';
import { FontFamilies } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MarketBadge } from '@/features/market/market-badge';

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
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: FontFamilies.display['700'], fontSize: 22 },
        tabBarLabelStyle: { fontFamily: FontFamilies.body['600'], fontSize: 11 },
        // Sino em todas as abas: as notificações são de todas as ligas, e o
        // menu continua com três abas (Ligas, Tabela, Perfil).
        // O selo do mercado também vale para todas as ligas.
        headerRight: () => (
          <View style={styles.headerRight}>
            <MarketBadge />
            <NotificationBell />
          </View>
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

const styles = StyleSheet.create({
  headerRight: { flexDirection: 'row', alignItems: 'center' },
});
