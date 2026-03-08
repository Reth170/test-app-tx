import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SignIn from './SignIn';
import App from '../App';
import TimeCard from '../TimeCard';
import Contact from '../Contact';
import LoginPage from '../LoginPage';
import Employee from '../Employee';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/home" element={<App />} />
        <Route path="/time" element={<TimeCard />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/employee" element={<Employee />} />
        <Route path="/signin" element={<SignIn />} />
      </Routes>
    </BrowserRouter>
  );
}
