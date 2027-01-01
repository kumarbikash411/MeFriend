import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, TextInput, ScrollView, Alert, Image, FlatList, SafeAreaView, Dimensions, StatusBar, Platform, Modal } from 'react-native';
import * as Crypto from 'expo-crypto';
import { useIAP } from 'expo-iap';
import { callApi } from './src/calls/api';
import CallScreen from './src/calls/CallScreen';
import IncomingCall from './src/calls/IncomingCall';

// Localhost is useful for development, but on a release build it points to the
// user's phone. Keep a missing production URL empty so the release guard below
// can explain the configuration issue instead of attempting a local request.
const API_URL = process.env.EXPO_PUBLIC_API_URL
  || (__DEV__ ? 'http://localhost:8080/api/v1' : 'https://mefriend-production.up.railway.app/api/v1');
const IS_LOCAL_MOCK_API = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/v1\/?$/i.test(API_URL);
const API_URL_HOST = (() => {
  try {
    return new URL(API_URL).hostname.toLowerCase();
  } catch {
    return '';
  }
})();
const IS_RAILWAY_PRIVATE_HOST = API_URL_HOST.endsWith('.railway.internal');
const RELEASE_API_CONFIGURATION_ERROR = !__DEV__ && (
  !API_URL
    ? 'This build is missing EXPO_PUBLIC_API_URL. Set it to the backend service public HTTPS API address and rebuild.'
    : IS_LOCAL_MOCK_API
    ? 'This build points to localhost, which is only inside this phone. Set EXPO_PUBLIC_API_URL to the backend service public HTTPS address and rebuild.'
    : IS_RAILWAY_PRIVATE_HOST
      ? 'This build points to a private Railway address. Set EXPO_PUBLIC_API_URL to the backend service public HTTPS domain, not the database address, and rebuild.'
      : !API_URL.startsWith('https://') || !API_URL_HOST
        ? 'This build needs the backend service public HTTPS API address in EXPO_PUBLIC_API_URL. A PostgreSQL connection string is not an app API address.'
        : null
);
const COIN_PRODUCT_IDS = [
  'com.mefriend.coins.49',
  'com.mefriend.coins.99',
  'com.mefriend.coins.199',
  'com.mefriend.coins.499',
];
const { width } = Dimensions.get('window');

const readApiResponse = async (response, fallbackMessage) => {
  const body = await response.text();
  let data = null;

  if (body.trim()) {
    try {
      data = JSON.parse(body);
    } catch {
      throw new Error(`The server returned an invalid response (HTTP ${response.status}). Please try again later.`);
    }
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.error || `${fallbackMessage} (HTTP ${response.status})`);
  }

  if (data === null) {
    throw new Error(
      `The server returned an empty response (HTTP ${response.status}). Your account may have been created; try signing in before submitting registration again.`
    );
  }

  return data;
};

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
  purple: '#6a5acd',
  pink: '#ff69b4',
};

