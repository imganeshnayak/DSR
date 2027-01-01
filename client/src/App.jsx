import { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Agentation } from 'agentation';
import Sidebar from './components/Sidebar.jsx';
import TopHeader from './components/TopHeader.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import { Toast } from './components/Modals.jsx';
import ClientEntry from './pages/ClientEntry.jsx';
import ClientMaster from './pages/ClientMaster.jsx';
import CompletedWork from './pages/CompletedWork.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FeesPending from './pages/FeesPending.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Login from './pages/Login.jsx';
import NewWorkEntry from './pages/NewWorkEntry.jsx';
import Register from './pages/Register.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import StaffMaster from './pages/StaffMaster.jsx';
import Transactions from './pages/Transactions.jsx';
import {
  completeWorkApi, createClientApi, createStaffApi, createWorkApi, fetchBootstrap, fetchMeApi, loginApi, recordReceiptApi, registerApi, toggleChecklistApi, updateClientApi, updateDelayReasonApi, updateFeeApi, updateStaffApi,
} from './services/api.js';
import { exportTrackerExcel } from './utils/exportExcel.js';

const EMPTY_MODES = {
  'Bank Transfer (NEFT / IMPS)': 0,
  UPI: 0,
  'Bank (Cheque / DD)': 0,
  Cash: 0,
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [work, setWork] = useState([]);
  const [fees, setFees] = useState([]);
  const [modes, setModes] = useState(EMPTY_MODES);
  const [completed, setCompleted] = useState(0);
  const [staffList, setStaffList] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [nextRefNum, setNextRefNum] = useState(1);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const [busyCount, setBusyCount] = useState(0);
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const toastTimer = useRef(null);
  const navigate = useNavigate();

  const withBusy = async (fn) => {
    setBusyCount((c) => c + 1);
    try {
      return await fn();
    } finally {
      setBusyCount((c) => Math.max(0, c - 1));
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([fetchMeApi(), fetchBootstrap()])
      .then(([meData, data]) => {
        if (!active) return;
        if (meData?.user) setUser(meData.user);
        if (Array.isArray(data.work)) setWork(data.work);
        if (Array.isArray(data.fees)) setFees(data.fees);
        if (data.modes) setModes(data.modes);
        if (typeof data.completed === 'number') setCompleted(data.completed);
        if (Array.isArray(data.staffList)) setStaffList(data.staffList);
        if (Array.isArray(data.clientsList)) setClientsList(data.clientsList);
        if (typeof data.nextRefNum === 'number') setNextRefNum(data.nextRefNum);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 401) {
          localStorage.removeItem('token');
          setToken('');
          setUser(null);
          navigate('/login');
          return;
        }
        showToast('Could not connect to backend server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  const handleLogin = async (credentials) => {
    const data = await loginApi(credentials);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name}.`);
    navigate('/');
  };

  const handleRegister = async (payload) => {
    const data = await registerApi(payload);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    showToast(`Account created for ${data.user.name}.`);
    navigate('/');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setWork([]);
    setFees([]);
    setModes(EMPTY_MODES);
    setCompleted(0);
    setStaffList([]);
    setClientsList([]);
    navigate('/login');
  };

  const nextRefLabel = `BVC/26-27/${String(nextRefNum).padStart(4, '0')}`;

  const handleComplete = async (item, delayReason) => withBusy(async () => {
    const id = item._id || item.ref;
    try {
      const res = await completeWorkApi(id, delayReason);
      setWork((ws) => ws.filter((w) => (w._id ? w._id !== id : w.ref !== id)));
      if (typeof res?.completed === 'number') setCompleted(res.completed);
      else setCompleted((c) => c + 1);
      showToast('Work marked Completed and moved to Completed list.');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to mark work completed.');
    }
  });

  const handleDelayReason = async (item, delayReason) => withBusy(async () => {
    const id = item._id || item.ref;
    try {
      const res = await updateDelayReasonApi(id, delayReason);
      if (res?.work) {
        setWork((ws) => ws.map((w) => ((w._id ? w._id === id : w.ref === id) ? res.work : w)));
      }
      showToast(delayReason ? 'Delay note saved.' : 'Delay note cleared.');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to save delay note.');
    }
  });

  const handleToggleChecklist = async (item, index, done) => withBusy(async () => {
    const id = item._id || item.ref;
    try {
      const res = await toggleChecklistApi(id, index, done);
      if (res?.work) {
        setWork((ws) => ws.map((w) => ((w._id ? w._id === id : w.ref === id) ? res.work : w)));
      }
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to update checklist step.');
    }
  });

  const handleAddClient = async (client) => withBusy(async () => {
    if (!client.name) return;
    try {
      const res = await createClientApi(client);
      const created = res?.client || res;
      setClientsList((list) => [...list, created]);
      if (typeof res?.nextRefNum === 'number') setNextRefNum(res.nextRefNum);
      showToast(`Client ${created.name} (${created.ref || ''}) added to Client List.`);
      navigate('/clients');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to add client.');
    }
  });

  const handleAddStaff = async ({ name, email, password, role }) => withBusy(async () => {
    const clean = name.trim();
    if (!clean) return false;
    try {
      const created = await createStaffApi({
        name: clean,
        email: (email || '').trim(),
        password,
        role: (role || '').trim(),
      });
      setStaffList((list) => [...list, created]);
      showToast(`${created.label} added.`);
      return true;
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to add staff.';
      showToast(msg);
      throw new Error(msg);
    }
  });

  const handleReceipt = async (ref, amount, modeValue, date, utr, split) => withBusy(async () => {
    try {
      const res = await recordReceiptApi(ref, amount, modeValue, date, utr, split);
      if (Array.isArray(res?.fees)) setFees(res.fees);
      if (res?.modes) setModes(res.modes);
      showToast('Fee receipt recorded and balance updated.');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to record receipt.');
    }
  });

  const handleUpdateClient = async (clientItem, payload) => withBusy(async () => {
    const id = clientItem._id || clientItem.ref || clientItem.name;
    try {
      const res = await updateClientApi(id, payload);
      if (res?.client) {
        setClientsList((list) => list.map((c) => ((c._id ? c._id === res.client._id : c.name === clientItem.name) ? res.client : c)));
      }
      showToast('Client updated.');
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to update client.';
      showToast(msg);
      throw new Error(msg);
    }
  });

  const handleUpdateStaff = async (staffItem, payload) => withBusy(async () => {
    const id = staffItem._id || staffItem.key;
    try {
      const res = await updateStaffApi(id, payload);
      if (res?.staff) {
        setStaffList((list) => list.map((s) => ((s._id ? s._id === res.staff._id : s.key === staffItem.key) ? res.staff : s)));
      }
      showToast('Staff updated.');
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to update staff.';
      showToast(msg);
      throw new Error(msg);
    }
  });

  const handleUpdateFee = async (feeItem, payload) => withBusy(async () => {
    const id = feeItem._id || feeItem.ref;
    try {
      const res = await updateFeeApi(id, payload);
      if (res?.fee) {
        setFees((list) => list
          .map((f) => ((f._id ? f._id === res.fee._id : f.ref === feeItem.ref) ? res.fee : f))
          .filter((f) => f.received < f.billed));
      }
      showToast('Fee record updated.');
    } catch (err) {
      const msg = err?.response?.data?.error || 'Failed to update fee record.';
      showToast(msg);
      throw new Error(msg);
    }
  });

  const handleAddWork = async ({ client, jobType, status, description, staffLabel, dueDate, fee, taxAmount, feesAmount, repeat, checklist }) => withBusy(async () => {
    try {
      const res = await createWorkApi({ client, jobType, status, description, staffLabel, dueDate, fee, taxAmount, feesAmount, repeat, checklist });
      setWork((ws) => [...ws, res.work]);
      if (res.fee) setFees((fs) => [...fs, res.fee]);
      if (typeof res.nextRefNum === 'number') setNextRefNum(res.nextRefNum);
      showToast(`Work ${res.work.ref} for ${client} saved to Pending.`);
      navigate('/');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to save work entry.');
    }
  });

  const handleExport = () => {
    exportTrackerExcel({ work, fees, modes, completed, staffList, clientsList });
    showToast('Multi-sheet Excel report exported.');
  };

  if (!token) {
    return (
      <>
        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} />} />
          <Route path="/register" element={<Register onRegister={handleRegister} />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword onResetSuccess={showToast} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        {import.meta.env.DEV && <Agentation appName="BVC Work & Fee Tracker" />}
        <Toast text={toast} />
      </>
    );
  }

  if (token && loading && !user) {
    return (
      <>
        <LoadingScreen
          fullPage
          title="Loading your workspace..."
          subtitle="Connecting to the server and verifying your session."
        />
        <Toast text={toast} />
      </>
    );
  }

  return (
    <>
      {busyCount > 0 && <div className="loading-bar" role="progressbar" aria-label="Saving changes" />}
      <div className="layout">
        <Sidebar user={user} onExport={handleExport} onLogout={handleLogout} />
        <div className="content">
          <TopHeader user={user} searchQuery={searchQuery} onSearchChange={setSearchQuery} />
          {loading ? (
            <LoadingScreen
              title="Loading dashboard data..."
              subtitle="Fetching clients, pending work, and fee records."
            />
          ) : (
            <Routes>
              <Route
                path="/"
                element={(
                  <Dashboard
                    user={user}
                    work={work} fees={fees} modes={modes} completed={completed} staffList={staffList} clientsList={clientsList}
                    searchQuery={searchQuery}
                    onCompleteWork={handleComplete} onToggleChecklist={handleToggleChecklist} onUpdateDelayReason={handleDelayReason}
                  />
                )}
              />
              <Route path="/clients" element={<ClientMaster user={user} clientsList={clientsList} work={work} fees={fees} onUpdateClient={handleUpdateClient} />} />
              <Route path="/completed" element={<CompletedWork />} />
              <Route path="/client-entry" element={<ClientEntry nextRef={nextRefLabel} clientsList={clientsList} onSave={handleAddClient} />} />
              <Route path="/new-work" element={<NewWorkEntry user={user} staffList={staffList} clientsList={clientsList} onSave={handleAddWork} />} />
              <Route path="/fees" element={<FeesPending user={user} fees={fees} work={work} onRecordReceipt={handleReceipt} onUpdateFee={handleUpdateFee} />} />
              <Route
                path="/transactions"
                element={user?.role === 'staff' ? <Navigate to="/" replace /> : <Transactions />}
              />
              <Route
                path="/staff"
                element={user?.role === 'staff' ? <Navigate to="/" replace /> : <StaffMaster user={user} staffList={staffList} work={work} onAddStaff={handleAddStaff} onUpdateStaff={handleUpdateStaff} />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          )}
        </div>
      </div>
      {import.meta.env.DEV && <Agentation appName="BVC Work & Fee Tracker" />}
      <Toast text={toast} />
    </>
  );
}
