import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

export type VoiceState = 'idle' | 'ready' | 'speech_start' | 'speech_end';

interface VoiceInputNative {
  isAvailable(): Promise<boolean>;
  startListening(locale: string): Promise<boolean>;
  stopListening(): Promise<boolean>;
  cancelListening(): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const native = NativeModules.VoiceInput as VoiceInputNative | undefined;

export interface VoiceCallbacks {
  onPartial?: (text: string) => void;
  onResult?: (text: string) => void;
  onState?: (state: VoiceState) => void;
  onError?: (message: string) => void;
}

/** Merges a newly spoken phrase onto any text already typed before dictation began. */
export function mergeSpokenText(prefix: string, spoken: string): string {
  const cleanPrefix = prefix.trimEnd();
  const cleanSpoken = spoken.trim();
  if (!cleanSpoken) return prefix;
  if (!cleanPrefix) return cleanSpoken;
  return `${cleanPrefix} ${cleanSpoken}`;
}

export async function requestMicrophonePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if (already) {
    return true;
  }
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
    title: 'Quyền sử dụng Micro',
    message: 'Famora cần quyền Micro để bạn đọc câu hỏi cho Trợ lý bằng giọng nói.',
    buttonPositive: 'Cho phép',
    buttonNegative: 'Từ chối',
  });
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export async function isVoiceInputAvailable(): Promise<boolean> {
  if (Platform.OS !== 'android' || !native) {
    return false;
  }
  try {
    return await native.isAvailable();
  } catch {
    return false;
  }
}

export function subscribeVoiceEvents(callbacks: VoiceCallbacks): () => void {
  if (Platform.OS !== 'android' || !native) {
    return () => {};
  }
  const emitter = new NativeEventEmitter(native);
  const subs = [
    emitter.addListener('VoiceInput:partial', (e: { text?: string }) => {
      if (e?.text) callbacks.onPartial?.(e.text);
    }),
    emitter.addListener('VoiceInput:result', (e: { text?: string }) => {
      callbacks.onResult?.(e?.text ?? '');
    }),
    emitter.addListener('VoiceInput:state', (e: { state?: VoiceState }) => {
      if (e?.state) callbacks.onState?.(e.state);
    }),
    emitter.addListener('VoiceInput:error', (e: { message?: string }) => {
      callbacks.onError?.(e?.message || 'Chưa nhận diện được giọng nói');
    }),
  ];
  return () => {
    subs.forEach(s => s.remove());
  };
}

export async function startVoiceInput(locale = 'vi-VN'): Promise<void> {
  if (Platform.OS !== 'android' || !native) {
    throw new Error('Thiết bị chưa hỗ trợ nhập giọng nói');
  }
  const granted = await requestMicrophonePermission();
  if (!granted) {
    throw new Error('Bạn chưa cấp quyền Micro cho ứng dụng');
  }
  const available = await isVoiceInputAvailable();
  if (!available) {
    throw new Error('Thiết bị chưa bật dịch vụ nhận diện giọng nói (Google Speech)');
  }
  await native.startListening(locale);
}

export async function stopVoiceInput(): Promise<void> {
  if (Platform.OS !== 'android' || !native) return;
  await native.stopListening();
}

export async function cancelVoiceInput(): Promise<void> {
  if (Platform.OS !== 'android' || !native) return;
  await native.cancelListening();
}
