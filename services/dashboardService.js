// // services/dashboardService.js
// import api from '@/utils/axiosConfig'; // Make sure this path is correct

// export const dashboardService = {
//   // Get dashboard stats (works for both admin and regular users)
//   getStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get recent appointments
//   getRecentAppointments: async (limit = 5) => {
//     const response = await api.get('/dashboard/appointments', {
//       params: { limit }
//     });
//     return response.data;
//   },

//   // Get admin stats - use the same endpoint as getStats since your backend handles role-based data
//   getAdminStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get all users (admin only)
//   getUsers: async (params = {}) => {
//     const response = await api.get('/admin/users', { params });
//     return response.data;
//   },

//   // Get all appointments with pagination
//   getAllAppointments: async (params = {}) => {
//     const response = await api.get('/dashboard/appointments', { params });
//     return response.data;
//   }
// };



// services/dashboardService.js
// import api from '@/utils/axiosConfig';

// export const dashboardService = {
//   // Get dashboard stats (works for both admin and regular users)
//   getStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get recent appointments
//   getRecentAppointments: async (limit = 5) => {
//     const response = await api.get('/dashboard/appointments', {
//       params: { limit }
//     });
//     return response.data;
//   },

//   // Get admin stats - use the same endpoint as getStats since your backend handles role-based data
//   getAdminStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get all users (admin only)
//   getUsers: async (params = {}) => {
//     const response = await api.get('/admin/users', { params });
//     return response.data;
//   },

//   // Get all appointments with pagination
//   getAllAppointments: async (params = {}) => {
//     const response = await api.get('/dashboard/appointments', { params });
//     return response.data;
//   },

//   // Update user status (admin only)
//   updateUserStatus: async (userId, status) => {
//     const response = await api.patch(`/admin/users/${userId}`, { status });
//     return response.data;
//   },

//   getMonthlyReports: async (year, month) => {
//     const response = await api.get('/admin/reports/monthly', {
//       params: { year, month }
//     });
//     return response.data;
//   },

//   // Get reports overview (for the reports tab)
//   getReportsOverview: async () => {
//     const response = await api.get('/admin/reports/overview');
//     return response.data;
//   },

// };



// import api from '@/utils/axiosConfig';

// export const dashboardService = {





//   // Get dashboard stats
//   getStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get admin stats
//   getAdminStats: async () => {
//     const response = await api.get('/dashboard/stats');
//     return response.data;
//   },

//   // Get all waitlist entries
//   getWaitlist: async (params = {}) => {
//     const response = await api.get('/admin/waitlist', { params });
//     return response.data;
//   },

//   // Update waitlist status
//   updateWaitlistStatus: async (waitlistId, status) => {
//     const response = await api.patch('/admin/waitlist', { 
//       id: waitlistId, 
//       status 
//     });
//     return response.data;
//   },

//   // Get monthly reports
//   getMonthlyReports: async (year, month) => {
//     const response = await api.get('/admin/reports/monthly', {
//       params: { year, month }
//     });
//     return response.data;
//   },

//   // Get reports overview
//   getReportsOverview: async () => {
//     const response = await api.get('/admin/reports/overview');
//     return response.data;
//   }
// };


import api from '@/utils/axiosConfig';

export const dashboardService = {
  // Get dashboard stats
  getStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  // Get admin stats
  getAdminStats: async () => {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  // Get all waitlist entries
  getWaitlist: async (params = {}) => {
    const response = await api.get('/admin/waitlist', { params });
    return response.data;
  },

  // Update waitlist status
  updateWaitlistStatus: async (waitlistId, status) => {
    const response = await api.patch('/admin/waitlist', {
      id: waitlistId,
      status
    });
    return response.data;
  },

  // Delete waitlist entry (doctor only)
  deleteWaitlistEntry: async (waitlistId) => {
    const response = await api.delete(`/admin/waitlist?id=${waitlistId}`);
    return response.data;
  },

  // Get monthly reports
  getMonthlyReports: async (year, month) => {
    const response = await api.get('/admin/reports/monthly', {
      params: { year, month }
    });
    return response.data;
  },

  // Get reports overview
  getReportsOverview: async () => {
    const response = await api.get('/admin/reports/overview');
    return response.data;
  },

  // Announcement functions
  // Get announcements (admin=true for admin view, false for public view)
  getAnnouncements: async (isAdmin = false) => {
    const response = await api.get('/announcements', {
      params: { admin: isAdmin }
    });
    return response.data;
  },

  // Create announcement
  createAnnouncement: async (announcementData) => {
    const response = await api.post('/announcements', announcementData);
    return response.data;
  },

  // Update announcement
  updateAnnouncement: async (id, announcementData) => {
    const response = await api.put(`/announcements/${id}`, announcementData);
    return response.data;
  },

  // Delete announcement
  deleteAnnouncement: async (id) => {
    const response = await api.delete(`/announcements/${id}`);
    return response.data;
  },

  // Broadcast email to waitlist
  broadcastToWaitlist: async (data) => {
    const response = await api.post('/admin/broadcast/waitlist', data);
    return response.data;
  },

  // Preview waitlist broadcast recipient count
  previewWaitlistBroadcast: async (statusFilter) => {
    const response = await api.get('/admin/broadcast/waitlist', {
      params: { statusFilter },
    });
    return response.data;
  },

  // Broadcast email to appointment holders
  broadcastToAppointments: async (data) => {
    const response = await api.post('/admin/broadcast/appointments', data);
    return response.data;
  },

  // Preview appointment broadcast recipient count
  previewAppointmentBroadcast: async (statusFilter) => {
    const response = await api.get('/admin/broadcast/appointments', {
      params: { statusFilter },
    });
    return response.data;
  },

  // Fetch broadcast message history
  getBroadcastHistory: async (page = 1, limit = 15, type = 'all') => {
    const response = await api.get('/admin/broadcast/history', {
      params: { page, limit, type },
    });
    return response.data;
  },

  // Emergency Teaser functions
  getEmergencyTeasers: async (isAdmin = false) => {
    const response = await api.get('/emergency-teaser', {
      params: { admin: isAdmin }
    });
    return response.data;
  },

  createEmergencyTeaser: async (teaserData) => {
    const response = await api.post('/emergency-teaser', teaserData);
    return response.data;
  },

  updateEmergencyTeaser: async (id, teaserData) => {
    const response = await api.put(`/emergency-teaser/${id}`, teaserData);
    return response.data;
  },

  deleteEmergencyTeaser: async (id) => {
    const response = await api.delete(`/emergency-teaser/${id}`);
    return response.data;
  },

  // Blacklist management (admin/doctor only)
  getBlacklist: async (params = {}) => {
    const response = await api.get('/admin/blacklist', { params });
    return response.data;
  },

  createBlacklistEntry: async (entryData) => {
    const response = await api.post('/admin/blacklist', entryData);
    return response.data;
  },

  updateBlacklistEntry: async (id, entryData) => {
    const response = await api.put(`/admin/blacklist/${id}`, entryData);
    return response.data;
  },

  deleteBlacklistEntry: async (id) => {
    const response = await api.delete(`/admin/blacklist/${id}`);
    return response.data;
  },
};