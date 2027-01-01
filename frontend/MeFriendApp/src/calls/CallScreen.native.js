import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ChannelProfileType,
  ClientRoleType,
  createAgoraRtcEngine,
  RtcSurfaceView,
} from 'react-native-agora';
import { requestMediaPermissions } from './permissions';

// Longer than the 45 seconds the server lets the other phone accept, to give it time to join.
const RING_TIMEOUT_MS = 55000;
const STATUS_POLL_MS = 2000;

/**
 * One live call. `api(path, options)` talks to the backend's call endpoints;
 * `onClose(errorMessage?)` runs once, after the backend has been told the call is over.
 */
export default function CallScreen({ call, peerName, api, onClose }) {
  const video = call.callType === 'VIDEO';
  const engineRef = useRef(null);
  const finishRef = useRef(() => {});
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const apiRef = useRef(api);
  apiRef.current = api;

  const [joined, setJoined] = useState(false);
  const [peerUid, setPeerUid] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let over = false;
    let peerJoined = false;

    const finish = async (errorMessage) => {
      if (over) return;
      over = true;
      engineRef.current?.leaveChannel();
      try {
        await apiRef.current(`/${call.id}/end`, { method: 'POST' });
      } catch (error) {
        console.warn('Could not end call:', error.message);
      }
      closeRef.current(errorMessage);
    };
    finishRef.current = finish;

    const start = async () => {
      await requestMediaPermissions(video);
      const media = await apiRef.current(`/${call.id}/token`);
      if (over) return;

      const engine = createAgoraRtcEngine();
      engineRef.current = engine;
      engine.initialize({ appId: media.appId, channelProfile: ChannelProfileType.ChannelProfileCommunication });
      engine.registerEventHandler({
        onJoinChannelSuccess: () => setJoined(true),
        onUserJoined: (_connection, uid) => {
          peerJoined = true;
          setPeerUid(uid);
        },
        onUserOffline: () => finish(),
        // The token runs out when the caller's coins do.
        onRequestToken: () => finish('The call ended because the caller is out of coins or time.'),
      });
      engine.enableAudio();
      if (video) {
        engine.enableVideo();
        engine.startPreview();
      }
      const code = engine.joinChannel(media.token, media.channel, media.uid, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: video,
        autoSubscribeAudio: true,
        autoSubscribeVideo: video,
      });
      if (code !== 0) throw new Error(`Could not join the call (Agora error ${code}).`);
    };

    start().catch((error) => finish(error.message));

    // Learns that the other phone declined or hung up.
    const poll = setInterval(async () => {
      try {
        const latest = await apiRef.current(`/${call.id}`);
        if (latest.status === 'DECLINED') finish(`${peerName} declined the call.`);
        else if (latest.status === 'ENDED' || latest.status === 'MISSED') finish();
      } catch (error) {
        console.warn('Call status check failed:', error.message);
      }
    }, STATUS_POLL_MS);

    const ringTimeout = setTimeout(() => {
      if (!peerJoined) finish(`${peerName} did not answer.`);
    }, RING_TIMEOUT_MS);

    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      finish();
      return true;
    });

    return () => {
      clearInterval(poll);
      clearTimeout(ringTimeout);
      back.remove();
      // Leaving the screen any other way still ends (and bills) the call.
      finish();
      engineRef.current?.release();
      engineRef.current = null;
    };
  }, [call.id, video, peerName]);

  useEffect(() => {
    if (peerUid === null) return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [peerUid]);

  const toggleMute = () => {
    engineRef.current?.muteLocalAudioStream(!muted);
    setMuted(!muted);
  };
  const toggleCamera = () => {
    engineRef.current?.muteLocalVideoStream(!cameraOff);
    setCameraOff(!cameraOff);
  };

  const status = peerUid === null
    ? (call.role === 'caller' ? 'Ringing…' : 'Connecting…')
    : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <View style={styles.screen}>
      {video && peerUid !== null && <RtcSurfaceView style={StyleSheet.absoluteFill} canvas={{ uid: peerUid }} />}
      {video && joined && !cameraOff && (
        <RtcSurfaceView style={styles.preview} canvas={{ uid: 0 }} zOrderMediaOverlay />
      )}
      <View style={styles.header}>
        <Text style={styles.name}>{peerName}</Text>
        <Text style={styles.status}>{status}</Text>
      </View>
      <View style={styles.controls}>
        <TouchableOpacity style={styles.button} onPress={toggleMute}>
          <Text style={styles.buttonText}>{muted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>
        {video && (
          <>
            <TouchableOpacity style={styles.button} onPress={toggleCamera}>
              <Text style={styles.buttonText}>{cameraOff ? 'Camera on' : 'Camera off'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => engineRef.current?.switchCamera()}>
              <Text style={styles.buttonText}>Flip</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity style={[styles.button, styles.hangUp]} onPress={() => finishRef.current()}>
          <Text style={styles.buttonText}>End</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1a1a3e', justifyContent: 'space-between' },
  preview: { position: 'absolute', top: 60, right: 16, width: 110, height: 160 },
  header: { paddingTop: 80, paddingHorizontal: 24 },
  name: { color: '#ffffff', fontSize: 28, fontWeight: '800' },
  status: { color: '#ffffff', fontSize: 16, marginTop: 6 },
  controls: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10, padding: 24, paddingBottom: 48 },
  button: { backgroundColor: 'rgba(255,255,255,0.22)', paddingVertical: 14, paddingHorizontal: 18, borderRadius: 28 },
  hangUp: { backgroundColor: '#ff5252' },
  buttonText: { color: '#ffffff', fontWeight: '700' },
});