export default function App() {
  const [screen, setScreen] = useState('splash');
  const [authMode, setAuthMode] = useState('register');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('MALE');
  const [bio, setBio] = useState('');
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [coins, setCoins] = useState(0);
  const [storeProductsError, setStoreProductsError] = useState(null);
  const [lowCoinSheet, setLowCoinSheet] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatDraft, setChatDraft] = useState('');
  const [chatMessages, setChatMessages] = useState({});
  const handleStorePurchase = async (purchase) => {
    if (!user?.userId || !purchase.purchaseToken) {
      Alert.alert('Purchase verification failed', 'The store did not return a verifiable purchase. No coins were added.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/purchases/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.userId,
          platform: Platform.OS === 'ios' ? 'APPLE' : 'GOOGLE',
          productId: purchase.productId,
          purchaseToken: purchase.purchaseToken,
          transactionId: purchase.id,
          obfuscatedAccountId: Platform.OS === 'android'
            ? await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, String(user.userId))
            : null,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || result.error || 'The store could not verify this purchase.');

      await fetchWallet(user.userId);
      await finishTransaction({ purchase, isConsumable: true });
      setLowCoinSheet(null);
      Alert.alert('Purchase complete', `${result.coinsAdded || 'Your'} coins were added to your wallet.`);
    } catch (error) {
      Alert.alert('Purchase pending', `${error.message} Your purchase was not marked complete. Contact support if you were charged.`);
    } finally {
      setLoading(false);
    }
  };

  const { connected: storeConnected, products: storeProducts, fetchProducts, requestPurchase, finishTransaction } = useIAP({
    onPurchaseSuccess: handleStorePurchase,
    onPurchaseError: (error) => {
      setLoading(false);
      if (error.code !== 'user-cancelled') Alert.alert('Purchase failed', error.message || 'The store could not complete this purchase.');
    },
    onError: (error) => {
      console.warn('Store billing error:', error.message);
      setStoreProductsError(error.message || `${Platform.OS === 'ios' ? 'App Store' : 'Google Play'} could not load coin packs.`);
    },
  });

  const coinPacks = [
    { id: 1, productId: 'com.mefriend.coins.49', coins: 49, referencePrice: '₹49', label: 'Starter', emoji: '🌟' },
    { id: 2, productId: 'com.mefriend.coins.99', coins: 99, referencePrice: '₹99', label: 'Basic', emoji: '⭐' },
    { id: 3, productId: 'com.mefriend.coins.199', coins: 199, referencePrice: '₹199', label: 'Popular', emoji: '🔥', popular: true },
    { id: 4, productId: 'com.mefriend.coins.499', coins: 499, referencePrice: '₹499', label: 'Value', emoji: '💎', popular: true },
  ];

  useEffect(() => {
    if (!storeConnected) return;
    setStoreProductsError(null);
    fetchProducts({ skus: COIN_PRODUCT_IDS, type: 'in-app' }).catch((error) => {
      console.error('Could not load store coin products:', error);
      setStoreProductsError(error.message || `${Platform.OS === 'ios' ? 'App Store' : 'Google Play'} could not load coin packs.`);
    });
  }, [storeConnected, fetchProducts]);

  const rooms = [
    { id: 1, name: 'Music Lovers', category: 'Music', members: 12, online: true, emoji: '🎵' },
    { id: 2, name: 'Cricket Fans', category: 'Sports', members: 25, online: true, emoji: '🏏' },
    { id: 3, name: 'Tech Talk', category: 'Tech', members: 18, online: true, emoji: '💻' },
    { id: 4, name: 'Travel Stories', category: 'Travel', members: 15, online: true, emoji: '✈️' },
    { id: 5, name: 'Movie Marathon', category: 'Movies', members: 30, online: true, emoji: '🎬' },
    { id: 6, name: 'Gaming Zone', category: 'Gaming', members: 22, online: true, emoji: '🎮' },
  ];

  useEffect(() => {
    checkHealth();
    setTimeout(() => {
      if (screen === 'splash') {
        setScreen('login');
      }
    }, 2000);
  }, []);

  const checkHealth = async () => {
    if (!API_URL) return;
    try {
      const response = await fetch(`${API_URL}/health`);
      await response.json();
    } catch (error) {
      console.log('Backend health check', error);
    }
  };

  const registerUser = async () => {
    if (!name || !phone || !dob) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    if (RELEASE_API_CONFIGURATION_ERROR) {
      Alert.alert('Server not configured', RELEASE_API_CONFIGURATION_ERROR);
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
          bio: bio || 'Hey! 👋'
        })
      });

      const data = await readApiResponse(response, 'Registration failed');
      const registeredUser = data.user || data;
      const registeredUserId = registeredUser.id || registeredUser.userId;
      if (!registeredUserId || typeof registeredUser.name !== 'string') {
        throw new Error('Registration returned an invalid user.');
      }
      const newUser = { ...registeredUser, id: registeredUserId, userId: registeredUserId };
      setUser(newUser);
      const initialWallet = data.wallet
        ? { ...data.wallet, coinBalance: data.wallet.balance ?? data.wallet.coinBalance }
        : await fetchWallet(newUser.userId);
      setWallet(initialWallet);
      setCoins(initialWallet.coinBalance);
      setName('');
      setPhone('');
      setDob('');
      setBio('');
      
      await fetchUsers(newUser.userId);
      setScreen('dashboard');
      Alert.alert('Welcome!', `🎉 ${newUser.name}! Your wallet has ${initialWallet.coinBalance} coins.`);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const signInUser = async () => {
    const phoneNumber = phone.trim();
    if (!phoneNumber) {
      Alert.alert('Phone number required', 'Enter the phone number you used to register.');
      return;
    }
    if (RELEASE_API_CONFIGURATION_ERROR) {
      Alert.alert('Server not configured', RELEASE_API_CONFIGURATION_ERROR);
      return;
    }

    setLoading(true);
    try {
      const response = IS_LOCAL_MOCK_API
        ? await fetch(`${API_URL}/users/phone/${encodeURIComponent(phoneNumber)}`)
        : await fetch(`${API_URL}/users/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber }),
        });
      const data = await readApiResponse(response, 'No account found for that phone number.');
      const signedInUser = data.user || data;
      const userId = signedInUser.id || signedInUser.userId;
      if (!userId || !signedInUser.name) throw new Error('Sign in returned an invalid account.');

      const activeUser = { ...signedInUser, id: userId, userId };
      setUser(activeUser);
      await fetchWallet(userId);
      await fetchUsers(userId);
      setScreen('dashboard');
      Alert.alert('Welcome back!', `Good to see you, ${activeUser.name}.`);
    } catch (error) {
      Alert.alert('Sign in failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWallet = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/wallet/${userId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Wallet fetch failed');
      const balance = typeof data.balance === 'number' ? data.balance : data.coinBalance;
      if (typeof balance !== 'number') throw new Error('Wallet returned an invalid balance');
      const normalizedWallet = { ...data, coinBalance: balance };
      setWallet(normalizedWallet);
      setCoins(balance);
      return normalizedWallet;
    } catch (error) {
      console.error('Wallet fetch failed:', error);
      throw error;
    }
  };

  const fetchUsers = async (userId) => {
    try {
      const response = await fetch(`${API_URL}/users`);
      if (!response.ok) throw new Error(`Users fetch failed (${response.status})`);
      const data = await response.json();
      const availableUsers = (Array.isArray(data) ? data : []).map(u => ({ ...u, userId: u.userId || u.id }));
      const filtered = availableUsers.filter(u => u.userId !== userId).slice(0, 15);
      setUsers(filtered);
      setOnlineUsers(filtered.slice(0, 8));
    } catch (error) {
      console.error('Users fetch failed:', error);
    }
  };

  const initiateCall = async (calleeId, callType = 'AUDIO') => {
    const callCost = callType === 'VIDEO' ? 20 : 10;
    if (!wallet || wallet.coinBalance < callCost) {
      setLowCoinSheet({
        neededCoins: Math.max(callCost - (wallet?.coinBalance || 0), 1),
        callCost,
        callType,
      });
      return;
    }

    setLoading(true);
    try {
      const call = await api('/initiate', { method: 'POST', body: { calleeId, callType } });
      const peerName = users.find(u => u.userId === calleeId)?.name || 'Your friend';
      setActiveCall({ ...call, role: 'caller', peerName });
    } catch (error) {
      Alert.alert('Call failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const api = (path, options) => callApi(API_URL, user?.token, path, options);

  const closeCall = (errorMessage) => {
    setActiveCall(null);
    fetchWallet(user.userId).catch(() => {});
    if (errorMessage) Alert.alert('Call ended', errorMessage);
  };

  const sendChatMessage = () => {
    const text = chatDraft.trim();
    if (!text || !selectedChat) return;
    const chatId = selectedChat.userId;
    setChatMessages((current) => ({
      ...current,
      [chatId]: [
        ...(current[chatId] || []),
        { id: `${Date.now()}-user`, sender: 'user', text },
      ],
    }));
    setChatDraft('');
    setTimeout(() => {
      const name = selectedChat.name?.split(' ')[0] || 'friend';
      setChatMessages((current) => ({
        ...current,
        [chatId]: [
          ...(current[chatId] || []),
          {
            id: `${Date.now()}-agent`,
            sender: 'agent',
            text: `Hi, I'm ${name}! ${text.length > 45 ? 'That sounds interesting.' : 'I am happy you messaged me.'}`,
          },
        ],
      }));
    }, 700);
  };

  const incomingCallPrompt = user?.token ? (
    <IncomingCall
      api={api}
      onAccept={(call) => setActiveCall({ ...call, role: 'callee', peerName: call.callerName })}
      onError={(message) => Alert.alert('Call', message)}
    />
  ) : null;

  const buyCoinPack = async (pack) => {
    setLoading(true);
    try {
      if (!storeConnected) {
        throw new Error(`${Platform.OS === 'ios' ? 'App Store' : 'Google Play'} billing is not connected. Use the MeFriend development build with store services enabled.`);
      }
      const product = storeProducts.find((item) => item.id === pack.productId);
      if (!product) {
        const productConsole = Platform.OS === 'ios' ? 'App Store Connect' : 'Google Play Console';
        throw new Error(`Coin pack ${pack.productId} is missing from ${productConsole}. Add and enable it there, then reload the app.`);
      }
      if (IS_LOCAL_MOCK_API) {
        throw new Error('The demo server cannot verify real purchases. Configure the live purchase-verification backend first.');
      }

      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      const purchaseRequest = {
        apple: {
          sku: pack.productId,
          ...(uuid.test(String(user.userId)) ? { appAccountToken: user.userId } : {}),
        },
        google: {
          skus: [pack.productId],
          obfuscatedAccountId: await Crypto.digestStringAsync(
            Crypto.CryptoDigestAlgorithm.SHA256,
            String(user.userId),
          ),
        },
      };
      await requestPurchase({ request: purchaseRequest, type: 'in-app' });
    } catch (error) {
      setLoading(false);
      Alert.alert('Checkout unavailable', error.message);
    }
  };

  const renderLowCoinSheet = () => (
    <Modal
      visible={Boolean(lowCoinSheet)}
      transparent
      animationType="slide"
      onRequestClose={() => setLowCoinSheet(null)}
    >
      <View style={styles.lowCoinOverlay}>
        <View style={styles.lowCoinSheet}>
          <View style={styles.lowCoinHandle} />
          <Text style={styles.lowCoinTitle}>You need{'\n'}more coins</Text>
          <Text style={styles.lowCoinSubtitle}>
            Add {lowCoinSheet?.neededCoins || 1} more coins to keep talking.
          </Text>
          <View style={styles.lowCoinGrid}>
            {coinPacks.map((pack) => {
              const storeProduct = storeProducts.find((item) => item.id === pack.productId);
              return (
                <TouchableOpacity
                  key={pack.id}
                  style={[
                    styles.lowCoinPack,
                    pack.popular && styles.lowCoinPackPopular,
                  ]}
                  onPress={() => buyCoinPack(pack)}
                  disabled={loading}
                >
                  {pack.popular && (
                    <View style={styles.lowCoinPopularBadge}>
                      <Text style={styles.lowCoinPopularText}>POPULAR</Text>
                    </View>
                  )}
                  <Text style={styles.lowCoinEmoji}>{pack.emoji}</Text>
                  <Text style={styles.lowCoinAmount}>{pack.coins}</Text>
                  <Text style={styles.lowCoinLabel}>coins</Text>
                  <View style={styles.lowCoinPriceButton}>
                    <Text style={styles.lowCoinPrice}>
                      {storeProduct?.displayPrice || pack.referencePrice}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            style={styles.lowCoinShopLink}
            onPress={() => {
              setLowCoinSheet(null);
              setScreen('shop');
            }}
          >
            <Text style={styles.lowCoinShopLinkText}>See all packs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.lowCoinClose}
            onPress={() => setLowCoinSheet(null)}
          >
            <Text style={styles.lowCoinCloseText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // ==================== RENDER SCREENS ====================

  if (activeCall && user) {
    return <CallScreen call={activeCall} peerName={activeCall.peerName} api={api} onClose={closeCall} />;
  }

  // SPLASH SCREEN - BEAUTIFUL LOGO
  if (screen === 'splash') {
    return (
      <SafeAreaView style={styles.splashContainer}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <View style={styles.splashContent}>
          <View style={styles.splashLogoWrapper}>
            <Image
              source={require('./assets/mefriend-logo.png')}
              style={styles.splashLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.splashLoadingText}>Loading your friends...</Text>
          <View style={styles.splashLoadingBar}>
            <View style={[styles.splashLoadingProgress, { animation: 'pulse' }]} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // LOGIN SCREEN
  if (screen === 'login') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.headerSection}>
            <Image
              source={require('./assets/mefriend-logo.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />
            <Text style={styles.headerSubtitle}>Connect with amazing people</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>{authMode === 'register' ? 'Create Your Profile' : 'Welcome Back'}</Text>
            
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

            {authMode === 'register' && <>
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
            </>}

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.buttonDisabled]}
              onPress={authMode === 'register' ? registerUser : signInUser}
              disabled={loading}
            >
              <Text style={styles.primaryBtnText}>
                {loading ? '⏳ Please wait...' : authMode === 'register' ? '✨ Create Account' : '🔑 Sign In'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.authSwitchBtn}
              onPress={() => setAuthMode(authMode === 'register' ? 'signin' : 'register')}
            >
              <Text style={styles.authSwitchText}>
                {authMode === 'register' ? 'Already registered? Sign in' : 'New to MeFriend? Create an account'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // DASHBOARD SCREEN
  if (screen === 'dashboard' && user && wallet) {
    return (
      <>
        {incomingCallPrompt}
        {renderLowCoinSheet()}
        <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.dashHeader}>
            <View>
              <Text style={styles.greeting}>Hi, {user.name.split(' ')[0]} 👋</Text>
              <Text style={styles.coinsDisplay}>💰 {wallet.coinBalance} Coins</Text>
            </View>
            <TouchableOpacity onPress={() => setScreen('profile')} style={styles.profileAvatar}>
              <Text style={styles.avatarText}>👤</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setScreen('messages')}>
              <Text style={styles.actionEmoji}>💬</Text>
              <Text style={styles.actionLabel}>Messages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setScreen('rooms')}>
              <Text style={styles.actionEmoji}>🎤</Text>
              <Text style={styles.actionLabel}>Rooms</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setScreen('shop')}>
              <Text style={styles.actionEmoji}>💳</Text>
              <Text style={styles.actionLabel}>Buy Coins</Text>
            </TouchableOpacity>
          </View>

          {/* Online Friends Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🟢 Online Now</Text>
              <TouchableOpacity onPress={() => setScreen('friends')}>
                <Text style={styles.seeAllBtn}>See All →</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={onlineUsers}
              horizontal
              scrollEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.userId?.toString()}
              ListEmptyComponent={<Text style={styles.emptyOnlineText}>No one is online right now. Check back soon!</Text>}
              renderItem={({ item }) => (
                <View style={styles.friendCard}>
                  {item.profilePhotoUrl ? (
                    <Image source={{ uri: item.profilePhotoUrl }} style={styles.friendAvatar} />
                  ) : (
                    <Text style={styles.friendAvatar}>{item.gender === 'FEMALE' ? '👩' : '👨'}</Text>
                  )}
                  <Text style={styles.friendName} numberOfLines={1}>{item.name?.split(' ')[0]}</Text>
                  <Text style={styles.friendAge}>{item.age}y</Text>
                  <View style={styles.friendActions}>
                    <TouchableOpacity
                      style={styles.callIconSmall}
                      onPress={() => initiateCall(item.userId, 'AUDIO')}
                      disabled={loading}
                    >
                      <Text style={styles.callIconText}>📞</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.callIconSmall}
                      onPress={() => initiateCall(item.userId, 'VIDEO')}
                      disabled={loading}
                    >
                      <Text style={styles.callIconText}>📹</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          </View>

          {/* Suggested Friends */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>✨ Suggested for You</Text>
            {users.slice(0, 3).map((friend) => (
              <View key={friend.userId} style={styles.suggestedCard}>
                {friend.profilePhotoUrl ? (
                  <Image source={{ uri: friend.profilePhotoUrl }} style={styles.suggestedAvatar} />
                ) : (
                  <Text style={styles.suggestedAvatar}>{friend.gender === 'FEMALE' ? '👩' : '👨'}</Text>
                )}
                <View style={styles.suggestedInfo}>
                  <Text style={styles.suggestedName}>{friend.name}</Text>
                  <Text style={styles.suggestedMeta}>{friend.interests?.join(', ')}</Text>
                </View>
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => initiateCall(friend.userId, 'AUDIO')}
                  disabled={loading}
                >
                  <Text style={styles.addBtnText}>Call</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('dashboard')}>
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('friends')}>
            <Text style={styles.navIcon}>👥</Text>
            <Text style={styles.navLabel}>Friends</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('rooms')}>
            <Text style={styles.navIcon}>🎤</Text>
            <Text style={styles.navLabel}>Rooms</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('messages')}>
            <Text style={styles.navIcon}>💬</Text>
            <Text style={styles.navLabel}>Messages</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('shop')}>
            <Text style={styles.navIcon}>🏪</Text>
            <Text style={styles.navLabel}>Shop</Text>
          </TouchableOpacity>
        </View>
        </SafeAreaView>
      </>
    );
  }


  // FRIENDS SCREEN
  if (screen === 'friends' && user) {
    return (
      <>
        {incomingCallPrompt}
        {renderLowCoinSheet()}
        <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setScreen('dashboard')}>
            <Text style={styles.backArrow}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Find Friends</Text>
          <View style={{ width: 30 }} />
        </View>

        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search friends..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.gray}
          />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.tabContainer}>
            <TouchableOpacity style={styles.activeTab}>
              <Text style={styles.activeTabText}>Discover</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.inactiveTab}>
              <Text style={styles.inactiveTabText}>Following</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.inactiveTab}>
              <Text style={styles.inactiveTabText}>Requests</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Available to Talk</Text>
            {users.map((friend) => (
              <View key={friend.userId} style={styles.friendRow}>
                <View style={styles.friendRowLeft}>
                  {friend.profilePhotoUrl ? (
                    <Image source={{ uri: friend.profilePhotoUrl }} style={styles.friendRowAvatar} />
                  ) : (
                    <Text style={styles.friendRowAvatar}>{friend.gender === 'FEMALE' ? '👩' : '👨'}</Text>
                  )}
                  <View style={styles.friendRowInfo}>
                    <Text style={styles.friendRowName}>{friend.name}</Text>
                    <Text style={styles.friendRowMeta}>
                      {friend.interests?.slice(0, 2).join(', ')} • Online
                    </Text>
                  </View>
                </View>
                <View style={styles.friendRowActions}>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => initiateCall(friend.userId, 'AUDIO')}
                    disabled={loading}
                  >
                    <Text style={styles.callBtnIcon}>📞</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => initiateCall(friend.userId, 'VIDEO')}
                    disabled={loading}
                  >
                    <Text style={styles.callBtnIcon}>📹</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Nav */}
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('dashboard')}>
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.navItem, styles.navItemActive]} onPress={() => setScreen('friends')}>
            <Text style={styles.navIcon}>👥</Text>
            <Text style={[styles.navLabel, styles.navLabelActive]}>Friends</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('rooms')}>
            <Text style={styles.navIcon}>🎤</Text>
            <Text style={styles.navLabel}>Rooms</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('messages')}>
            <Text style={styles.navIcon}>💬</Text>
            <Text style={styles.navLabel}>Messages</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem} onPress={() => setScreen('shop')}>
            <Text style={styles.navIcon}>🏪</Text>
            <Text style={styles.navLabel}>Shop</Text>
          </TouchableOpacity>
        </View>
        </SafeAreaView>
      </>
    );
  }

  // ROOMS SCREEN
  if (screen === 'rooms' && user) {
    return (
      <>
        {incomingCallPrompt}
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setScreen('dashboard')}>
              <Text style={styles.backArrow}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>Room Friend</Text>
            <TouchableOpacity style={styles.startRoomBtn}>
              <Text style={styles.startRoomBtnText}>+ Start</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.categoryContainer}>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>🎯 For You</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>🏏 Sports</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>🏏 Cricket</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>💻 Tech</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>🎵 Music</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.categoryBadge}>
                <Text>✈️ Travel</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Live Rooms</Text>
              {rooms.map((room) => (
                <View key={room.id} style={styles.roomCard}>
                  <View style={styles.roomHeader}>
                    <Text style={styles.roomEmoji}>{room.emoji}</Text>
                    <View style={styles.roomInfo}>
                      <Text style={styles.roomName}>{room.name}</Text>
                      <Text style={styles.roomMembers}>👥 {room.members} members</Text>
                    </View>
                    <TouchableOpacity style={styles.joinBtn}>
                      <Text style={styles.joinBtnText}>Join</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Bottom Nav */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('dashboard')}>
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navLabel}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('friends')}>
              <Text style={styles.navIcon}>👥</Text>
              <Text style={styles.navLabel}>Friends</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, styles.navItemActive]} onPress={() => setScreen('rooms')}>
              <Text style={styles.navIcon}>🎤</Text>
              <Text style={[styles.navLabel, styles.navLabelActive]}>Rooms</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('messages')}>
              <Text style={styles.navIcon}>💬</Text>
              <Text style={styles.navLabel}>Messages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('shop')}>
              <Text style={styles.navIcon}>🏪</Text>
              <Text style={styles.navLabel}>Shop</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  // MESSAGES SCREEN
  if (screen === 'messages' && user) {
    return (
      <>
        {incomingCallPrompt}
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setScreen('dashboard')}>
              <Text style={styles.backArrow}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>Messages</Text>
            <View style={{ width: 30 }} />
          </View>

          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search chats..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={Colors.gray}
            />
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.sectionContainer}>
              {users
                .filter((friend) => String(friend.phoneNumber || '').startsWith('910'))
                .map((friend) => (
                <TouchableOpacity
                  key={friend.userId}
                  style={styles.chatCard}
                  onPress={() => {
                    setSelectedChat(friend);
                    setScreen('chat');
                  }}
                >
                  <View style={styles.chatCardLeft}>
                    {friend.profilePhotoUrl ? (
                      <Image source={{ uri: friend.profilePhotoUrl }} style={styles.chatAvatar} />
                    ) : (
                      <Text style={styles.chatAvatar}>👩</Text>
                    )}
                    <View style={styles.chatInfo}>
                      <Text style={styles.chatName}>{friend.name}</Text>
                      <Text style={styles.chatPreview} numberOfLines={1}>
                        {friend.bio || 'Hey! 👋'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.chatCardRight}>
                    <Text style={styles.chatTime}>2:30 PM</Text>
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>1</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Bottom Nav */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('dashboard')}>
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navLabel}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('friends')}>
              <Text style={styles.navIcon}>👥</Text>
              <Text style={styles.navLabel}>Friends</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('rooms')}>
              <Text style={styles.navIcon}>🎤</Text>
              <Text style={styles.navLabel}>Rooms</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, styles.navItemActive]} onPress={() => setScreen('messages')}>
              <Text style={styles.navIcon}>💬</Text>
              <Text style={[styles.navLabel, styles.navLabelActive]}>Messages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('shop')}>
              <Text style={styles.navIcon}>🏪</Text>
              <Text style={styles.navLabel}>Shop</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  // COMPANION CHAT SCREEN
  if (screen === 'chat' && user && selectedChat) {
    const messages = chatMessages[selectedChat.userId] || [
      { id: 'welcome', sender: 'agent', text: `Hi, I'm ${selectedChat.name}. I'm a fictional 21+ AI companion. What would you like to talk about?` },
    ];
    return (
      <>
        {incomingCallPrompt}
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setScreen('messages')}>
              <Text style={styles.backArrow}>← Back</Text>
            </TouchableOpacity>
            <View style={styles.chatHeaderPerson}>
              {selectedChat.profilePhotoUrl ? (
                <Image source={{ uri: selectedChat.profilePhotoUrl }} style={styles.chatHeaderAvatar} />
              ) : (
                <Text style={styles.chatHeaderAvatarText}>👩</Text>
              )}
              <View>
                <Text style={styles.screenTitle}>{selectedChat.name}</Text>
                <Text style={styles.chatHeaderStatus}>AI Companion • 21+</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.chatCallButton}
              onPress={() => initiateCall(selectedChat.userId, 'AUDIO')}
              disabled={loading}
            >
              <Text style={styles.chatCallIcon}>📞</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.chatCallButton}
              onPress={() => initiateCall(selectedChat.userId, 'VIDEO')}
              disabled={loading}
            >
              <Text style={styles.chatCallIcon}>📹</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            style={styles.chatMessageList}
            contentContainerStyle={styles.chatMessageContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((message) => (
              <View
                key={message.id}
                style={[
                  styles.chatBubble,
                  message.sender === 'user' ? styles.chatBubbleUser : styles.chatBubbleAgent,
                ]}
              >
                <Text
                  style={[
                    styles.chatBubbleText,
                    message.sender === 'user' && styles.chatBubbleTextUser,
                  ]}
                >
                  {message.text}
                </Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.chatComposer}>
            <TextInput
              style={styles.chatInput}
              value={chatDraft}
              onChangeText={setChatDraft}
              placeholder="Message..."
              placeholderTextColor={Colors.gray}
              onSubmitEditing={sendChatMessage}
            />
            <TouchableOpacity style={styles.chatSendButton} onPress={sendChatMessage}>
              <Text style={styles.chatSendText}>Send</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  // PROFILE SCREEN
  if (screen === 'profile' && user && wallet) {
    return (
      <>
        {incomingCallPrompt}
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setScreen('dashboard')}>
              <Text style={styles.backArrow}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>My Profile</Text>
            <TouchableOpacity style={styles.editBtn}>
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Profile Header */}
            <View style={styles.profileContainer}>
              <View style={styles.profilePhotoContainer}>
                <View style={styles.profilePhoto}>
                  <Text style={styles.profilePhotoText}>{gender === 'FEMALE' ? '👩' : '👨'}</Text>
                </View>
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedBadgeText}>✓</Text>
                </View>
              </View>
              <Text style={styles.profileName}>{user.name}</Text>
              <Text style={styles.profileAge}>{user.age} years • {gender.charAt(0) + gender.slice(1).toLowerCase()}</Text>
              <Text style={styles.profileBio}>{user.bio || 'Hey! 👋'}</Text>
            </View>

            {/* Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>₹{wallet.coinBalance}</Text>
                <Text style={styles.statLabel}>Coins</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>1.2K</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>312</Text>
                <Text style={styles.statLabel}>Following</Text>
              </View>
            </View>

            {/* Interests */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Interests</Text>
              <View style={styles.tagsContainer}>
                {['Music', 'Sports', 'Travel', 'Movies', 'Gaming', 'Reading'].map((interest, idx) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>{interest}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Languages */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Languages</Text>
              <View style={styles.tagsContainer}>
                {['English', 'Hindi', 'Spanish'].map((lang, idx) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>{lang}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity style={styles.actionButtonSecondary}>
                <Text style={styles.actionButtonSecondaryText}>📸 Change Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButtonSecondary}>
                <Text style={styles.actionButtonSecondaryText}>🔐 Privacy Settings</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionButtonDanger}
                onPress={() => {
                  setPhone(user.phoneNumber || '');
                  setUser(null);
                  setWallet(null);
                  setAuthMode('signin');
                  setScreen('login');
                }}
              >
                <Text style={styles.actionButtonDangerText}>🚪 Logout</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </>
    );
  }

  // SHOP SCREEN
  if (screen === 'shop' && user && wallet) {
    const hasMissingStoreProducts = coinPacks.some(
      (pack) => !storeProducts.some((product) => product.id === pack.productId),
    );
    return (
      <>
        {incomingCallPrompt}
        <SafeAreaView style={styles.container}>
          <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
          <View style={styles.screenHeader}>
            <TouchableOpacity onPress={() => setScreen('dashboard')}>
              <Text style={styles.backArrow}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>Shop</Text>
            <View style={{ width: 30 }} />
          </View>

          {/* Wallet Display */}
          <View style={styles.walletDisplay}>
            <Text style={styles.walletLabel}>💰 Your Balance</Text>
            <Text style={styles.walletAmount}>{wallet.coinBalance}</Text>
            <Text style={styles.walletSubtext}>coins available</Text>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Coin Packs Grid */}
            <View style={styles.coinsGrid}>
              {coinPacks.map((pack) => {
                const storeProduct = storeProducts.find((item) => item.id === pack.productId);
                return (
                <View
                  key={pack.id}
                  style={[
                    styles.coinPackCard,
                    pack.popular && styles.coinPackCardPopular
                  ]}
                >
                  {pack.popular && (
                    <View style={styles.popularBadge}>
                      <Text style={styles.popularBadgeText}>Most Popular</Text>
                    </View>
                  )}
                  <Text style={styles.packEmoji}>{pack.emoji}</Text>
                  <Text style={styles.packCoins}>{pack.coins}</Text>
                  <Text style={styles.packLabel}>Coins</Text>
                  <View style={styles.packPriceContainer}>
                    <Text style={styles.packPrice}>{storeProduct?.displayPrice || pack.referencePrice}</Text>
                  </View>
                  <TouchableOpacity
                    style={pack.popular ? styles.buyBtnPopular : styles.buyBtn}
                    onPress={() => buyCoinPack(pack)}
                    disabled={loading}
                  >
                    <Text style={pack.popular ? styles.buyBtnTextPopular : styles.buyBtnText}>Buy</Text>
                  </TouchableOpacity>
                </View>
                );
              })}
            </View>

            {(!storeConnected || hasMissingStoreProducts || IS_LOCAL_MOCK_API || storeProductsError) && (
              <Text style={styles.storeUnavailableNotice}>
                {IS_LOCAL_MOCK_API
                  ? 'Purchases are disabled because this build uses the demo server. Connect a live purchase-verification backend.'
                  : !storeConnected
                    ? `${Platform.OS === 'ios' ? 'App Store' : 'Google Play'} billing is not connected. Install the MeFriend development build on a device with store services.`
                    : storeProductsError || `Some coin products are unavailable. Create and activate the coin products in ${Platform.OS === 'ios' ? 'App Store Connect' : 'Google Play Console'}, then reload this app.`}
              </Text>
            )}

            <Text style={styles.paymentCaption}>
              Secure checkout is handled by {Platform.OS === 'ios' ? 'the App Store' : 'Google Play'}. Available payment methods depend on your store account.
            </Text>

            {/* Info Section */}
            <View style={styles.infoContainer}>
              <Text style={styles.infoTitle}>💡 How to earn coins?</Text>
              <Text style={styles.infoText}>• Daily login bonus: 5 coins/day</Text>
              <Text style={styles.infoText}>• Refer friends: 50 coins per friend</Text>
              <Text style={styles.infoText}>• Complete profile: 10 coins</Text>
              <Text style={styles.infoText}>• Watch ads: 1 coin per video</Text>
            </View>
          </ScrollView>

          {/* Bottom Nav */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('dashboard')}>
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navLabel}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('friends')}>
              <Text style={styles.navIcon}>👥</Text>
              <Text style={styles.navLabel}>Friends</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('rooms')}>
              <Text style={styles.navIcon}>🎤</Text>
              <Text style={styles.navLabel}>Rooms</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setScreen('messages')}>
              <Text style={styles.navIcon}>💬</Text>
              <Text style={styles.navLabel}>Messages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, styles.navItemActive]} onPress={() => setScreen('shop')}>
              <Text style={styles.navIcon}>🏪</Text>
              <Text style={[styles.navLabel, styles.navLabelActive]}>Shop</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text>Loading...</Text>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  chatHeaderPerson: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatHeaderAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 10,
  },
  chatHeaderAvatarText: {
    width: 44,
    height: 44,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 28,
    marginRight: 10,
  },
  chatHeaderStatus: {
    color: Colors.gray,
    fontSize: 12,
  },
  chatCallButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EEF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  chatCallIcon: {
    fontSize: 18,
  },
  chatMessageList: {
    flex: 1,
  },
  chatMessageContent: {
    padding: 16,
  },
  chatBubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
  },
  chatBubbleAgent: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
  },
  chatBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
  },
  chatBubbleText: {
    color: Colors.primary,
    fontSize: 15,
  },
  chatBubbleTextUser: {
    color: '#FFFFFF',
  },
  chatComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  chatInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F2F3F7',
    paddingHorizontal: 16,
  },
  chatSendButton: {
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginLeft: 8,
  },
  chatSendText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  // ==================== CONTAINERS ====================
  container: {
    flex: 1,
    backgroundColor: Colors.softBg,
  },
  lowCoinOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 13, 35, 0.42)',
  },
  lowCoinSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 20,
  },
  lowCoinHandle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D7D8E0',
    marginBottom: 18,
  },
  lowCoinTitle: {
    color: Colors.primary,
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '900',
  },
  lowCoinSubtitle: {
    color: '#5B6078',
    fontSize: 17,
    marginTop: 8,
    marginBottom: 18,
  },
  lowCoinGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  lowCoinPack: {
    width: '48%',
    minHeight: 180,
    borderWidth: 2,
    borderColor: '#E5E7EF',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  lowCoinPackPopular: {
    borderColor: '#FFC107',
  },
  lowCoinPopularBadge: {
    position: 'absolute',
    top: -10,
    right: 12,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  lowCoinPopularText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  lowCoinEmoji: {
    fontSize: 38,
  },
  lowCoinAmount: {
    color: Colors.primary,
    fontSize: 25,
    fontWeight: '900',
  },
  lowCoinLabel: {
    color: '#8A8FA3',
    marginBottom: 10,
  },
  lowCoinPriceButton: {
    width: '82%',
    borderRadius: 12,
    backgroundColor: '#EEF0F5',
    paddingVertical: 10,
    alignItems: 'center',
  },
  lowCoinPrice: {
    color: Colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  lowCoinShopLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  lowCoinShopLinkText: {
    color: '#5558C9',
    fontSize: 16,
    fontWeight: '700',
  },
  lowCoinClose: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    alignItems: 'center',
    paddingVertical: 15,
  },
  lowCoinCloseText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  
  // ==================== SPLASH SCREEN ====================
  splashContainer: {
    flex: 1,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashContent: {
    alignItems: 'center',
  },
  splashLogoWrapper: {
    width: 280,
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  splashLogo: {
    width: '100%',
    height: '100%',
  },
  splashLoadingText: {
    fontSize: 16,
    color: Colors.accent,
    marginBottom: 20,
    fontWeight: '600',
  },
  splashLoadingBar: {
    width: 120,
    height: 4,
    backgroundColor: Colors.accent,
    borderRadius: 2,
    overflow: 'hidden',
  },
  splashLoadingProgress: {
    width: '50%',
    height: '100%',
    backgroundColor: Colors.secondary,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoEmoji: {
    fontSize: 60,
  },
  splashTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 10,
  },
  splashSubtitle: {
    fontSize: 16,
    color: Colors.accent,
    marginBottom: 40,
  },
  splashIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  splashIcon: {
    fontSize: 32,
  },

  // ==================== LOGIN SCREEN ====================
  headerSection: {
    paddingHorizontal: 20,
    paddingVertical: 30,
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
  },
  headerLogo: {
    width: 200,
    height: 120,
    marginBottom: 15,
  },
  headerTitle: {
    fontSize: 16,
    color: Colors.accent,
    marginBottom: 5,
  },
  appName: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.secondary,
    marginBottom: 10,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.light,
  },
  formCard: {
    marginHorizontal: 20,
    marginTop: 30,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 50,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 20,
  },
  authSwitchBtn: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 4,
  },
  authSwitchText: {
    color: Colors.purple,
    fontSize: 14,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.darkGray,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.softBg,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 14,
    color: Colors.primary,
    borderWidth: 1,
    borderColor: '#e0e0e0',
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
    borderRadius: 12,
    backgroundColor: Colors.softBg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  genderBtnActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  genderBtnText: {
    fontSize: 20,
  },
  genderBtnTextActive: {
    color: Colors.primary,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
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

  // ==================== DASHBOARD ====================
  dashHeader: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.white,
  },
  coinsDisplay: {
    fontSize: 14,
    color: Colors.secondary,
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
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginVertical: 20,
  },
  actionBtn: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: Colors.white,
    borderRadius: 15,
    flex: 1,
    marginHorizontal: 5,
  },
  actionEmoji: {
    fontSize: 28,
    marginBottom: 5,
  },
  actionLabel: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
  },

  // ==================== FRIEND CARDS ====================
  friendCard: {
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
    marginRight: 15,
    marginLeft: 20,
    width: 130,
    alignItems: 'center',
  },
  emptyOnlineText: {
    color: Colors.darkGray,
    marginLeft: 20,
    paddingVertical: 18,
  },
  friendAvatar: {
    fontSize: 40,
    marginBottom: 10,
  },
  friendName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  friendAge: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 2,
  },
  friendActions: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 8,
  },
  callIconSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callIconText: {
    fontSize: 14,
  },

  // ==================== SECTIONS ====================
  sectionContainer: {
    marginHorizontal: 20,
    marginBottom: 25,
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
  seeAllBtn: {
    color: Colors.secondary,
    fontWeight: '600',
    fontSize: 13,
  },
  
  // ==================== SUGGESTED CARDS ====================
  suggestedCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    alignItems: 'center',
  },
  suggestedAvatar: {
    fontSize: 32,
    marginRight: 15,
  },
  suggestedInfo: {
    flex: 1,
  },
  suggestedName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  suggestedMeta: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 4,
  },
  addBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },

  // ==================== BOTTOM NAVIGATION ====================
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
  navItemActive: {},
  navIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  navLabel: {
    fontSize: 11,
    color: Colors.gray,
  },
  navLabelActive: {
    color: Colors.secondary,
    fontWeight: '600',
  },

  // ==================== FRIENDS SCREEN ====================
  screenHeader: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backArrow: {
    fontSize: 16,
    color: Colors.white,
    fontWeight: '600',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.white,
  },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.secondary,
    borderRadius: 6,
  },
  editBtnText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  startRoomBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  startRoomBtnText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },

  // ==================== SEARCH ====================
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    marginVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    color: Colors.primary,
  },

  // ==================== TABS ====================
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  activeTab: {
    paddingHorizontal: 15,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: Colors.secondary,
  },
  activeTabText: {
    fontWeight: '600',
    color: Colors.primary,
    fontSize: 14,
  },
  inactiveTab: {
    paddingHorizontal: 15,
    paddingBottom: 10,
  },
  inactiveTabText: {
    color: Colors.gray,
    fontSize: 14,
  },

  // ==================== FRIEND ROW ====================
  friendRow: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 12,
    marginBottom: 10,
    alignItems: 'center',
  },
  friendRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  friendRowAvatar: {
    fontSize: 32,
    marginRight: 15,
  },
  friendRowInfo: {
    flex: 1,
  },
  friendRowName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  friendRowMeta: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 2,
  },
  friendRowActions: {
    flexDirection: 'row',
    gap: 10,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callBtnIcon: {
    fontSize: 18,
  },

  // ==================== CHAT CARDS ====================
  chatCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    alignItems: 'center',
  },
  chatCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatAvatar: {
    fontSize: 32,
    marginRight: 15,
  },
  chatInfo: {
    flex: 1,
  },
  chatName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  chatPreview: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 2,
  },
  chatCardRight: {
    alignItems: 'flex-end',
  },
  chatTime: {
    fontSize: 12,
    color: Colors.gray,
  },
  unreadBadge: {
    backgroundColor: Colors.danger,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  unreadText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },

  // ==================== CATEGORIES ====================
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 20,
    marginVertical: 15,
  },
  categoryBadge: {
    backgroundColor: Colors.white,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.secondary,
  },

  // ==================== ROOMS ====================
  roomCard: {
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
  },
  roomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomEmoji: {
    fontSize: 32,
    marginRight: 15,
  },
  roomInfo: {
    flex: 1,
  },
  roomName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  roomMembers: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 2,
  },
  joinBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  joinBtnText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },

  // ==================== PROFILE SCREEN ====================
  profileContainer: {
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 25,
    borderRadius: 20,
  },
  profilePhotoContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  profilePhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: Colors.secondary,
  },
  profilePhotoText: {
    fontSize: 50,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  verifiedBadgeText: {
    color: Colors.white,
    fontSize: 20,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  profileAge: {
    fontSize: 14,
    color: Colors.gray,
    marginTop: 5,
  },
  profileBio: {
    fontSize: 14,
    color: Colors.darkGray,
    marginTop: 10,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // ==================== STATS ====================
  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.secondary,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 5,
  },

  // ==================== TAGS ====================
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: Colors.softBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    color: Colors.primary,
    fontWeight: '500',
    fontSize: 12,
  },

  // ==================== ACTION BUTTONS ====================
  actionButtonsContainer: {
    marginHorizontal: 20,
    marginBottom: 50,
    gap: 10,
  },
  actionButtonSecondary: {
    backgroundColor: Colors.white,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtonSecondaryText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  actionButtonDanger: {
    backgroundColor: Colors.danger,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonDangerText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },

  // ==================== SHOP SCREEN ====================
  walletDisplay: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
  },
  walletLabel: {
    fontSize: 14,
    color: Colors.accent,
  },
  walletAmount: {
    fontSize: 42,
    fontWeight: 'bold',
    color: Colors.secondary,
    marginVertical: 10,
  },
  walletSubtext: {
    fontSize: 12,
    color: Colors.light,
  },

  // ==================== COINS GRID ====================
  coinsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginVertical: 20,
  },
  coinPackCard: {
    width: '48%',
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  coinPackCardPopular: {
    borderColor: Colors.secondary,
    borderWidth: 2,
    backgroundColor: '#fffaed',
  },
  popularBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: Colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  popularBadgeText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 10,
  },
  packEmoji: {
    fontSize: 32,
    marginTop: 10,
  },
  packCoins: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
    marginTop: 10,
  },
  packLabel: {
    fontSize: 12,
    color: Colors.gray,
    marginTop: 5,
  },
  packPriceContainer: {
    marginVertical: 10,
  },
  packPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.secondary,
  },
  paymentCaption: {
    color: Colors.darkGray,
    fontSize: 12,
    lineHeight: 18,
    marginHorizontal: 20,
    marginBottom: 16,
    textAlign: 'center',
  },
  storeUnavailableNotice: {
    color: Colors.darkGray,
    fontSize: 12,
    lineHeight: 18,
    marginHorizontal: 24,
    marginTop: 4,
    marginBottom: 12,
    textAlign: 'center',
  },
  buyBtn: {
    backgroundColor: Colors.softBg,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 10,
  },
  buyBtnText: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  buyBtnPopular: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 10,
  },
  buyBtnTextPopular: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },

  // ==================== INFO ====================
  infoContainer: {
    marginHorizontal: 20,
    marginBottom: 50,
    backgroundColor: Colors.white,
    borderRadius: 15,
    padding: 15,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 10,
  },
  infoText: {
    fontSize: 13,
    color: Colors.darkGray,
    marginBottom: 8,
  },
});

