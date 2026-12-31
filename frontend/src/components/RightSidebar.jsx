import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { userService, getUserIdFromToken } from '../services/api';
import './RightSidebar.css';

export default function RightSidebar() {
  const [suggestedUsers, setSuggestedUsers] = useState([]);
  const currentUserId = getUserIdFromToken();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await userService.getAllUsers();
        // Filter out current user and limit to 5
        const others = (res.data || [])
          .filter(u => String(u.keycloakId) !== currentUserId)
          .slice(0, 5);
        setSuggestedUsers(others);
      } catch (err) {
        console.error('Failed to fetch suggested users', err);
        // Fallback to empty list silently
      }
    };
    fetchUsers();
  }, [currentUserId]);

  return (
    <aside className="right-sidebar">
      <div className="suggested-box">
        <h3 className="suggested-title">Suggested for you</h3>
        <ul className="suggested-list">
          {suggestedUsers.length === 0 ? (
            <li className="suggested-item" style={{ justifyContent: 'center', opacity: 0.6 }}>
              No suggestions yet
            </li>
          ) : (
            suggestedUsers.map(user => (
              <li key={user.id} className="suggested-item">
                <div className="suggested-avatar">
                  <img src={`https://i.pravatar.cc/150?u=${user.keycloakId || user.id}`} alt={user.username} />
                </div>
                <Link to={`/profile/${user.keycloakId || user.id}`} className="suggested-name" style={{ color: 'inherit', textDecoration: 'none' }}>
                  {user.username || `User ${user.id}`}
                </Link>
                <button className="follow-btn">Follow</button>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="sidebar-footer">
        <p>About . Help . API . Privacy . Terms . Locations . Language</p>
        <p>© 2026 ArtLink</p>
      </div>
    </aside>
  );
}
