import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import Dashboard from './pages/Dashboard'
import Memories from './pages/Memories'
import MemoryEditor from './pages/MemoryEditor'
import ComingSoon from './pages/ComingSoon'
import Settings from './pages/Settings'
import Landing from './pages/Landing'
import SmartSearch from './pages/SmartSearch'
import Assistant from './pages/Assistant'
import Tasks from './pages/Tasks'
import Login from './pages/Login'
import Register from './pages/Register'
import ResetPassword from './pages/ResetPassword'
import ProtectedRoute from './components/common/ProtectedRoute'

export default function App() {
  return (
    <Routes>
      <Route path="welcome" element={<Landing />} />
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute />}>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="memories" element={<Memories view="all" />} />
        <Route path="memories/new" element={<MemoryEditor />} />
        <Route path="memories/:id/edit" element={<MemoryEditor />} />
        <Route path="favorites" element={<Memories view="favorites" />} />
        <Route path="archive" element={<Memories view="archive" />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="search" element={<SmartSearch />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<ComingSoon title="Page not found" />} />
      </Route>
      </Route>
    </Routes>
  )
}
