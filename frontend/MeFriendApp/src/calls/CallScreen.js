// Web fallback: react-native-agora is native only (see CallScreen.native.js).
import { useEffect } from 'react';

export default function CallScreen({ call, api, onClose }) {
  useEffect(() => {
    api(`/${call.id}/end`, { method: 'POST' })
      .catch(() => {})
      .finally(() => onClose('Calls work only in the Android and iOS app.'));
  }, []);
  return null;
}
