import { useEffect, useRef, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { Agentation } from 'agentation';
import Sidebar from './components/Sidebar.jsx';
import { Toast } from './components/Modals.jsx';
import ClientEntry from './pages/ClientEntry.jsx';
import ClientMaster from './pages/ClientMaster.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FeesPending from './pages/FeesPending.jsx';
import NewWorkEntry from './pages/NewWorkEntry.jsx';
import StaffMaster from './pages/StaffMaster.jsx';
import {
  completeWorkApi, createClientApi, createStaffApi, createWorkApi, fetchBootstrap, recordReceiptApi, toggleChecklistApi,
} from './services/api.js';

const EMPTY_MODES = {
  'Bank Transfer (NEFT / IMPS)': 0,
  UPI: 0,
  'Bank (Cheque / DD)': 0,
  Cash: 0,
};

export default function App() {
  const [work, setWork] = useState([]);
  const [fees, setFees] = useState([]);
  const [modes, setModes] = useState(EMPTY_MODES);
  const [completed, setCompleted] = useState(0);
  const [staffList, setStaffList] = useState([]);
  const [clientsList, setClientsList] = useState([]);
  const [nextRefNum, setNextRefNum] = useState(1);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const navigate = useNavigate();

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    let active = true;
    fetchBootstrap()
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.work)) setWork(data.work);
        if (Array.isArray(data.fees)) setFees(data.fees);
        if (data.modes) setModes(data.modes);
        if (typeof data.completed === 'number') setCompleted(data.completed);
        if (Array.isArray(data.staffList)) setStaffList(data.staffList);
        if (Array.isArray(data.clientsList)) setClientsList(data.clientsList);
        if (typeof data.nextRefNum === 'number') setNextRefNum(data.nextRefNum);
      })
      .catch(() => {
        if (active) showToast('Could not connect to backend server.');
      });
    return () => { active = false; };
  }, []);

  const nextRefLabel = `BVC/26-27/${String(nextRefNum).padStart(4, '0')}`;

  const handleComplete = async (item) => {
    const id = item._id || item.ref;
    try {
      const res = await completeWorkApi(id);
      setWork((ws) => ws.filter((w) => (w._id ? w._id !== id : w.ref !== id)));
      if (typeof res?.completed === 'number') setCompleted(res.completed);
      else setCompleted((c) => c + 1);
      showToast('Work marked Completed and moved to Completed list.');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to mark work completed.');
    }
  };

  const handleToggleChecklist = async (item, index, done) => {
    const id = item._id || item.ref;
    try {
      const res = await toggleChecklistApi(id, index, done);
      if (res?.work) {
        setWork((ws) => ws.map((w) => ((w._id ? w._id === id : w.ref === id) ? res.work : w)));
      }
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to update checklist step.');
    }
  };

  const handleAddClient = async (client) => {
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
  };

  const handleAddStaff = async ({ name, role }) => {
    const clean = name.trim();
    if (!clean) return;
    try {
      const created = await createStaffApi({ name: clean, role: (role || '').trim() });
      setStaffList((list) => [...list, created]);
      showToast(`${created.label} added.`);
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to add staff.');
    }
  };

  const handleReceipt = async (ref, amount, modeValue) => {
    try {
      const res = await recordReceiptApi(ref, amount, modeValue);
      if (Array.isArray(res?.fees)) setFees(res.fees);
      if (res?.modes) setModes(res.modes);
      showToast('Fee receipt recorded and balance updated.');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to record receipt.');
    }
  };

  const handleAddWork = async ({ client, jobType, status, description, staffLabel, dueDate, fee, repeat, checklist }) => {
    try {
      const res = await createWorkApi({ client, jobType, status, description, staffLabel, dueDate, fee, repeat, checklist });
      setWork((ws) => [...ws, res.work]);
      if (res.fee) setFees((fs) => [...fs, res.fee]);
      if (typeof res.nextRefNum === 'number') setNextRefNum(res.nextRefNum);
      showToast(`Work ${res.work.ref} for ${client} saved to Pending.`);
      navigate('/');
    } catch (err) {
      showToast(err?.response?.data?.error || 'Failed to save work entry.');
    }
  };

  const handleExport = () => {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      'BVC & Co. — Work & Fee Tracker (FY 2026-27)',
      '',
      'Pending Work',
      'Ref No,Client,Job,Details,Due,Assigned,Status',
      ...work.map((w) => [w.ref, w.client, w.job, w.sub, w.dueLabel, w.staffLabel, w.status].map(esc).join(',')),
      '',
      'Fees Pending',
      'Ref No,Client,Billed,Received,Balance',
      ...fees.map((f) => [f.ref, f.client, f.billed, f.received, f.billed - f.received].map(esc).join(',')),
      '',
      'Fees Received This Month by Mode',
      'Mode,Amount',
      ...Object.entries(modes).map(([k, v]) => [k, v].map(esc).join(',')),
    ];
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BVC_Work_Fee_Tracker_Dec2026.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Excel report exported for all pending work and fee lists.');
  };

  return (
    <>
      <div className="layout">
        <Sidebar onExport={handleExport} />
        <div className="content">
          <Routes>
            <Route
              path="/"
              element={(
                <Dashboard
                  work={work} fees={fees} modes={modes} completed={completed} staffList={staffList} clientsList={clientsList}
                  onCompleteWork={handleComplete} onToggleChecklist={handleToggleChecklist}
                />
              )}
            />
            <Route path="/clients" element={<ClientMaster clientsList={clientsList} work={work} fees={fees} />} />
            <Route path="/client-entry" element={<ClientEntry nextRef={nextRefLabel} clientsList={clientsList} onSave={handleAddClient} />} />
            <Route path="/new-work" element={<NewWorkEntry staffList={staffList} clientsList={clientsList} onSave={handleAddWork} />} />
            <Route path="/fees" element={<FeesPending fees={fees} work={work} onRecordReceipt={handleReceipt} />} />
            <Route path="/staff" element={<StaffMaster staffList={staffList} work={work} onAddStaff={handleAddStaff} />} />
          </Routes>
        </div>
      </div>
      {import.meta.env.DEV && <Agentation appName="BVC Work & Fee Tracker" />}
      <Toast text={toast} />
    </>
  );
}
