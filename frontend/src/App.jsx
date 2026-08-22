import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import UploadDocuments from './pages/UploadDocuments';
import DocumentAnalysis from './pages/DocumentAnalysis';
import ReviewValidation from './pages/ReviewValidation';
import FinancialProfile from './pages/FinancialProfile';
import ProcessingResult from './pages/ProcessingResult';
import ErrorBoundary from './components/ErrorBoundary';

import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';

function App() {
  return (
    <Router>
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="documents" element={<Documents />} />
              <Route path="upload" element={<UploadDocuments />} />
              <Route path="upload/result" element={<ProcessingResult />} />
              <Route path="documents/analysis/:id" element={<DocumentAnalysis />} />
              <Route path="validation" element={<ReviewValidation />} />
              <Route path="profile/:id" element={<FinancialProfile />} />
            </Route>
          </Route>
        </Routes>
      </ErrorBoundary>
    </Router>
  );
}

export default App;
