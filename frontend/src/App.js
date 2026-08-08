import React, { useState, useEffect } from 'react';
import './App.css';
import { 
  ShieldCheck, 
  Users, 
  BrainCircuit, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  BarChart3, 
  UserCheck, 
  Layers, 
  RefreshCw,
  UploadCloud,
  Briefcase,
  Lock,
  LogOut,
  PlusCircle,
  Database
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

function App() {
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState('');
  const [currentEmail, setCurrentEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [role, setRole] = useState('candidate'); // 'candidate', 'hr', 'interviewer', 'admin', 'ai'
  const [loginHistory, setLoginHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fairhire_login_history') || '{}');
    } catch { return {}; }
  });
  const [previousLogin, setPreviousLogin] = useState(null);
  
  // Data State
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Resolution Modal State
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [resolveDecision, setResolveDecision] = useState('Hired');
  const [resolveReason, setResolveReason] = useState('');
  const [viewRationaleCandidate, setViewRationaleCandidate] = useState(null);
  
  // Interviewer Evaluation Form State
  const [selectedCandForEval, setSelectedCandForEval] = useState('');
  const [humanDecision, setHumanDecision] = useState('Hired');
  const [humanNotes, setHumanNotes] = useState('');
  const [humanScore, setHumanScore] = useState(0);

  // Resume Upload State
  const [cvFile, setCvFile] = useState(null);
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [domainScore, setDomainScore] = useState(50);
  const [selectedJobId, setSelectedJobId] = useState('');

  // HR Job Creation State
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDept, setNewJobDept] = useState('');
  const [newJobLoc, setNewJobLoc] = useState('');
  const [newJobReq, setNewJobReq] = useState('');
  const [editingJob, setEditingJob] = useState(null);
  const [editReq, setEditReq] = useState('');

  useEffect(() => {
    if (isLoggedIn) {
      fetchData();
    }
  }, [isLoggedIn]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [candRes, jobsRes, analyticsRes] = await Promise.all([
        fetch(`${API_BASE}/candidates`),
        fetch(`${API_BASE}/jobs`),
        fetch(`${API_BASE}/fairness/analytics`)
      ]);
      
      const cData = await candRes.json();
      const jData = await jobsRes.json();
      const aData = await analyticsRes.json();
      
      setCandidates(cData);
      setJobs(jData);
      setAnalytics(aData);
      
      if (jData.length > 0) {
        setSelectedJobId(prev => prev || jData[0].id);
      }
    } catch (err) {
      console.error("Failed to connect to backend API:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');

    // Validate name
    if (!currentUser.trim()) {
      setLoginError('Please enter your name.');
      return;
    }

    // Validate email: must contain "@gmail.com"
    if (!currentEmail.includes('@gmail.com')) {
      setLoginError('Invalid email! Must be a valid @gmail.com address.');
      return;
    }

    // Validate password: must be exactly 4 digits
    if (!/^\d{4}$/.test(currentPassword)) {
      setLoginError('Password must be exactly 4 digits (e.g., 1234).');
      return;
    }

    // Save login record to localStorage
    const now = new Date().toLocaleString();
    const roleLabels = { candidate: 'Candidate', hr: 'HR Manager', interviewer: 'Interview Board', admin: 'Administrator', ai: 'AI Analyzer' };
    const updatedHistory = { ...loginHistory };
    updatedHistory[currentUser.trim().toLowerCase()] = {
      name: currentUser.trim(),
      role: roleLabels[role] || role,
      time: now
    };
    setLoginHistory(updatedHistory);
    localStorage.setItem('fairhire_login_history', JSON.stringify(updatedHistory));

    setIsLoggedIn(true);
  };

  // Check for previous login when name changes
  const handleNameChange = (name) => {
    setCurrentUser(name);
    const key = name.trim().toLowerCase();
    if (key && loginHistory[key]) {
      setPreviousLogin(loginHistory[key]);
    } else {
      setPreviousLogin(null);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser('');
    setCurrentEmail('');
    setCurrentPassword('');
    setLoginError('');
    setPreviousLogin(null);
  };

  const handleClearData = async () => {
    if(window.confirm("Are you sure you want to clear all jobs and candidates?")) {
      await fetch(`${API_BASE}/seed`, { method: 'POST' });
      fetchData();
    }
  };

  const handleRetrainModel = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/retrain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_role: "Administrator" })
      });
      if (res.ok) {
        alert("AI Model Retraining Triggered Successfully!");
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newJobTitle,
          department: newJobDept,
          location: newJobLoc,
          requirements: newJobReq
        })
      });
      if (res.ok) {
        setNewJobTitle('');
        setNewJobDept('');
        setNewJobLoc('');
        setNewJobReq('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleJob = async (jobId, newActive) => {
    try {
      const res = await fetch(`${API_BASE}/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: newActive })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateJobReq = async (jobId) => {
    try {
      const res = await fetch(`${API_BASE}/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requirements: editReq })
      });
      if (res.ok) {
        setEditingJob(null);
        setEditReq('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleParseCV = async (e) => {
    e.preventDefault();
    if (!cvFile || !candName.trim()) return;

    const formData = new FormData();
    formData.append('name', candName);
    formData.append('email', candEmail || `${candName.toLowerCase().replace(/\s+/g, '')}@example.com`);
    formData.append('domain_score', parseFloat(domainScore));
    formData.append('job_id', selectedJobId);
    formData.append('file', cvFile);

    try {
      const res = await fetch(`${API_BASE}/candidates/upload-cv`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        setCvFile(null);
        // Reset file input value if needed (handled by state)
        document.getElementById('cv-file-input').value = '';
        setCandName('');
        setCandEmail('');
        alert("Application submitted successfully!");
        fetchData();
      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.error}`);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to submit application.");
    }
  };

  const handleSubmitEvaluation = async (e) => {
    e.preventDefault();
    if (!selectedCandForEval) return;

    try {
      const res = await fetch(`${API_BASE}/interviews/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_id: selectedCandForEval,
          human_decision: humanDecision,
          notes: humanNotes,
          evaluator: currentUser,
          human_score: humanScore
        })
      });
      if (res.ok) {
        setHumanNotes('');
        setHumanScore(0);
        setSelectedCandForEval('');
        alert("Evaluation submitted!");
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFinalizeResolution = async () => {
    if (!selectedCandidate) return;

    try {
      const res = await fetch(`${API_BASE}/decisions/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_id: selectedCandidate.id,
          final_decision: resolveDecision,
          reason: resolveReason || 'Consensus reached during HR Bias Committee review.'
        })
      });
      if (res.ok) {
        setSelectedCandidate(null);
        setResolveReason('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const metrics = analytics?.metrics || {
    agreement_rate: 0,
    true_positive_count: 0,
    flagged_bias_cases: 0,
    fairness_score: 100
  };

  const matrix = analytics?.confusion_matrix || {
    "Hired": { "Hired": 0, "Pending": 0, "Not-Hired": 0 },
    "Pending": { "Hired": 0, "Pending": 0, "Not-Hired": 0 },
    "Not-Hired": { "Hired": 0, "Pending": 0, "Not-Hired": 0 }
  };

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="brand-icon login-icon">
            <ShieldCheck size={32} />
          </div>
          <h2 className="login-title">FairHire+</h2>
          <p className="login-subtitle">Bias-Conscious AI Recruitment System</p>
          
          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                className="form-input" 
                type="text" 
                required 
                placeholder="Enter your full name"
                value={currentUser}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            {previousLogin && (
              <div style={{background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.5rem'}}>
                <div style={{fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600, marginBottom: '4px'}}>Welcome back!</div>
                <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                  Last login as <strong style={{color: 'white'}}>{previousLogin.role}</strong> on <strong style={{color: 'white'}}>{previousLogin.time}</strong>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Gmail Address</label>
              <input 
                className="form-input" 
                type="email" 
                required 
                placeholder="yourname@gmail.com"
                value={currentEmail}
                onChange={(e) => setCurrentEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password (4-digit PIN)</label>
              <input 
                className="form-input" 
                type="password" 
                required 
                maxLength={4}
                placeholder="Enter 4-digit PIN"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Select Role</label>
              <select 
                className="form-select" 
                value={role} 
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="candidate">Candidate</option>
                <option value="hr">HR Manager</option>
                <option value="interviewer">Interview Board Member</option>
                <option value="admin">Administrator</option>
                <option value="ai">AI Analyzer (Background View)</option>
              </select>
            </div>

            {loginError && (
              <div style={{background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '8px', padding: '0.65rem', color: '#ef4444', fontSize: '0.8rem', textAlign: 'center'}}>
                <AlertTriangle size={14} style={{verticalAlign: 'middle', marginRight: '6px'}} />
                {loginError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{width: '100%', marginTop: '1rem'}}>
              <Lock size={16} /> Secure Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={22} />
          </div>
          <div>
            <div className="brand-title">FairHire+</div>
            <div className="brand-tagline">Logged in as {currentUser} ({role.toUpperCase()})</div>
          </div>
        </div>

        {/* Role Display */}
        <div className="role-switcher">
           <span className="role-btn active" style={{cursor: 'default'}}>
             {role === 'hr' && <><BarChart3 size={16}/> HR Manager</>}
             {role === 'interviewer' && <><UserCheck size={16}/> Interview Board</>}
             {role === 'candidate' && <><Briefcase size={16}/> Candidate Portal</>}
             {role === 'admin' && <><Layers size={16}/> Administrator</>}
             {role === 'ai' && <><BrainCircuit size={16}/> AI Analyzer</>}
           </span>
        </div>

        <div style={{display: 'flex', gap: '1rem'}}>
          {(role === 'hr' || role === 'admin') && (
            <button className="btn btn-secondary" onClick={handleClearData} title="Clear All Data">
              <RefreshCw size={14} /> Clear Data
            </button>
          )}
          <button className="btn btn-danger-outline" onClick={handleLogout}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="main-content">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            <RefreshCw size={32} className="spin" style={{ marginBottom: '1rem' }} />
            <p>Loading FairHire+ Fairness Engine...</p>
          </div>
        ) : (
          <>
            {/* HR MANAGER ANALYTICS VIEW */}
            {role === 'hr' && (
              <>
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-header">
                      <span className="stat-label">Total Candidates</span>
                      <Users size={18} className="stat-icon" />
                    </div>
                    <div className="stat-value">{analytics?.total_candidates || 0}</div>
                    <div className="stat-subtext">Active Recruitment Pipeline</div>
                  </div>

                  <div className="stat-card success">
                    <div className="stat-header">
                      <span className="stat-label">Human-AI Agreement</span>
                      <ShieldCheck size={18} className="stat-icon" />
                    </div>
                    <div className="stat-value">{metrics.agreement_rate}%</div>
                    <div className="stat-subtext">Consensus across decisions</div>
                  </div>

                  <div className="stat-card accent">
                    <div className="stat-header">
                      <span className="stat-label">True Positives (Cleared)</span>
                      <CheckCircle2 size={18} className="stat-icon" />
                    </div>
                    <div className="stat-value">{metrics.true_positive_count}</div>
                    <div className="stat-subtext">Dual-Validated Selections</div>
                  </div>

                  <div className="stat-card warning">
                    <div className="stat-header">
                      <span className="stat-label">Flagged Bias Cases</span>
                      <AlertTriangle size={18} className="stat-icon" />
                    </div>
                    <div className="stat-value">{metrics.flagged_bias_cases}</div>
                    <div className="stat-subtext">Set for HR Re-evaluation</div>
                  </div>

                  <div className="stat-card success">
                    <div className="stat-header">
                      <span className="stat-label">Fairness Score Index</span>
                      <BrainCircuit size={18} className="stat-icon" />
                    </div>
                    <div className="stat-value">{metrics.fairness_score}/100</div>
                    <div className="stat-subtext">Disparate Parity Index</div>
                  </div>
                </div>

                <div className="dashboard-grid">
                  {/* Confusion Matrix Visualization */}
                  <div className="panel-card">
                    <div className="panel-title">
                      <BarChart3 size={20} color="var(--primary)" />
                      Human vs AI Confusion Matrix
                    </div>
                    <div className="panel-subtitle">
                      Reference: Human Interview Board | Prediction: AI Analyzer Model
                    </div>

                    <div className="matrix-wrapper">
                      <table className="matrix-table">
                        <thead>
                          <tr>
                            <th></th>
                            <th></th>
                            <th colSpan="3" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
                              AI Analyzer Prediction
                            </th>
                          </tr>
                          <tr>
                            <th></th>
                            <th></th>
                            <th>Hired</th>
                            <th>Pending</th>
                            <th>Not-Hired</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <th rowSpan="3" className="matrix-axis-label">Human Board Decision</th>
                            <th style={{ textAlign: 'right', fontSize: '0.75rem', paddingRight: '6px' }}>Hired</th>
                            <td className="matrix-cell cell-tp">
                              {matrix["Hired"]["Hired"]}
                              <span className="cell-sublabel">True Positives</span>
                            </td>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Hired"]["Pending"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Hired"]["Not-Hired"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                          </tr>
                          <tr>
                            <th style={{ textAlign: 'right', fontSize: '0.75rem', paddingRight: '6px' }}>Pending</th>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Pending"]["Hired"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                            <td className="matrix-cell cell-tn">
                              {matrix["Pending"]["Pending"]}
                              <span className="cell-sublabel">Neutral</span>
                            </td>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Pending"]["Not-Hired"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                          </tr>
                          <tr>
                            <th style={{ textAlign: 'right', fontSize: '0.75rem', paddingRight: '6px' }}>Not-Hired</th>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Not-Hired"]["Hired"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                            <td className="matrix-cell cell-discrepancy">
                              {matrix["Not-Hired"]["Pending"]}
                              <span className="cell-sublabel">Discrepancy</span>
                            </td>
                            <td className="matrix-cell cell-tn">
                              {matrix["Not-Hired"]["Not-Hired"]}
                              <span className="cell-sublabel">True Negatives</span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Job Posting Module */}
                  <div className="panel-card">
                    <div className="panel-title">
                      <PlusCircle size={20} color="var(--success)" />
                      Job Posting & Portal Management
                    </div>
                    <div className="panel-subtitle">
                      Create and manage job listings
                    </div>

                    <form onSubmit={handleCreateJob}>
                      <div className="form-group">
                        <label className="form-label">Job Title</label>
                        <input className="form-input" type="text" value={newJobTitle} onChange={(e) => setNewJobTitle(e.target.value)} required />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Department</label>
                          <input className="form-input" type="text" value={newJobDept} onChange={(e) => setNewJobDept(e.target.value)} required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Location</label>
                          <input className="form-input" type="text" value={newJobLoc} onChange={(e) => setNewJobLoc(e.target.value)} required />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Requirements</label>
                        <textarea className="form-textarea" rows="2" value={newJobReq} onChange={(e) => setNewJobReq(e.target.value)} required />
                      </div>
                      <button type="submit" className="btn" style={{ width: '100%', background: 'var(--success)' }}>
                        <Briefcase size={16} /> Post New Job
                      </button>
                    </form>

                    {/* Existing Jobs List */}
                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-sub)', marginBottom: '0.75rem' }}>Existing Job Posts</div>
                      {jobs.map(job => (
                        <div key={job.id} style={{
                          background: job.active !== false ? 'var(--bg-dark)' : 'rgba(239, 68, 68, 0.08)',
                          border: `1px solid ${job.active !== false ? 'var(--border-color)' : 'rgba(239, 68, 68, 0.3)'}`,
                          borderRadius: '8px',
                          padding: '0.75rem',
                          marginBottom: '0.5rem',
                          opacity: job.active !== false ? 1 : 0.6
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                            <strong style={{ color: 'white', fontSize: '0.85rem' }}>{job.title}</strong>
                            <span className={`badge ${job.active !== false ? 'badge-success' : 'badge-danger'}`} style={{fontSize: '0.65rem'}}>
                              {job.active !== false ? 'Active' : 'Deleted'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
                            {job.requirements}
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                            {job.active !== false ? (
                              <button className="btn btn-danger-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                                onClick={() => handleToggleJob(job.id, false)}>
                                <XCircle size={12} /> Delete Post
                              </button>
                            ) : (
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem', background: 'var(--success)' }}
                                onClick={() => handleToggleJob(job.id, true)}>
                                <RefreshCw size={12} /> Undo Delete
                              </button>
                            )}
                            <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}
                              onClick={() => { setEditingJob(job); setEditReq(job.requirements); }}>
                              <FileText size={12} /> Edit Requirements
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Candidate Decision Table */}
                <div className="panel-card">
                  <div className="panel-title">
                    <FileText size={20} color="var(--primary)" />
                    Side-by-Side Candidate Evaluation
                  </div>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Candidate</th>
                          <th>Human Decision</th>
                          <th>AI Prediction</th>
                          <th>Policy Classification</th>
                          <th>Recruitment Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map((cand) => (
                          <tr key={cand.id}>
                            <td>
                              <strong style={{ color: 'white' }}>{cand.name}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{cand.skills_count} skills</div>
                            </td>
                            <td>
                              <span className={`badge ${cand.human_decision === 'Hired' ? 'badge-success' : cand.human_decision === 'Not-Hired' ? 'badge-danger' : 'badge-warning'}`}>
                                {cand.human_decision}
                              </span>
                            </td>
                            <td>
                              <span className={`badge ${cand.ai_prediction === 'Hired' ? 'badge-success' : cand.ai_prediction === 'Not-Hired' ? 'badge-danger' : 'badge-warning'}`}>
                                {cand.ai_prediction}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, fontSize: '0.8rem', color: cand.classification_type === 'True Positive' ? '#34d399' : cand.classification_type === 'True Negative' ? '#60a5fa' : '#fbbf24' }}>
                                {cand.classification_type}
                              </div>
                            </td>
                            <td>
                              {cand.flagged_for_review ? (
                                <span className="badge badge-warning">
                                  <AlertTriangle size={12} /> {cand.status}
                                </span>
                              ) : cand.classification_type === 'True Positive' ? (
                                <span className="badge badge-success">
                                  <CheckCircle2 size={12} /> {cand.status}
                                </span>
                              ) : (
                                <span className="badge badge-info">
                                  <XCircle size={12} /> {cand.status}
                                </span>
                              )}
                            </td>
                            <td>
                              {cand.flagged_for_review ? (
                                <button 
                                  className="btn btn-warning" 
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem' }}
                                  onClick={() => {
                                    setSelectedCandidate(cand);
                                    setResolveDecision('Hired');
                                  }}
                                >
                                  Resolve Case
                                </button>
                              ) : cand.hr_override_reason ? (
                                <button 
                                  className="btn btn-secondary" 
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', borderColor: 'var(--primary)', color: 'var(--primary)' }}
                                  onClick={() => setViewRationaleCandidate(cand)}
                                >
                                  View Rationale
                                </button>
                              ) : (
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Validated</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* CANDIDATE PORTAL */}
            {role === 'candidate' && (
              <>
                <div className="dashboard-grid">
                  <div className="panel-card">
                    <div className="panel-title">
                      <Briefcase size={20} color="var(--primary)" />
                      Open Job Listings
                    </div>
                    <div className="panel-subtitle">Available opportunities matching your profile</div>
                    <div className="job-list">
                      {jobs.map(job => (
                        <div key={job.id} className="job-card" style={{
                          opacity: job.active !== false ? 1 : 0.35,
                          filter: job.active !== false ? 'none' : 'blur(1.5px)',
                          pointerEvents: job.active !== false ? 'auto' : 'none',
                          position: 'relative'
                        }}>
                          <h3>{job.title}</h3>
                          <div className="job-details">
                            <span className="badge badge-info">{job.department}</span>
                            <span className="badge badge-warning">{job.location}</span>
                            {job.active === false && <span className="badge badge-danger">Closed</span>}
                          </div>
                          <p className="job-reqs">{job.requirements}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="panel-card">
                    <div className="panel-title">
                      <UploadCloud size={20} color="var(--accent)" />
                      Apply & Upload Resume
                    </div>
                    <div className="panel-subtitle">Submit your unstructured CV for AI analysis</div>
                    <form onSubmit={handleParseCV}>
                      <div className="form-group">
                        <label className="form-label">Select Job</label>
                        <select className="form-select" value={selectedJobId} onChange={e => setSelectedJobId(e.target.value)} required>
                          <option value="">-- Choose Job --</option>
                          {jobs.map(j => (
                            <option key={j.id} value={j.id} disabled={j.active === false}>
                              {j.title}{j.active === false ? ' (Closed)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                          <label className="form-label">Full Name</label>
                          <input className="form-input" type="text" value={candName} onChange={(e) => setCandName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Email</label>
                          <input className="form-input" type="email" value={candEmail} onChange={(e) => setCandEmail(e.target.value)} required />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Upload Resume (PDF)</label>
                        <input id="cv-file-input" className="form-input" type="file" accept=".pdf" onChange={(e) => setCvFile(e.target.files[0])} required style={{padding: '0.5rem'}} />
                      </div>
                      <button type="submit" className="btn" style={{ width: '100%', background: 'var(--accent)' }}>
                        <UploadCloud size={16} /> Submit Application
                      </button>
                    </form>
                  </div>
                </div>

                <div className="panel-card" style={{ marginTop: '2rem' }}>
                  <div className="panel-title">
                    <Layers size={20} color="var(--primary)" />
                    Application Tracker
                  </div>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Candidate Name</th>
                          <th>AI Prediction</th>
                          <th>Interview Board Decision</th>
                          <th>Validation Policy Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map((c) => (
                          <tr key={c.id}>
                            <td><strong>{c.name}</strong></td>
                            <td><span className="badge badge-info">{c.ai_prediction}</span></td>
                            <td><span className="badge badge-info">{c.human_decision}</span></td>
                            <td>
                              <span className={`badge ${c.classification_type === 'True Positive' ? 'badge-success' : c.classification_type === 'True Negative' ? 'badge-danger' : 'badge-warning'}`}>
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* INTERVIEW BOARD */}
            {role === 'interviewer' && (
              <div className="panel-card" style={{ maxWidth: '700px', margin: '0 auto' }}>
                <div className="panel-title">
                  <UserCheck size={22} color="var(--primary)" />
                  Interview Board Assessment Portal
                </div>
                <div className="panel-subtitle">Evaluate shortlisted candidates</div>
                <form onSubmit={handleSubmitEvaluation}>
                  <div className="form-group">
                    <label className="form-label">Select Candidate</label>
                    <select className="form-select" value={selectedCandForEval} onChange={(e) => setSelectedCandForEval(e.target.value)} required>
                      <option value="">-- Choose Candidate --</option>
                      {candidates.map((c) => (
                        <option key={c.id} value={c.id}>{c.name} - Status: {c.human_decision}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interview Board Verdict</label>
                    <select className="form-select" value={humanDecision} onChange={(e) => setHumanDecision(e.target.value)}>
                      <option value="Hired">Hired (Recommended for Selection)</option>
                      <option value="Pending">Pending (Requires Review)</option>
                      <option value="Not-Hired">Not-Hired (Does Not Meet Standard)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interview Score (0-100)</label>
                    <input className="form-input" type="number" min="0" max="100" value={humanScore} onChange={(e) => setHumanScore(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Evaluation Notes</label>
                    <textarea className="form-textarea" rows="4" value={humanNotes} onChange={(e) => setHumanNotes(e.target.value)} required />
                  </div>
                  <button type="submit" className="btn" style={{ width: '100%' }}>
                    <CheckCircle2 size={16} /> Submit Interview Evaluation
                  </button>
                </form>
              </div>
            )}

            {/* ADMINISTRATOR PORTAL */}
            {role === 'admin' && (
              <>
                <div className="dashboard-grid">
                  <div className="panel-card">
                    <div className="panel-title">
                      <Database size={20} color="var(--danger)" />
                      AI Model Retraining Pipeline
                    </div>
                    <div className="panel-subtitle">
                      Periodically retrain the AI analyzer using audited True Positives/Negatives to improve fairness and accuracy.
                    </div>
                    <div style={{background: 'var(--bg-dark)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem'}}>
                      <p style={{fontSize: '0.85rem', color: 'var(--text-sub)'}}>Current Model Version: v1.0.3-stable</p>
                      <p style={{fontSize: '0.85rem', color: 'var(--text-sub)'}}>Last Retrained: {new Date().toLocaleDateString()}</p>
                    </div>
                    <button className="btn btn-warning" style={{width: '100%'}} onClick={handleRetrainModel}>
                      <RefreshCw size={16} /> Trigger Model Retraining Pipeline
                    </button>
                  </div>

                  <div className="panel-card">
                    <div className="panel-title">
                      <Users size={20} color="var(--primary)" />
                      User & Role Management (Mock)
                    </div>
                    <div className="panel-subtitle">Manage system access</div>
                    <div className="table-container">
                      <table className="custom-table">
                        <thead>
                          <tr><th>User</th><th>Role</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                          <tr><td>Nabanita</td><td>Admin</td><td><span className="badge badge-success">Active</span></td></tr>
                          <tr><td>Soham</td><td>HR Manager</td><td><span className="badge badge-success">Active</span></td></tr>
                          <tr><td>Interviewer Alpha</td><td>Interview Board</td><td><span className="badge badge-success">Active</span></td></tr>
                          <tr><td>FairHire+ Analyzer</td><td>AI Background Agent</td><td><span className="badge badge-success">Active</span></td></tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="panel-card" style={{ marginTop: '2rem' }}>
                  <div className="panel-title">
                    <Layers size={22} color="var(--primary)" />
                    System Audit Trail Log
                  </div>
                  <div className="audit-list">
                    {analytics?.audit_logs?.map((log) => (
                      <div key={log.id} className="audit-item">
                        <div>
                          <div className="audit-action">{log.action} <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({log.user_role})</span></div>
                          <div className="audit-details">{log.details}</div>
                        </div>
                        <div className="audit-time">{log.timestamp}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* AI ANALYZER VIEW */}
            {role === 'ai' && (
              <>
                <div className="dashboard-grid">
                  <div className="panel-card" style={{ textAlign: 'center' }}>
                    <BrainCircuit size={48} color="var(--accent)" style={{margin: '0 auto 1rem'}} />
                    <h2 style={{fontSize: '1.25rem', marginBottom: '0.5rem'}}>AI Telemetry & Diagnostics</h2>
                    <p style={{color: 'var(--text-muted)', fontSize: '0.85rem'}}>
                      Real-time monitoring of machine learning inferences.
                    </p>
                    <div style={{marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap'}}>
                      <div className="stat-card" style={{minWidth: '150px', background: 'var(--bg-dark)'}}>
                        <div className="stat-label">Profiles Parsed</div>
                        <div className="stat-value" style={{fontSize: '1.5rem'}}>{candidates.length}</div>
                      </div>
                      <div className="stat-card" style={{minWidth: '150px', background: 'var(--bg-dark)'}}>
                        <div className="stat-label">Avg. Confidence</div>
                        <div className="stat-value" style={{fontSize: '1.5rem'}}>
                          {candidates.length > 0 
                            ? (candidates.reduce((acc, curr) => acc + (curr.ai_confidence || 0), 0) / candidates.length).toFixed(1) + '%' 
                            : '0%'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="panel-card" style={{ marginTop: '2rem' }}>
                  <div className="panel-title">
                    <Database size={20} color="var(--accent)" />
                    Candidate Data Extraction & Prediction Engine
                  </div>
                  <div className="table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Candidate ID</th>
                          <th>Extracted Features</th>
                          <th>Objective Score</th>
                          <th>AI Prediction</th>
                          <th>Confidence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {candidates.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <strong>{c.name}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.id}</div>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                Exp: {c.years_experience} yrs | Edu: {c.education}
                              </div>
                              <div style={{ marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                {c.parsed_skills && c.parsed_skills.map((s, i) => (
                                  <span key={i} style={{background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem'}}>
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{c.objective_skill_score}/100</div>
                            </td>
                            <td>
                              <span className={`badge ${c.ai_prediction === 'Hired' ? 'badge-success' : c.ai_prediction === 'Not-Hired' ? 'badge-danger' : 'badge-warning'}`}>
                                {c.ai_prediction}
                              </span>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: c.ai_confidence > 90 ? 'var(--success)' : c.ai_confidence > 75 ? 'var(--warning)' : 'var(--danger)' }}>
                                {c.ai_confidence}%
                              </div>
                            </td>
                          </tr>
                        ))}
                        {candidates.length === 0 && (
                          <tr><td colSpan="5" style={{textAlign: 'center', color: 'var(--text-muted)'}}>No profiles processed yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

          </>
        )}
      </main>

      {/* RESOLUTION MODAL */}
      {selectedCandidate && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title">Resolve Flagged Bias Case</div>
              <button className="close-btn" onClick={() => setSelectedCandidate(null)}>✕</button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-sub)', marginBottom: '1rem' }}>
              Candidate: <strong>{selectedCandidate.name}</strong><br />
              Human Decision: <strong style={{ color: '#fbbf24' }}>{selectedCandidate.human_decision}</strong> | AI Prediction: <strong style={{ color: '#fbbf24' }}>{selectedCandidate.ai_prediction}</strong><br />
              Discrepancy: <em>{selectedCandidate.classification_type}</em>
            </p>
            <div className="form-group">
              <label className="form-label">Final Decision Verdict</label>
              <select className="form-select" value={resolveDecision} onChange={(e) => setResolveDecision(e.target.value)}>
                <option value="Hired">Hired (Approve Candidate)</option>
                <option value="Rejected">Rejected (Do Not Hire)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Audit Rationale</label>
              <textarea className="form-textarea" rows="3" value={resolveReason} onChange={(e) => setResolveReason(e.target.value)} required />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedCandidate(null)}>Cancel</button>
              <button className="btn" onClick={handleFinalizeResolution}>Confirm Resolution</button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW RATIONALE MODAL */}
      {viewRationaleCandidate && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title">Past Resolution Rationale</div>
              <button className="close-btn" onClick={() => setViewRationaleCandidate(null)}>✕</button>
            </div>
            <div style={{ marginBottom: '1.5rem', background: 'var(--bg-dark)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <div style={{ marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Candidate:</span>
                <strong style={{ color: 'white', marginLeft: '0.5rem' }}>{viewRationaleCandidate.name}</strong>
              </div>
              <div style={{ marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Final HR Decision:</span>
                <span className={`badge ${viewRationaleCandidate.status.includes('Hired') ? 'badge-success' : 'badge-danger'}`} style={{ marginLeft: '0.5rem' }}>
                  {viewRationaleCandidate.status.replace('Finalized by HR: ', '')}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Your Rationale:</span>
                <p style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', fontSize: '0.9rem', fontStyle: 'italic', borderLeft: '3px solid var(--primary)' }}>
                  "{viewRationaleCandidate.hr_override_reason}"
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setViewRationaleCandidate(null)}>Close Window</button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT JOB REQUIREMENTS MODAL */}
      {editingJob && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div className="modal-title">Edit Job Requirements</div>
              <button className="close-btn" onClick={() => setEditingJob(null)}>✕</button>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Job: </span>
              <strong style={{ color: 'white' }}>{editingJob.title}</strong>
            </div>
            <div className="form-group">
              <label className="form-label">Updated Requirements</label>
              <textarea className="form-textarea" rows="4" value={editReq} onChange={(e) => setEditReq(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setEditingJob(null)}>Cancel</button>
              <button className="btn" onClick={() => handleUpdateJobReq(editingJob.id)}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
