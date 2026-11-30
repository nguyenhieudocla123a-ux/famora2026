import { NativeModules, Share, TurboModuleRegistry } from 'react-native';

interface ClipboardNative {
  setString?: (content: string) => void;
}

/**
 * Copies text to the device clipboard using RN's built-in Clipboard native module
 * (works on both Fabric TurboModules and legacy bridge), falling back to Share.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  const mod =
    (TurboModuleRegistry.get('Clipboard') as ClipboardNative | null) ??
    (NativeModules.Clipboard as ClipboardNative | undefined);
  if (mod?.setString) {
    mod.setString(text);
    return true;
  }
  await Share.share({ message: text });
  return false;
}
