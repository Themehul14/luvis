import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  SafeAreaView,
  ScrollView,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '../stores/authStore';
import { SuiService } from '../services/SuiService';
import { WalrusService } from '../services/WalrusService';

const { width, height } = Dimensions.get('window');
const CARD_HEIGHT = height * 0.7;
const CARD_WIDTH = width * 0.9;

interface ProfileCard {
  id: string;
  username: string;
  displayName: string;
  age: number;
  gender: string;
  bio: string;
  profilePicture: string;
  interests: string[];
  location: string;
  isVerified: boolean;
  distance?: number;
}

const DiscoveryScreen: React.FC = () => {
  const { userProfile } = useAuth();
  const [profiles, setProfiles] = useState<ProfileCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [likedProfiles, setLikedProfiles] = useState<Set<string>>(new Set());
  const [passedProfiles, setPassedProfiles] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadProfiles();
  }, []);

  const loadProfiles = async () => {
    try {
      setIsLoading(true);
      const suiService = SuiService.getInstance();
      
      // Get profile IDs from blockchain
      const profileIds = await suiService.getAllProfiles(20);
      
      // Load profile data for each ID
      const profilePromises = profileIds.map(async (profileId) => {
        const profileInfo = await suiService.getProfileInfo(profileId);
        if (profileInfo) {
          return {
            id: profileId,
            username: profileInfo.username,
            displayName: profileInfo.displayName,
            age: profileInfo.age,
            gender: profileInfo.gender,
            bio: profileInfo.bio,
            profilePicture: '', // Will be loaded from Walrus
            interests: [], // Will be loaded from Walrus metadata
            location: '',
            isVerified: profileInfo.isVerified,
            distance: Math.floor(Math.random() * 50) + 1, // Mock distance
          };
        }
        return null;
      });

      const loadedProfiles = (await Promise.all(profilePromises))
        .filter((profile): profile is NonNullable<typeof profile> => profile !== null);

      // Filter out current user's profile
      const filteredProfiles = loadedProfiles.filter(
        profile => profile.id !== userProfile?.id
      );

      setProfiles(filteredProfiles);
    } catch (error) {
      console.error('Error loading profiles:', error);
      Alert.alert('Error', 'Failed to load profiles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLike = async (profile: ProfileCard) => {
    try {
      setLikedProfiles(prev => new Set([...prev, profile.id]));
      
      // Move to next profile
      setCurrentIndex(prev => prev + 1);
      
      // Check if this creates a match (simplified logic)
      // In a real app, you'd check if the other user liked you back
      const isMatch = Math.random() < 0.1; // 10% chance of match for demo
      
      if (isMatch) {
        Alert.alert(
          'It\'s a Match! 💕',
          `You and ${profile.displayName} liked each other!`,
          [
            {
              text: 'Start Chatting',
              onPress: () => {
                // Navigate to chat
                console.log('Navigate to chat with', profile.id);
              },
            },
            { text: 'Continue Swiping', style: 'cancel' },
          ]
        );
      }
    } catch (error) {
      console.error('Error liking profile:', error);
    }
  };

  const handlePass = (profile: ProfileCard) => {
    setPassedProfiles(prev => new Set([...prev, profile.id]));
    setCurrentIndex(prev => prev + 1);
  };

  const handleSuperLike = async (profile: ProfileCard) => {
    // Super like functionality (could be a premium feature)
    Alert.alert(
      'Super Like! ⭐',
      `You super liked ${profile.displayName}!`,
      [{ text: 'OK' }]
    );
    
    // Handle super like logic here
    setCurrentIndex(prev => prev + 1);
  };

  const renderProfileCard = (profile: ProfileCard, index: number) => {
    const isCurrentCard = index === currentIndex;
    const isNextCard = index === currentIndex + 1;

    return (
      <View
        key={profile.id}
        style={[
          styles.profileCard,
          {
            zIndex: profiles.length - index,
            opacity: isCurrentCard ? 1 : isNextCard ? 0.8 : 0,
            transform: [
              {
                translateY: isCurrentCard ? 0 : isNextCard ? 20 : 40,
              },
              {
                scale: isCurrentCard ? 1 : isNextCard ? 0.95 : 0.9,
              },
            ],
          },
        ]}
      >
        <Image
          source={{ uri: profile.profilePicture || 'https://via.placeholder.com/400x600' }}
          style={styles.profileImage}
          resizeMode="cover"
        />
        
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.profileGradient}
        >
          <View style={styles.profileInfo}>
            <View style={styles.nameContainer}>
              <Text style={styles.profileName}>
                {profile.displayName}, {profile.age}
              </Text>
              {profile.isVerified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓</Text>
                </View>
              )}
            </View>
            
            {profile.distance && (
              <Text style={styles.distance}>
                {profile.distance} miles away
              </Text>
            )}
            
            <Text style={styles.bio} numberOfLines={3}>
              {profile.bio}
            </Text>
            
            {profile.interests.length > 0 && (
              <View style={styles.interestsContainer}>
                {profile.interests.slice(0, 3).map((interest, idx) => (
                  <View key={idx} style={styles.interestTag}>
                    <Text style={styles.interestText}>{interest}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </LinearGradient>
      </View>
    );
  };

  const currentProfile = profiles[currentIndex];

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Finding your perfect matches...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!currentProfile) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No more profiles</Text>
            <Text style={styles.emptySubtitle}>
              Check back later for new matches!
            </Text>
            <TouchableOpacity style={styles.refreshButton} onPress={loadProfiles}>
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Discover</Text>
          <TouchableOpacity style={styles.filterButton}>
            <Text style={styles.filterIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Cards */}
        <View style={styles.cardsContainer}>
          {profiles.slice(currentIndex, currentIndex + 2).map((profile, index) =>
            renderProfileCard(profile, currentIndex + index)
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handlePass(currentProfile)}
          >
            <Text style={styles.passIcon}>✕</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.superLikeButton]}
            onPress={() => handleSuperLike(currentProfile)}
          >
            <Text style={styles.superLikeIcon}>⭐</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.likeButton]}
            onPress={() => handleLike(currentProfile)}
          >
            <Text style={styles.likeIcon}>♥</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            {profiles.length - currentIndex} profiles remaining
          </Text>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  filterButton: {
    padding: 8,
  },
  filterIcon: {
    fontSize: 20,
  },
  cardsContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  profileCard: {
    position: 'absolute',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  profileGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    justifyContent: 'flex-end',
    padding: 20,
  },
  profileInfo: {
    marginBottom: 20,
  },
  nameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginRight: 8,
  },
  verifiedBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  distance: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  bio: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 22,
    marginBottom: 12,
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  interestTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: 8,
    marginBottom: 4,
  },
  interestText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 20,
  },
  actionButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  passIcon: {
    fontSize: 24,
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  superLikeButton: {
    backgroundColor: 'rgba(255, 193, 7, 0.2)',
  },
  superLikeIcon: {
    fontSize: 20,
    color: '#FFC107',
  },
  likeButton: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  likeIcon: {
    fontSize: 24,
    color: '#4CAF50',
  },
  statsContainer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
  statsText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  refreshButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  refreshButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});

export default DiscoveryScreen;
