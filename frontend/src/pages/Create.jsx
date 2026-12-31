import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Image as ImageIcon, X, CheckCircle } from 'lucide-react';
import { postService, mediaService } from '../services/api';
import './Create.css';

export default function Create() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const removeImage = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an image to upload.');
      return;
    }
    
    setIsSubmitting(true);
    setError('');

    try {
      // 1. Upload media
      const mediaResponse = await mediaService.uploadMedia(file);
      const mediaData = mediaResponse.data;

      // 2. Create Post — the backend runs an AI pipeline (moderate → tag → embed → publish).
      //    This can take several seconds. The backend returns 201 CREATED on success.
      const tagList = tags.split(',').map(t => t.trim()).filter(t => t);

      const postData = {
        caption,
        tags: tagList,
        mediaDto: [
          {
            id: mediaData.id ? String(mediaData.id) : null,
            url: mediaData.url,
            type: mediaData.type || 'IMAGE'
          }
        ]
      };

      await postService.createPost(postData);

      // Success — show confirmation then navigate home
      setSuccess(true);
      setTimeout(() => navigate('/'), 1500);

    } catch (err) {
      console.error('Post creation error:', err);
      // Only show error for genuine failures (network error, 4xx, 5xx)
      // 201 CREATED is treated as success by axios — this catch is for real errors only
      const status = err?.response?.status;
      if (status && status >= 200 && status < 300) {
        // Shouldn't happen, but guard against axios quirks
        setSuccess(true);
        setTimeout(() => navigate('/'), 1500);
      } else if (status === 503 || status === 504) {
        setError('The AI processing pipeline is busy. Your post may still have been created — check your profile.');
      } else {
        setError('Failed to create post. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="create-container">
      <div className="create-card glass-panel">
        <h2 className="create-title">Create New Post</h2>
        
        {error && <div className="error-message">{error}</div>}
        {success && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '12px 16px', marginBottom: '16px',
            background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.4)',
            borderRadius: '8px', color: '#22c55e', fontWeight: 500
          }}>
            <CheckCircle size={18} /> Post published successfully! Redirecting…
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="create-form">
          <div className="image-upload-section">
            {!preview ? (
              <label className="upload-placeholder hover-lift">
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="hidden-input"
                />
                <div className="upload-icon-box">
                  <ImageIcon size={32} />
                  <span className="upload-text">Click to browse or drag image here</span>
                </div>
              </label>
            ) : (
              <div className="preview-container">
                <img src={preview} alt="Preview" className="image-preview" />
                <button type="button" onClick={removeImage} className="remove-btn">
                  <X size={20} />
                </button>
              </div>
            )}
          </div>
          
          <div className="input-group">
            <label>Caption</label>
            <textarea 
              placeholder="Write a caption for your art..."
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={4}
              required
            />
          </div>
          
          <div className="input-group">
            <label>Tags (comma separated)</label>
            <input 
              type="text" 
              placeholder="e.g. digitalart, painting, landscape"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
          
          <div className="form-actions">
            <button 
              type="button" 
              className="cancel-btn" 
              onClick={() => navigate('/')}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="submit-btn"
              disabled={isSubmitting || !file || success}
            >
              {isSubmitting ? (
                <>
                  <Upload size={16} className="spinning" /> Processing with AI…
                </>
              ) : success ? (
                <>
                  <CheckCircle size={16} /> Published!
                </>
              ) : (
                'Share Post'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
