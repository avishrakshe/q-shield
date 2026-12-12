// Post-quantum backup key (ML-DSA-44, FIPS 204) generated on the phone, and a SHA-256 commitment to its public key
// recorded on Q-Grade's DEVNET registry program. This is a demo of the flow Solana's official PQ Key Registry
// will offer (mainnet target 31 March 2027). It is NOT that registry, and devnet records protect nothing.
import { sha256 } from '@noble/hashes/sha2.js'
import { ml_dsa44 } from '@noble/post-quantum/ml-dsa.js'
import {
  AccountRole,
  address,
  appendTransactionMessageInstruction,
  assertIsTransactionMessageWithSingleSendingSigner,
  createSolanaRpc,
  createTransactionMessage,
  getAddressEncoder,
  getBase58Decoder,
  getProgramDerivedAddress,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signAndSendTransactionMessageWithSigners,
  type Address,
  type Instruction,
  type TransactionSendingSigner,
} from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import * as SecureStore from 'expo-secure-store'

export const REGISTRY_PROGRAM_ID = address('FBvWi26i3TLjrXRkKGHknSNFGCwhAbZ82GR41hSMZYud')
export const DEVNET_RPC_URL = 'https://api.devnet.solana.com'
const SYSTEM_PROGRAM = address('11111111111111111111111111111111')
/** scheme bit used by the registry (Falcon-512 = 1, ML-DSA-44 = 2, SLH-DSA-128s = 4) */
export const SCHEME_ML_DSA_44 = 2

const devnet = createSolanaRpc(DEVNET_RPC_URL)
const te = new TextEncoder()
const hex = (u: Uint8Array) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (s: string) => Uint8Array.from(s.match(/../g)!.map((h) => parseInt(h, 16)))
const seedKey = (owner: string) => `pq-backup-seed-${owner}`

export interface BackupKey {
  seedHex: string
  publicKey: Uint8Array
  commitment: Uint8Array
  schemes: number
  selfTest: boolean
}

/** Same layout as the registry's computeCommitment: sha256(scheme byte || public key) per scheme, sorted. */
export function commitmentOf(publicKey: Uint8Array): Uint8Array {
  const buf = new Uint8Array(1 + publicKey.length)
  buf[0] = SCHEME_ML_DSA_44
  buf.set(publicKey, 1)
  return sha256(buf)
}

function derive(seed: Uint8Array): BackupKey {
  const { publicKey, secretKey } = ml_dsa44.keygen(seed)
  const msg = te.encode('q-shield self-test')
  const selfTest = ml_dsa44.verify(ml_dsa44.sign(msg, secretKey), msg, publicKey)
  secretKey.fill(0)
  return { seedHex: hex(seed), publicKey, commitment: commitmentOf(publicKey), schemes: SCHEME_ML_DSA_44, selfTest }
}

/** Generate a new key on the device and keep only its 32-byte seed, in Android Keystore-backed secure storage. */
export async function generateBackupKey(owner: string): Promise<BackupKey> {
  const seed = crypto.getRandomValues(new Uint8Array(32))
  const key = derive(seed)
  if (!key.selfTest) throw new Error('ML-DSA-44 self-test failed: the key was not saved.')
  await SecureStore.setItemAsync(seedKey(owner), key.seedHex, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
  seed.fill(0)
  return key
}

export async function loadBackupKey(owner: string): Promise<BackupKey | null> {
  const s = await SecureStore.getItemAsync(seedKey(owner))
  return s ? derive(fromHex(s)) : null
}

export async function deleteBackupKey(owner: string) {
  await SecureStore.deleteItemAsync(seedKey(owner))
}

// ---------- devnet registry ----------

const discriminator = (name: string) => sha256(te.encode(`global:${name}`)).slice(0, 8)
const BACKUP_KEYS_DISCRIMINATOR = sha256(te.encode('account:BackupKeys')).slice(0, 8)

export async function backupPda(owner: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: REGISTRY_PROGRAM_ID,
    seeds: [te.encode('backup'), getAddressEncoder().encode(owner)],
  })
  return pda
}

export interface BackupRecord {
  address: Address
  commitmentHex: string
  schemes: number
  createdAt: number
  updatedAt: number
}

export async function readBackupRecord(owner: string): Promise<BackupRecord | null> {
  const pda = await backupPda(address(owner))
  const { value } = await devnet.getAccountInfo(pda, { commitment: 'confirmed', encoding: 'base64' }).send()
  if (!value) return null
  const b = Uint8Array.from(atob(value.data[0]), (c) => c.charCodeAt(0))
  if (b.length < 89 || !BACKUP_KEYS_DISCRIMINATOR.every((x, i) => b[i] === x)) return null
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength)
  return {
    address: pda,
    commitmentHex: hex(b.slice(40, 72)),
    schemes: b[72]!,
    createdAt: Number(dv.getBigInt64(73, true)),
    updatedAt: Number(dv.getBigInt64(81, true)),
  }
}

export function useBackupRecord(owner: string | undefined) {
  return useQuery({
    enabled: !!owner,
    queryFn: () => readBackupRecord(owner!),
    queryKey: ['pq-backup-record', owner],
    staleTime: 30_000,
  })
}

/** register (new) or update (rotate) the commitment; signed and sent through Mobile Wallet Adapter */
export async function commitOnDevnet({
  owner,
  key,
  exists,
  getTransactionSigner,
}: {
  owner: Address
  key: BackupKey
  exists: boolean
  getTransactionSigner: (address: Address, minContextSlot: bigint) => TransactionSendingSigner
}): Promise<string> {
  const { context, value: blockhash } = await devnet.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const signer = getTransactionSigner(owner, context.slot)
  const pda = await backupPda(owner)
  const data = new Uint8Array(8 + 32 + 1)
  data.set(discriminator(exists ? 'update' : 'register'), 0)
  data.set(key.commitment, 8)
  data[40] = key.schemes
  const ix: Instruction = {
    accounts: exists
      ? [
          { address: owner, role: AccountRole.READONLY_SIGNER, signer } as never,
          { address: pda, role: AccountRole.WRITABLE },
        ]
      : [
          { address: owner, role: AccountRole.WRITABLE_SIGNER, signer } as never,
          { address: pda, role: AccountRole.WRITABLE },
          { address: SYSTEM_PROGRAM, role: AccountRole.READONLY },
        ],
    data,
    programAddress: REGISTRY_PROGRAM_ID,
  }
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(ix, m),
  )
  assertIsTransactionMessageWithSingleSendingSigner(message)
  const sig = await signAndSendTransactionMessageWithSigners(message)
  return getBase58Decoder().decode(sig)
}

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`
export const commitmentHex = (k: BackupKey) => hex(k.commitment)
