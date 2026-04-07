/**
 * Global Navbar Security Script
 * Hides admin link unless user is logged in as admin
 * Shows username when logged in, hides login link
 * Include this script in all HTML pages
 */

(function() {
  'use strict';
  
  /**
   * Update navbar based on authentication status
   */
  function updateNavbar() {
    const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
    const userRole = localStorage.getItem('userRole');
    const username = localStorage.getItem('username');
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    
    // Update login link visibility
    const navLoginLink = document.getElementById('navLoginLink');
    if (navLoginLink) {
      if (isAuthenticated && username) {
        navLoginLink.style.display = 'none';
      } else {
        navLoginLink.style.display = 'block';
      }
    }
    
    // Show user info if logged in
    const navUserInfo = document.getElementById('navUserInfo');
    const navUsername = document.getElementById('navUsername');
    const navUserRole = document.getElementById('navUserRole');
    
    if (navUserInfo && navUsername) {
      if (isAuthenticated && username) {
        navUserInfo.style.display = 'block';
        
        // For admin users, show only role badge (not username to avoid "admin ADMIN")
        if (userRole === 'admin') {
          navUsername.textContent = 'ADMIN';
          // Make the user info clickable and link to admin dashboard
          navUserInfo.style.cursor = 'pointer';
          navUserInfo.onclick = () => window.location.href = 'admin.html';
          navUserInfo.title = 'Go to Admin Dashboard';
          // Hide role badge for admins since we're showing it as the username
          if (navUserRole) {
            navUserRole.style.display = 'none';
          }
        } else {
          // For regular users, show username without role badge
          navUsername.textContent = username;
          navUserInfo.style.cursor = 'default';
          navUserInfo.onclick = null;
          navUserInfo.title = '';
          if (navUserRole) {
            navUserRole.style.display = 'none';
          }
        }
      } else {
        navUserInfo.style.display = 'none';
      }
    }
    
    // Always hide standalone "Admin" menu link from navbar
    // Admin access is only through the clickable "👤 ADMIN" badge when logged in
    const adminLinks = document.querySelectorAll('a[href="admin.html"]');
    adminLinks.forEach(link => {
      const parentLi = link.closest('li.nav-item');
      if (parentLi && parentLi.id !== 'navUserInfo') {
        // Always hide admin link - access is via clickable user badge or direct URL
        parentLi.style.display = 'none';
      }
    });
  }
  
  /**
   * Listen for storage changes (when user logs in/out in another tab)
   */
  window.addEventListener('storage', function(e) {
    if (e.key === 'isAdminLoggedIn' || e.key === 'userRole' || e.key === 'isAuthenticated' || e.key === 'username') {
      updateNavbar();
    }
  });
  
  /**
   * Initialize on page load
   */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateNavbar);
  } else {
    updateNavbar();
  }
  
  // Also update immediately
  updateNavbar();
  
})();
