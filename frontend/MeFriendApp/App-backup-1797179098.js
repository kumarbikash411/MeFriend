import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ScrollView, Alert, Image, FlatList, SafeAreaView } from 'react-native';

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
  softBg: '#f8f9fa',
};

export default function App() {
  const [screen, setScreen] = useState('splash');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('MALE');
  const [bio, setBio] = useState('');
  const [users, setUsers] = useState([]);

  useEffect(() => {
    checkHealth();
    setTimeout(() => {
      if (screen === 'splash') {
        setScreen('login');
      }
    }, 2000);
  }, []);

  const checkHealth = async () => {
    try {
      const response = await fetch(`${API_URL}/health`);
      await response.json();
    } catch (error) {
      Alert.alert('Error', 'Backend not running on port 8080');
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
        body: JSON.stringify({ name, phoneNumber: phone, dob, gender, language: 'English', interests: ['Music', 'Sports'], bio: bio || 'Hey! 👋' })
      });

      if (!response.ok) throw new Error('Registration failed');
      const newUser = await response.json();
      setUser(newUser);
      setName('');
      setPhone('');
      setDob('');
      setBio('');
      
      await fetchWallet(newUser.userId);
      await fetchUsers(newUser.userId);
      setScreen('dashboard');
      Alert.alert('Welcome!', `🎉 ${newUser.name}! You got 300 free coins!`);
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
      console.error('Wallet fetch failed:', error);
    }
  };

  const fetchUsers = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/users`);
      const data = await response.json();
      setUsers(data.filter(u => u.userId !== userId).slice(0, 10));
    } catch (error) {
      console.error('Users fetch failed:', error);
    }
  };

  const initiateCall = async (calleeId, callType = 'AUDIO') => {
    if (!wallet || wallet.coinBalance < 10) {
      Alert.alert('Low Coins', '💰 Need more coins to make a call!');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/calls/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callerId: user.userId, calleeId, callType, status: 'INITIATED' })
      });

      if (!response.ok) throw new Error('Call failed');
      const call = await response.json();

      Alert.alert('📞 Call Started', `${callType === 'AUDIO' ? '🎙️ Audio' : '📹 Video'} call started (30 sec)`);
      
      setTimeout(async () => {
        try {
          await fetch(`${API_URL}/calls/${call.callId}/end`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ durationSeconds: 30 })
          });
          await fetchWallet(user.userId);
          Alert.alert('✅ Call Ended', 'Coins deducted from your wallet');
        } catch (error) {
          Alert.alert('Error', 'Failed to end call');
        }
        setLoading(false);
      }, 30000);
    } catch (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
    }
  };

  const buyCoinPack = async (pack) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/wallet/buy-coins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.userId, packId: pack.id })
      });

      if (!response.ok) throw new Error('Purchase failed');
      await fetchWallet(user.userId);
      Alert.alert('✅ Success!', `You bought ${pack.coins} coins for ₹${pack.price}!`);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  // ==================== SPLASH SCREEN ====================
  if (screen === 'splash') {
    return (
      <SafeAreaView style={styles.splashContainer}>
        <View style={styles.splashContent}>
          {/* Logo Area */}
          <View style={styles.logoContainer}>
            <Text style={styles.logoEmoji}>💬</Text>
          </View>
          
          {/* Title */}
          <Text style={styles.splashTitle}>MeFriend</Text>
          <Text style={styles.splashSubtitle}>Talk to Friends</Text>
          
          {/* Icons */}
          <View style={styles.splashIcons}>
            <Text style={styles.splashIcon}>❤️</Text>
            <Text style={[styles.splashIcon, { marginHorizontal: 20 }]}>👆</Text>
            <Text style={styles.splashIcon}>💭</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ==================== LOGIN SCREEN ====================
  if (screen === 'login') {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView}>
          {/* Header */}
          <View style={styles.headerSection}>
            <Text style={styles.headerTitle}>Welcome to</Text>
            <Text style={styles.appName}>MeFriend</Text>
            <Text style={styles.headerSubtitle}>Connect with amazing people</Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Create Your Profile</Text>
            
            {/* Name Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>👤 Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                value={name}
                onChangeText={setName}
                placeholderTextColor={Colors.gray}
              />
            </View>

            {/* Phone Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>📱 Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter phone number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholderTextColor={Colors.gray}
              />
            </View>

            {/* DOB Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>📅 Date of Birth (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                placeholder="1998-05-15"
                value={dob}
                onChangeText={setDob}
                placeholderTextColor={Colors.gray}
              />
            </View>

            {/* Gender Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>⚡ Gender</Text>
              <View style={styles.genderRow}>
                {['MALE', 'FEMALE', 'OTHER'].map(g => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.genderBtn, gender === g && styles.genderBtnActive]}
                    onPress={() => setGender(g)}
                  >
                    <Text style={[styles.genderBtnText, gender === g && styles.genderBtnTextActive]}>
                      {g === 'MALE' ? '👨' : g === 'FEMALE' ? '👩' : '🤷'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Bio Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>✍️ Bio (Optional)</Text>
              <TextInput
                style={[styles.input, { height: 80 }]}
                placeholder="Tell us about yourself..."
                value={bio}
                onChangeText={setBio}
                multiline
                placeholderTextColor={Colors.gray}
              />
            </View>

            {/* Register Button */}
            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.buttonDisabled]}
              onPress={registerUser}
              disabled={loading}
            >
              <Text style={styles.primaryBtnText}>{loading ? '⏳ Creating...' : '✨ Create Account'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==================== DASHBOARD SCREEN ====================
  if (screen === 'dashboard' && user && wallet) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Top Header */}
          <View style={styles.dashHeader}>
            <View>
              <Text style={styles.greeting}>Hi, {user.name.split(' ')[0]} 👋</Text>
              <Text style={styles.coinsDisplay}>💰 {wallet.coinBalance} Coins</Text>
            </View>
            <TouchableOpacity onPress={() => setScreen('profile')} style={styles.profileAvatar}>
              <Text style={styles.avatarText}>👤</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Action Buttons */}
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.secondary }]}
              onPress={() => initiateCall(users[0]?.userId, 'AUDIO')}
              disabled={loading || !users[0]}
            >
              <Text style={styles.actionBtnText}>📞</Text>
              <Text style={styles.actionBtnLabel}>Audio Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.accent }]}
              onPress={() => initiateCall(users[0]?.userId, 'VIDEO')}
              disabled={loading || !users[0]}
            >
              <Text style={styles.actionBtnText}>📹</Text>
              <Text style={styles.actionBtnLabel}>Video Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
              onPress={() => setScreen('shop')}
            >
              <Text style={styles.actionBtnText}>🛍️</Text>
              <Text style={styles.actionBtnLabel}>Buy Coins</Text>
            </TouchableOpacity>
          </View>

          {/* Available Friends Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Available to talk</Text>
              <Text style={styles.sectionIcon}>🔍</Text>
            </View>

            {users.length > 0 ? (
              <FlatList
                data={users}
                horizontal
                showsHorizontalScrollIndicator={false}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <View style={styles.friendCard}>
                    {/* Friend Photo */}
                    <View style={styles.friendPhoto}>
                      <Text style={styles.friendPhotoEmoji}>👤</Text>
                    </View>

                    {/* Friend Info */}
                    <View style={styles.friendInfo}>
                      <View style={styles.friendNameRow}>
                        <Text style={styles.friendName}>{item.name}, 22</Text>
                        <Text style={styles.friendStatus}>●</Text>
                      </View>
                      <Text style={styles.friendLanguage}>🗣️ English</Text>
                      <Text style={styles.friendRating}>⭐ Top rated</Text>
                    </View>

                    {/* Join Button */}
                    <TouchableOpacity
                      style={styles.joinBtn}
                      onPress={() => initiateCall(item.userId, 'AUDIO')}
                      disabled={loading}
                    >
                      <Text style={styles.joinBtnText}>📞 Join</Text>
                    </TouchableOpacity>
                  </View>
                )}
                keyExtractor={item => item.userId}
              />
            ) : (
              <Text style={styles.noUsers}>No users available yet</Text>
            )}
          </View>

          {/* Random Match Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Talk to someone new</Text>
            <Text style={styles.sectionDesc}>One tap and we connect you.</Text>
            
            <TouchableOpacity
              style={styles.matchBtn}
              onPress={() => users[0] && initiateCall(users[0].userId, 'AUDIO')}
              disabled={loading || !users[0]}
            >
              <Text style={styles.matchBtnText}>📞 Match me</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.matchBtn, { backgroundColor: Colors.accent, marginTop: 10 }]}
              onPress={() => users[0] && initiateCall(users[0].userId, 'VIDEO')}
              disabled={loading || !users[0]}
            >
              <Text style={styles.matchBtnText}>📹 Video</Text>
            </TouchableOpacity>
          </View>

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => {
              setUser(null);
              setWallet(null);
              setUsers([]);
              setScreen('login');
            }}
          >
            <Text style={styles.logoutBtnText}>Logout</Text>
          </TouchableOpacity>

          <View style={{ height: 20 }} />
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>🎤</Text>
            <Text style={styles.navLabel}>Rooms</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>👥</Text>
            <Text style={styles.navLabel}>Friends</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>💬</Text>
            <Text style={styles.navLabel}>Chats</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>⏰</Text>
            <Text style={styles.navLabel}>Recent</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ==================== SHOP SCREEN ====================
  if (screen === 'shop' && user) {
    const coinPacks = [
      { id: 1, coins: 60, price: 10, label: 'Starter' },
      { id: 2, coins: 260, price: 40, label: 'Basic' },
      { id: 3, coins: 700, price: 99, label: 'Popular ⭐' },
      { id: 4, coins: 1500, price: 199, label: 'Value' },
      { id: 5, coins: 4000, price: 499, label: 'Super 🏆' },
    ];

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView style={styles.scrollView}>
          <View style={styles.shopHeader}>
            <TouchableOpacity onPress={() => setScreen('dashboard')}>
              <Text style={styles.backBtn}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.shopTitle}>Buy Coins</Text>
            <View style={{ width: 40 }} />
          </View>

          <View style={styles.walletDisplay}>
            <Text style={styles.walletLabel}>Current Balance</Text>
            <Text style={styles.walletAmount}>💰 {wallet.coinBalance}</Text>
          </View>

          {coinPacks.map(pack => (
            <TouchableOpacity
              key={pack.id}
              style={[styles.coinPack, pack.id === 3 && styles.coinPackHighlight]}
              onPress={() => buyCoinPack(pack)}
              disabled={loading}
            >
              <View>
                <Text style={styles.coinPackCoins}>{pack.coins} Coins</Text>
                <Text style={styles.coinPackLabel}>{pack.label}</Text>
              </View>
              <TouchableOpacity style={styles.buyBtn}>
                <Text style={styles.buyBtnText}>₹{pack.price}</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}

          <View style={{ height: 20 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return null;
}

// ==================== STYLES ====================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.softBg,
  },
  scrollView: {
    flex: 1,
  },

  // Splash Screen
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.softBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  logoEmoji: {
    fontSize: 60,
  },
  splashTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 10,
    textAlign: 'center',
  },
  splashSubtitle: {
    fontSize: 18,
    color: Colors.gray,
    marginBottom: 50,
    textAlign: 'center',
  },
  splashIcons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashIcon: {
    fontSize: 40,
  },

  // Login Screen
  headerSection: {
    paddingTop: 30,
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 16,
    color: Colors.gray,
    marginBottom: 5,
  },
  appName: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 10,
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.gray,
  },

  formCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 20,
  },

  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.darkGray,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Colors.darkGray,
    backgroundColor: Colors.softBg,
  },

  genderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: Colors.softBg,
  },
  genderBtnActive: {
    borderColor: Colors.secondary,
    backgroundColor: Colors.secondary + '20',
  },
  genderBtnText: {
    fontSize: 20,
  },
  genderBtnTextActive: {
    fontWeight: 'bold',
  },

  primaryBtn: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  primaryBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Dashboard
  dashHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  coinsDisplay: {
    fontSize: 16,
    color: Colors.secondary,
    fontWeight: '600',
    marginTop: 5,
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
  },

  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 30,
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  actionBtnText: {
    fontSize: 24,
    marginBottom: 5,
  },
  actionBtnLabel: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: '600',
  },

  sectionContainer: {
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  sectionIcon: {
    fontSize: 20,
  },
  sectionDesc: {
    fontSize: 14,
    color: Colors.gray,
    marginBottom: 10,
  },

  friendCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 15,
    marginRight: 15,
    width: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  friendPhoto: {
    width: '100%',
    height: 160,
    backgroundColor: '#e0e0e0',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  friendPhotoEmoji: {
    fontSize: 60,
  },
  friendInfo: {
    marginBottom: 12,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  friendName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginRight: 5,
  },
  friendStatus: {
    color: '#4caf50',
    fontSize: 12,
  },
  friendLanguage: {
    fontSize: 14,
    color: Colors.gray,
    marginBottom: 5,
  },
  friendRating: {
    fontSize: 14,
    color: Colors.secondary,
    fontWeight: '600',
  },
  joinBtn: {
    backgroundColor: Colors.secondary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  joinBtnText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },

  noUsers: {
    textAlign: 'center',
    color: Colors.gray,
    paddingVertical: 20,
  },

  matchBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  matchBtnText: {
    color: Colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },

  logoutBtn: {
    marginHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.danger,
    alignItems: 'center',
    marginBottom: 20,
  },
  logoutBtnText: {
    color: Colors.danger,
    fontWeight: 'bold',
  },

  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingBottom: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  navIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  navLabel: {
    fontSize: 11,
    color: Colors.gray,
  },

  // Shop Screen
  shopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backBtn: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '600',
  },
  shopTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
  },

  walletDisplay: {
    marginHorizontal: 20,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    alignItems: 'center',
  },
  walletLabel: {
    color: Colors.white,
    fontSize: 14,
    marginBottom: 10,
  },
  walletAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: Colors.secondary,
  },

  coinPack: {
    marginHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  coinPackHighlight: {
    borderColor: Colors.secondary,
    borderWidth: 2,
    backgroundColor: Colors.secondary + '10',
  },
  coinPackCoins: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 4,
  },
  coinPackLabel: {
    fontSize: 12,
    color: Colors.gray,
  },
  buyBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  buyBtnText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
