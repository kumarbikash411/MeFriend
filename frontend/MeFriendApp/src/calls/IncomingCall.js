import React, { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { requestMediaPermissions } from './permissions';

const POLL_MS = 3000;

/**
 * Asks the backend whether someone is calling while the app is open.
 * There is no push notification, so a closed app does not ring.
 */
export default function IncomingCall({ api, onAccept, onError }) {
  const [incoming, setIncoming] = useState(null);
  const [busy, setBusy] = useState(false);
  const apiRef = useRef(api);
  apiRef.current = api;

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      try {
        const call = await apiRef.current('/incoming');
        if (!stopped) setIncoming(call);
      } catch (error) {
        console.warn('Incoming call check failed:', error.message);
      }
    };
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!incoming) return undefined;
    Vibration.vibrate([0, 600, 1000], true);
    return () => Vibration.cancel();
  }, [incoming?.id]);

  const answer = async (accept) => {
    setBusy(true);
    try {
      // Before accepting: billing starts on accept, so a refused microphone must not get that far.
      if (accept) await requestMediaPermissions(incoming.callType === 'VIDEO');
      const call = await apiRef.current(`/${incoming.id}/${accept ? 'accept' : 'decline'}`, { method: 'POST' });
      setIncoming(null);
      if (accept) onAccept(call);
    } catch (error) {
      setIncoming(null);
      onError(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (!incoming) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => answer(false)}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>{incoming.callerName}</Text>
          <Text style={styles.subtitle}>Incoming {incoming.callType === 'VIDEO' ? 'video' : 'audio'} call</Text>
          <View style={styles.row}>
            <TouchableOpacity style={[styles.button, styles.decline]} onPress={() => answer(false)} disabled={busy}>
              <Text style={styles.buttonText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.accept]} onPress={() => answer(true)} disabled={busy}>
              <Text style={styles.buttonText}>Accept</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(11,13,35,0.5)' },
  card: { backgroundColor: '#ffffff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28 },
  title: { color: '#1a1a3e', fontSize: 28, fontWeight: '900' },
  subtitle: { color: '#5B6078', fontSize: 16, marginTop: 6, marginBottom: 24 },
  row: { flexDirection: 'row', gap: 12 },
  button: { flex: 1, paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  decline: { backgroundColor: '#ff5252' },
  accept: { backgroundColor: '#4caf50' },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});
