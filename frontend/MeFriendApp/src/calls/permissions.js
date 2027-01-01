import { PermissionsAndroid, Platform } from 'react-native';

export async function requestMediaPermissions(video) {
  // iOS asks by itself when Agora first opens the microphone and camera.
  if (Platform.OS !== 'android') return;
  const wanted = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
  if (video) wanted.push(PermissionsAndroid.PERMISSIONS.CAMERA);
  const results = await PermissionsAndroid.requestMultiple(wanted);
  if (wanted.some((permission) => results[permission] !== PermissionsAndroid.RESULTS.GRANTED)) {
    throw new Error(video ? 'Allow microphone and camera access to make video calls.' : 'Allow microphone access to make calls.');
  }
}
