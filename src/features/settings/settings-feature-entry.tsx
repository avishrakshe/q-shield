import Ionicons from '@expo/vector-icons/Ionicons'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import { Linking, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { QGRADE_API } from '@/features/qgrade/data-access/qgrade-api'
import { Eyebrow, Panel, UiScreen, type IconName } from '@/features/ui/ui-kit'
import { UiPressable } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'

function Row({
  icon,
  title,
  detail,
  onPress,
  external,
}: {
  icon: IconName
  title: string
  detail?: string
  onPress(): void
  external?: boolean
}) {
  return (
    <UiPressable
      haptic="select"
      onPress={onPress}
      scaleTo={0.985}
      style={{ alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 }}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: C.panel2,
          borderColor: C.line,
          borderRadius: 12,
          borderWidth: 1,
          height: 36,
          justifyContent: 'center',
          width: 36,
        }}
      >
        <Ionicons color={C.accentSoft} name={icon} size={17} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 15 }}>{title}</Text>
        {detail ? <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 12.5 }}>{detail}</Text> : null}
      </View>
      <Ionicons color={C.faint} name={external ? 'open-outline' : 'chevron-forward'} size={16} />
    </UiPressable>
  )
}

export function SettingsFeatureEntry() {
  const router = useRouter()
  const { cluster } = useAppCluster()
  const version = Constants.expoConfig?.version ?? '1.0.0'

  return (
    <UiScreen eyebrow="Q-Shield" title="Settings">
      <Panel style={{ gap: 0, paddingVertical: 8 }}>
        <Row
          detail={`${cluster.label} · RPC and wallet authorization target`}
          icon="server-outline"
          onPress={() => router.push('/settings/cluster')}
          title="Network"
        />
      </Panel>

      <Eyebrow color={C.faint}>About</Eyebrow>
      <Panel delay={60} style={{ gap: 0, paddingVertical: 8 }}>
        <Row
          detail="Ratings, methodology and every rated asset"
          external
          icon="globe-outline"
          onPress={() => Linking.openURL(QGRADE_API)}
          title="q-grade.vercel.app"
        />
        <Row
          detail="Open source on GitHub"
          external
          icon="logo-github"
          onPress={() => Linking.openURL('https://github.com/avishrakshe/q-shield')}
          title="Source code"
        />
        <Row
          detail="Market and token-security data"
          external
          icon="stats-chart-outline"
          onPress={() => Linking.openURL('https://www.coingecko.com')}
          title="Data by CoinGecko"
        />
      </Panel>

      <View style={{ alignItems: 'center', gap: 4, paddingTop: 12 }}>
        <Text style={{ color: C.muted, fontFamily: F.displaySemi, fontSize: 13 }}>Q-Shield v{version}</Text>
        <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5, textAlign: 'center' }}>
          Not financial advice. Grades describe key control, not price or project quality.
        </Text>
      </View>
    </UiScreen>
  )
}
