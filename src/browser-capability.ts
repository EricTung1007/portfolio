/** Presentation-only OS badge and conservative WebGPU capability check. */
export type PlatformFlavor = 'windows' | 'macos' | 'ios' | 'android' | 'linux' | 'other';
export type BrowserModelTier = 'lite' | 'mobile' | 'small' | 'enhanced';
export interface BrowserCapability {
  gpuAvailable: boolean;
  supportsF16: boolean;
  note: string;
}
export function getPlatformFlavor(): PlatformFlavor {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  // iPadOS can report MacIntel when using a touch-enabled device.
  if (/iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return 'windows';
  if (/Mac/i.test(platform) || /Macintosh/i.test(ua)) return 'macos';
  if (/Linux|X11/i.test(platform + ua)) return 'linux';
  return 'other';
}
export function getSystemBrand(): string {
  switch (getPlatformFlavor()) {
    case 'windows': return 'Eric.exe';
    case 'macos': return 'Eric.dmg';
    case 'ios': return 'Eric.ipa';
    case 'android': return 'Eric.apk';
    case 'linux': return 'Eric.AppImage';
    default: return 'Eric.exe';
  }
}
export async function inspectBrowserCapability(): Promise<BrowserCapability> {
  if (typeof navigator === 'undefined' || !('gpu' in navigator)) {
    return { gpuAvailable: false, supportsF16: false, note: 'No WebGPU available in this browser.' };
  }
  try {
    // Browser adapters are capability checks, not trustworthy VRAM measurements.
    const gpu = (navigator as Navigator & { gpu: { requestAdapter: () => Promise<{ features: Set<string> } | null> } }).gpu;
    const adapter = await gpu.requestAdapter();
    if (!adapter) return { gpuAvailable: false, supportsF16: false, note: 'WebGPU adapter is unavailable.' };
    return { gpuAvailable: true, supportsF16: adapter.features.has('shader-f16'), note: 'WebGPU available; exact free GPU memory cannot be determined.' };
  } catch {
    return { gpuAvailable: false, supportsF16: false, note: 'WebGPU detection failed.' };
  }
}

/** LFM3 community MLC record (published for WebLLM 0.2.85, ABI v0_2_84).
 * The app's short 4K context deliberately limits device memory.
 * Runtime compatibility with 0.2.86 needs a real GPU smoke test.
 */
export const LFM3_MODEL_ID='LFM3-1.7B-q6f16_a-MLC';
const LFM3_REPO='https://huggingface.co/CharlZKP/LFM3-1.7B-MLC';
export const LFM3_RECORD={
 model:LFM3_REPO+'/resolve/main/LFM3-1.7B-q6f16_a-MLC',
 model_id:LFM3_MODEL_ID,
 model_lib:LFM3_REPO+'/resolve/main/libs/LFM3-1.7B-q6f16_a_cs1k-webgpu.wasm',
 required_features:['shader-f16'],
 vram_required_MB:3202.54,
 low_resource_required:true,
 overrides:{context_window_size:4096}
};
export const BROWSER_MODELS={
 mobile:{f16:'Qwen2.5-0.5B-Instruct-q4f16_1-MLC',f32:'Qwen2.5-0.5B-Instruct-q4f32_1-MLC',approxVramMB:945,label:'Qwen2.5 0.5B · Q4'},
 lite:{f16:'SmolLM2-360M-Instruct-q4f16_1-MLC',f32:'SmolLM2-360M-Instruct-q4f32_1-MLC',approxVramMB:376,label:'SmolLM2 360M'},
 small:{f16:LFM3_MODEL_ID,f32:'',approxVramMB:3203,label:'LFM3 1.7B · Q6 (experimental)'},
 enhanced:{f16:'Qwen3.5-2B-q4f16_1-MLC',f32:'Qwen3.5-2B-q4f32_1-MLC',approxVramMB:2245,label:'Qwen3.5 2B'},
} as const;
/** Explicit fallback selection only; no automatic download or substitution. */
export function chooseBrowserModel(tier:BrowserModelTier,capability:BrowserCapability):string|null{
 if(!capability.gpuAvailable)return null;
 return (capability.supportsF16?BROWSER_MODELS[tier].f16:BROWSER_MODELS[tier].f32)||null;
}

/** iOS browsers have tighter process memory limits. Never silently start a larger model. */
export function recommendedTier(platform:PlatformFlavor):BrowserModelTier{return platform==='ios'||platform==='android'?'mobile':'small';}
export function isMobilePlatform(){const p=getPlatformFlavor();return p==='ios'||p==='android';}
