/**
 * Cloud compute resource types for the Compute dashboard.
 * Dependency-free domain model covering servers, flavors, hypervisors, and
 * volume attachments for TanStack Query REST flows.
 */

/** Server lifecycle statuses exercised by the dataset. */
export type ServerStatus =
  | 'ACTIVE'
  | 'BUILD'
  | 'ERROR'
  | 'SHUTOFF'
  | 'PAUSED'
  | 'RESIZE'
  | 'SHELVED';
/** Human-readable instance power state. */
export type PowerState = 'RUNNING' | 'SHUTDOWN' | 'PAUSED' | 'NOSTATE' | 'CRASHED';
/** Power lifecycle action supported by the compute control plane. */
export type ServerAction = 'start' | 'stop' | 'reboot';
export type HypervisorState = 'up' | 'down';
export type HypervisorStatus = 'enabled' | 'disabled';
export type VolumeStatus = 'in-use' | 'available' | 'error';

export interface ServerAddress {
  /** Virtual network name the address belongs to */
  network: string;
  ip: string;
  type: 'fixed' | 'floating';
  version: 4 | 6;
}

export interface Server {
  id: string;
  name: string;
  status: ServerStatus;
  powerState: PowerState;
  /** Transient task (e.g. 'spawning', 'resize_migrating'), or null when steady */
  taskState: string | null;
  flavorId: string;
  imageName: string;
  /** Hypervisor hostname (OS-EXT-SRV-ATTR:host) */
  host: string;
  availabilityZone: string;
  /** SSH keypair name, or null when booted without one */
  keyName: string | null;
  locked: boolean;
  tenant: string;
  launchedAt: string;
  addresses: ServerAddress[];
}

export interface Flavor {
  id: string;
  name: string;
  vcpus: number;
  ramMb: number;
  diskGb: number;
  ephemeralGb: number;
  swapMb: number;
  isPublic: boolean;
}

export interface Hypervisor {
  id: string;
  hostname: string;
  /** e.g. QEMU, KVM */
  type: string;
  state: HypervisorState;
  status: HypervisorStatus;
  vcpus: number;
  vcpusUsed: number;
  memoryMb: number;
  memoryMbUsed: number;
  localGb: number;
  localGbUsed: number;
  runningVms: number;
}

export interface VolumeAttachment {
  id: string;
  /** Guest device path, e.g. /dev/vda */
  device: string;
  volumeName: string;
  sizeGb: number;
  bootable: boolean;
  status: VolumeStatus;
}

export type Health = 'healthy' | 'degraded' | 'critical';

export interface ComputeSummary {
  servers: number;
  activeServers: number;
  vcpusUsed: number;
  vcpusTotal: number;
  memoryMbUsed: number;
  memoryMbTotal: number;
  hypervisors: number;
  hypervisorsUp: number;
  health: Health;
}
