import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ScrollView, Alert, Image, FlatList } from 'react-native';

const API_URL = 'http://localhost:8080/api/v1';

// Color Scheme - Modern & Beautiful
const Colors = {
  primary: '#1a1a3e', // Navy blue
  secondary: '#ffc107', // Golden yellow
  accent: '#00d4ff', // Cyan
  success: '#4caf50',
  danger: '#ff5252',
  light: '#f5f5f5',
  white: '#ffffff',
  gray: '#9e9e9e',
  darkGray: '#424242',
};

export default function App() {
  const [screen, setScreen] = useState('splash'); // splash, login, dashboard, profile
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('MALE');
  const [bio, setBio] = useState('');
  const [users, setUsers] = useState([]);
  const [callInProgress, setCallInProgress] = useState(false);

  // Health check on start
  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    try {
      const response = await fetch(`${API_URL}/health`);
      const data = await response.json();
      console.log('Backend status:', data.status);
    } catch (error) {
      console.error('Backend not reachable:', error);
      Alert.alert('Error', 'Backend server not running. Make sure MockAPIServer.js is running on port 8080');
    }
  };

  const registerUser = async () => {
    if (!name || !phone || !dob) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phoneNumber: phone,
          dob,
          gender,
          language: 'English',
          interests: ['Music', 'Sports'],
          bio: bio || 'Hello!'
        })
      });

      if (!response.ok) throw new Error('Registration failed');
      const newUser = await response.json();
      
      setUser(newUser);
      setName('');
      setPhone('');
      setDob('');
      setBio('');
      
      // Auto fetch wallet and users
      await fetchWallet(newUser.userId);
      await fetchUsers();
      setScreen('dashboard');
      Alert.alert('Success', `Welcome ${newUser.name}! You have 300 free coins for your first call.`);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWallet = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/wallet/${userId}`);
      const data = await response.json();
      setWallet(data);
    } catch (error) {
      console.error('Failed to fetch wallet:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/users`);
      const data = await response.json();
      setUsers(data.filter(u => u.userId !== user?.userId).slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const initiateCall = async (calleeId, type = 'AUDIO') => {
    if (!wallet || wallet.coinBalance < 10) {
      Alert.alert('Error', 'Insufficient coins. Please buy coins first.');
      return;
    }

    setCallInProgress(true);
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/calls/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callerId: user.userId,
          calleeId,
          callType: type,
          status: 'INITIATED'
        })
      });

      if (!response.ok) throw new Error('Failed to initiate call');
      const call = await response.json();

      // Simulate 30 second call
      Alert.alert('Call Started', `${type} call with user. Call will end in 30 seconds.`);
      
      setTimeout(async () => {
        try {
          await fetch(`${API_URL}/calls/${call.callId}/end`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ durationSeconds: 30 })
          });
          
          await fetchWallet(user.userId);
          Alert.alert('Call Ended', 'Call completed. Coins deducted from your wallet.');
          setCallInProgress(false);
        } catch (error) {
          Alert.alert('Error', 'Failed to end call: ' + error.message);
        }
      }, 30000);
    } catch (error) {
      Alert.alert('Error', error.message);
      setCallInProgress(false);
    } finally {
      setLoading(false);
    }
  };

  const buyCoinPack = async (packId) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/wallet/${user.userId}/add-coins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coinPackId: packId })
      });

      if (!response.ok) throw new Error('Purchase failed');
      const updated = await response.json();
      setWallet(updated);
      Alert.alert('Success', `Coins added! New balance: ${updated.coinBalance}`);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  if (screen === 'home') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🎉 MeFriend</Text>
        <Text style={styles.subtitle}>Call & Chat with Friends</Text>
        
        <TouchableOpacity 
          style={styles.button}
          onPress={() => setScreen('login')}
        >
          <Text style={styles.buttonText}>Register & Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (screen === 'login') {
    return (
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Create Account</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
        />
        
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Date of Birth (YYYY-MM-DD)"
          value={dob}
          onChangeText={setDob}
        />
        
        <View style={styles.genderContainer}>
          <TouchableOpacity 
            style={[styles.genderBtn, gender === 'MALE' && styles.genderBtnActive]}
            onPress={() => setGender('MALE')}
          >
            <Text>Male</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.genderBtn, gender === 'FEMALE' && styles.genderBtnActive]}
            onPress={() => setGender('FEMALE')}
          >
            <Text>Female</Text>
          </TouchableOpacity>
        </View>
        
        <TextInput
          style={styles.input}
          placeholder="Bio (optional)"
          value={bio}
          onChangeText={setBio}
        />
        
        <TouchableOpacity 
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={registerUser}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Creating Account...' : 'Create Account'}</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  if (screen === 'dashboard' && user) {
    return (
      <ScrollView style={styles.container}>
        <Text style={styles.title}>Welcome, {user.name}!</Text>
        
        {/* Wallet Section */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💰 Your Wallet</Text>
          <Text style={styles.balanceText}>{wallet?.coinBalance || 0} Coins</Text>
          <Text style={styles.smallText}>≈ ₹{Math.floor((wallet?.coinBalance || 0) / 100)}</Text>
        </View>

        {/* Buy Coins */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Buy Coins</Text>
          <View style={styles.coinPacksContainer}>
            <TouchableOpacity style={styles.coinPack} onPress={() => buyCoinPack('starter')}>
              <Text style={styles.packTitle}>Starter</Text>
              <Text>60 coins</Text>
              <Text style={styles.packPrice}>₹10</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.coinPack} onPress={() => buyCoinPack('popular')}>
              <Text style={styles.packTitle}>Popular ⭐</Text>
              <Text>700 coins</Text>
              <Text style={styles.packPrice}>₹99</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Available Friends */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>👥 Available Friends</Text>
          {users.length === 0 ? (
            <Text style={styles.smallText}>No other users yet</Text>
          ) : (
            users.map((u) => (
              <View key={u.userId} style={styles.friendItem}>
                <View>
                  <Text style={styles.friendName}>{u.name}</Text>
                  <Text style={styles.smallText}>{u.gender} • {u.language}</Text>
                </View>
                <View style={styles.callButtons}>
                  <TouchableOpacity 
                    style={[styles.smallButton, styles.audioBtn]}
                    onPress={() => initiateCall(u.userId, 'AUDIO')}
                    disabled={callInProgress || loading}
                  >
                    <Text style={styles.smallButtonText}>📞</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.smallButton, styles.videoBtn]}
                    onPress={() => initiateCall(u.userId, 'VIDEO')}
                    disabled={callInProgress || loading}
                  >
                    <Text style={styles.smallButtonText}>📹</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Free Demo Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎁 Free Demo Call</Text>
          <Text style={styles.smallText}>You got 300 free coins for your first 5-minute call!</Text>
          <Text style={styles.smallText}>Audio: 10 coins/min • Video: 20 coins/min</Text>
        </View>

        <TouchableOpacity 
          style={[styles.button, { backgroundColor: '#dc2626' }]}
          onPress={() => { setUser(null); setScreen('home'); }}
        >
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Text>Loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 50,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#1f2937',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#6b7280',
  },
  button: {
    backgroundColor: '#3b82f6',
    padding: 15,
    borderRadius: 10,
    marginVertical: 10,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    padding: 12,
    marginVertical: 8,
    borderRadius: 8,
    fontSize: 14,
  },
  genderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 10,
  },
  genderBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: '#f3f4f6',
  },
  genderBtnActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  card: {
    backgroundColor: '#f9fafb',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1f2937',
  },
  balanceText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#059669',
  },
  smallText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  coinPacksContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  coinPack: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  packTitle: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  packPrice: {
    color: '#059669',
    fontWeight: 'bold',
    marginTop: 5,
  },
  friendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  friendName: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  callButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  smallButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  smallButtonText: {
    fontSize: 16,
  },
  audioBtn: {
    backgroundColor: '#dbeafe',
  },
  videoBtn: {
    backgroundColor: '#fecaca',
  },
});
