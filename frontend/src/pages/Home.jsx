import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import RightSidebar from '../components/RightSidebar';
import OnboardingModal from '../components/OnboardingModal';
import { Heart, MessageCircle, Send } from 'lucide-react';
import starryNight from '../assets/starry-night.png';
import { postService, userService, getUserIdFromToken, getUsernameFromToken } from '../services/api';
import './Home.css';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [dbUserId, setDbUserId] = useState(null);
  // keycloakId -> { username, fullName, profilePicture }
  const [userMap, setUserMap] = useState({});

  const currentUserId = getUserIdFromToken();
  const currentUsername = getUsernameFromToken();

  // Mock stories
  const stories = [
    { id: 1, name: 'user_12536...', avatar: starryNight, isViewed: false },
    { id: 2, name: 'user_125', avatar: 'https://i.pravatar.cc/150?img=11', isViewed: false },
    { id: 3, name: 'user_1253', avatar: 'https://i.pravatar.cc/150?img=12', isViewed: true },
    { id: 4, name: 'user_123', avatar: 'https://i.pravatar.cc/150?img=13', isViewed: true },
    { id: 5, name: 'user_12536...', avatar: 'https://i.pravatar.cc/150?img=14', isViewed: true },
  ];

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        // Fetch posts
        const res = await postService.getFeed();
        const fetchedPosts = res.data || [];
        setPosts(fetchedPosts);

        // Batch-resolve unique userIds to real usernames
        if (fetchedPosts.length > 0) {
          const uniqueUserIds = [...new Set(fetchedPosts.map(p => p.userId).filter(Boolean))];
          try {
            const batchRes = await userService.getUsersBatch(uniqueUserIds);
            // Build a lookup map: keycloakId -> user info
            const map = {};
            (batchRes.data || []).forEach(u => {
              map[u.id] = {
                username: u.username || u.fullName || `User ${u.id.substring(0, 8)}`,
                fullName: u.fullName,
                profilePicture: u.profilePicture,
              };
            });
            setUserMap(map);
          } catch (batchErr) {
            console.error('Failed to batch-resolve user info', batchErr);
          }
        }

        // Fetch user profile by username to check if onboarding is needed
        if (currentUsername) {
          try {
            const profileRes = await userService.getProfileByUsername(currentUsername);
            setDbUserId(profileRes.data.id);
            if (!profileRes.data.category) {
              setShowOnboarding(true);
            }
          } catch (profileErr) {
            console.error("Failed to fetch user profile", profileErr);
          }
        }
      } catch (err) {
        console.error("Failed to fetch feed", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHomeData();
  }, [currentUsername]);

  // Helper: get display username for a keycloakId
  const getDisplayName = useCallback((userId) => {
    if (!userId) return 'Unknown';
    if (userMap[userId]) return userMap[userId].username;
    return `User ${userId.substring(0, 8)}`;
  }, [userMap]);

  // Helper: get avatar for a keycloakId
  const getAvatar = useCallback((userId) => {
    if (!userId) return `https://i.pravatar.cc/150?u=unknown`;
    const user = userMap[userId];
    if (user && user.profilePicture) return user.profilePicture;
    return `https://i.pravatar.cc/150?u=${userId}`;
  }, [userMap]);

  const handleLike = async (postId) => {
    try {
      const res = await postService.toggleLike(postId);
      setPosts(prevPosts => prevPosts.map(p => {
        if (p.id === postId) {
          return { ...p, likeCount: res.data.likeCount };
        }
        return p;
      }));
    } catch (err) {
      console.error("Failed to toggle like", err);
    }
  };

  const handleAddComment = async (postId, e) => {
    e.preventDefault();
    const content = commentInputs[postId];
    if (!content) return;
    
    try {
      await postService.addComment(postId, content);
      setCommentInputs(prev => ({ ...prev, [postId]: '' }));
      setPosts(prevPosts => prevPosts.map(p => {
        if (p.id === postId) {
          return { ...p, commentCount: (p.commentCount || 0) + 1 };
        }
        return p;
      }));
    } catch (err) {
      console.error("Failed to add comment", err);
    }
  };

  return (
    <div className="home-layout">
      <div className="feed-container">
        {/* Stories Horizontal Scroll */}
        <div className="stories-container">
          {stories.map(story => (
            <div key={story.id} className="story-item">
              <div className={`story-avatar-ring ${story.isViewed ? 'viewed' : ''}`}>
                <div className="story-avatar">
                  <img src={story.avatar} alt={story.name} />
                </div>
              </div>
              <span className="story-name">{story.name}</span>
            </div>
          ))}
        </div>

        {/* Posts Feed */}
        <div className="posts-feed">
          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>Loading feed...</div>
          ) : posts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>No posts found in feed. Create one!</div>
          ) : (
            posts.map(post => (
              <div key={post.id} className="post-card">
                <div className="post-header">
                  <div className="post-user-avatar">
                    <img src={getAvatar(post.userId)} alt="user" />
                  </div>
                  <div className="post-user-info">
                    <h4 className="post-username">
                      <Link to={`/profile/${getDisplayName(post.userId)}`} style={{color: 'inherit', textDecoration: 'none'}}>
                        {getDisplayName(post.userId)}
                      </Link>
                    </h4>
                    <span className="post-time">{new Date(post.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                
                {post.media && post.media.length > 0 && post.media[0].url && (
                  <div className="post-image-container">
                    <img src={post.media[0].url} alt="Post content" className="post-image" />
                  </div>
                )}
                
                <div className="post-actions">
                  <button className="action-btn" onClick={() => handleLike(post.id)}>
                    <Heart size={24} /> 
                    <span style={{fontSize: 12, marginLeft: 4}}>{post.likeCount || 0}</span>
                  </button>
                  <button className="action-btn">
                    <MessageCircle size={24} />
                    <span style={{fontSize: 12, marginLeft: 4}}>{post.commentCount || 0}</span>
                  </button>
                  <button className="action-btn"><Send size={24} /></button>
                </div>
                
                <div className="post-content">
                  <p className="post-caption">
                    <span className="caption-username">{getDisplayName(post.userId)}</span> {post.caption}
                  </p>
                  <p className="view-comments">View all {post.commentCount || 0} comments</p>
                  
                  <form className="add-comment" onSubmit={(e) => handleAddComment(post.id, e)}>
                    <input 
                      type="text" 
                      placeholder="Add a comment..." 
                      value={commentInputs[post.id] || ''}
                      onChange={(e) => setCommentInputs(prev => ({...prev, [post.id]: e.target.value}))}
                    />
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      
      <RightSidebar />
      {showOnboarding && <OnboardingModal dbUserId={dbUserId} onComplete={() => setShowOnboarding(false)} />}
    </div>
  );
}
