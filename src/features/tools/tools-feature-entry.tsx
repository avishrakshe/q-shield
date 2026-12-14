import Ionicons from '@expo/vector-icons/Ionicons'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Clipboard from 'expo-clipboard'
import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'

import { Body, Chip, Eyebrow, H2, Panel, UiButton, UiScreen, type IconName } from '@/features/ui/ui-kit'
import { UiPressable, tap } from '@/features/ui/ui-pressable'
import { C, F } from '@/features/ui/ui-tokens'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { WalletFeatureBalance } from '@/features/wallet/wallet-feature-balance'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

const ACTIONS: { title: string; body: string; icon: IconName; href: '/tools/wallet-actions' }[] = [
  {
    body: 'Sign in with Solana, sign a message, sign or send a transaction through Mobile Wallet Adapter.',
    href: '/tools/wallet-actions',
    icon: 'finger-print-outline',
    title: 'Wallet actions',
  },
]

export function ToolsFeatureEntry() {
  const wallet = useMobileWallet()
  const router = useRouter()
  const account = wallet.account

  return (
    <UiScreen eyebrow="Mobile Wallet Adapter" title="Wallet">
      {account ? (
        <>
          <AccountCard
            address={account.address}
            disconnect={wallet.disconnect}
            label={account.label ?? 'Mobile wallet'}
          />
          <WalletFeatureBalance account={account} />
        </>
      ) : (
        <Panel glow style={{ gap: 14 }}>
          <H2>No wallet connected</H2>
          <Body>
            Q-Shield works with any Mobile Wallet Adapter wallet, including the Seeker&apos;s built-in Seed Vault
            wallet.
          </Body>
          <WalletUiConnectButton connect={wallet.connect} size="lg">
            Connect wallet
          </WalletUiConnectButton>
        </Panel>
      )}

      {ACTIONS.map((a, i) => (
        <UiPressable key={a.href} onPress={() => router.push(a.href)} scaleTo={0.98}>
          <Panel delay={80 + i * 60} style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
            <View
              style={{
                alignItems: 'center',
                backgroundColor: '#ff7a2f1f',
                borderRadius: 14,
                height: 44,
                justifyContent: 'center',
                width: 44,
              }}
            >
              <Ionicons color={C.accent} name={a.icon} size={22} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.fg, fontFamily: F.displaySemi, fontSize: 16 }}>{a.title}</Text>
              <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 13, lineHeight: 18 }}>{a.body}</Text>
            </View>
            <Ionicons color={C.faint} name="chevron-forward" size={18} />
          </Panel>
        </UiPressable>
      ))}
    </UiScreen>
  )
}

function AccountCard({ address, disconnect, label }: { address: string; disconnect(): Promise<void>; label: string }) {
  const { data: skr } = useGetPrimarySkrDomain(address as never)
  const { data: seeker } = useHasSeekerGenesisToken(address as never)
  return (
    <Panel glow>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Eyebrow>{label}</Eyebrow>
        {seeker ? (
          <Chip color={C.good} icon="checkmark-circle">
            Seeker verified
          </Chip>
        ) : null}
      </View>
      <Text style={{ color: C.fg, fontFamily: F.display, fontSize: 26, letterSpacing: -0.8 }}>
        {skr ?? `${address.slice(0, 4)}…${address.slice(-4)}`}
      </Text>
      <UiPressable
        haptic={false}
        onPress={async () => {
          await Clipboard.setStringAsync(address)
          tap('success')
        }}
        style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}
      >
        <Text numberOfLines={1} style={{ color: C.muted, flexShrink: 1, fontFamily: 'monospace', fontSize: 12 }}>
          {address}
        </Text>
        <Ionicons color={C.faint} name="copy-outline" size={14} />
      </UiPressable>
      <UiButton icon="power" onPress={() => void disconnect()} size="sm" variant="danger">
        Disconnect
      </UiButton>
    </Panel>
  )
}
