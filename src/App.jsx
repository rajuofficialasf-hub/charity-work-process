// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';

// Super Admin Pages
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import SuperAdminProjects from './pages/super-admin/Projects';
import SuperAdminUsers from './pages/super-admin/Users';

// Official Pages
import OfficialDashboard from './pages/OfficialDashboard';
import OfficialAssignVolunteers from './pages/official/AssignVolunteers';
import OfficialApplications from './pages/official/Applications';

// Volunteer Pages
import VolunteerDashboard from './pages/VolunteerDashboard';
import VolunteerApply from './pages/volunteer/Apply';
import BeneficiaryDetails from './pages/volunteer/BeneficiaryDetails';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          {/* Public / Auth Routes */}
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />

          {/* Super Admin Routes */}
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
          <Route path="/super-admin/projects" element={<SuperAdminProjects />} />
          <Route path="/super-admin/users" element={<SuperAdminUsers />} />

          {/* Official Routes */}
          <Route path="/official" element={<OfficialDashboard />} />
          <Route path="/official/assign" element={<OfficialAssignVolunteers />} />
          <Route path="/official/applications" element={<OfficialApplications />} />

          {/* Volunteer Routes */}
          <Route path="/volunteer" element={<VolunteerDashboard />} />
          <Route path="/volunteer/apply" element={<VolunteerApply />} />
          <Route path="/volunteer/application/:id" element={<BeneficiaryDetails />} /> {/* নতুন মিডিয়া আপলোড রুট */}

          {/* Fallback Route - যদি কোনো ভুল লিংকে যায় */}
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;