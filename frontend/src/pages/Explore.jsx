import React, { useState, useEffect } from 'react';
import { postService } from '../services/api';
import './Explore.css';

export default function Explore() {
  const [explorePosts, setExplorePosts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  
  const categories = [
    'All', 'Dance', 'Singing/Rap', 'Visual Art', 'Digital Art', 'Literature', 'Media Art'
  ];

  useEffect(() => {
    const fetchExplore = async () => {
      try {
        let res;
        if (activeCategory === 'All') {
          res = await postService.getFeed();
        } else {
          res = await postService.getExplore(activeCategory);
        }
        setExplorePosts(res.data);
      } catch (err) {
        console.error('Failed to load explore feed', err);
      }
    };
    fetchExplore();
  }, [activeCategory]);

  return (
    <div className="explore-container">
      <div className="category-chips">
        {categories.map((cat, idx) => (
          <button 
            key={idx} 
            className={`chip ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="explore-grid">
        {explorePosts.map((post, index) => {
          // Calculate random size class for masonry effect based on index
          const sizeClasses = ['medium', 'tall', 'wide', 'large', 'small'];
          const size = sizeClasses[index % sizeClasses.length];
          const mediaUrl = post.media?.[0]?.url;

          return (
            <div key={post.id || post.postId} className={`masonry-item ${size}`}>
              {mediaUrl ? (
                <>
                  <img src={mediaUrl} alt="Explore content" />
                  <div className="text-post" style={{ position: 'absolute', bottom: 0, background: 'rgba(0,0,0,0.5)', width: '100%', height: 'auto', padding: '10px' }}>
                    <div className="text-author" style={{ color: 'white' }}>{post.caption}</div>
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '16px', textAlign: 'center', color: 'white', fontSize: '14px', borderRadius: '8px' }}>
                  {post.caption}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
