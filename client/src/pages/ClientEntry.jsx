import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CLIENT_TYPES, GST_SCHEMES, ITR_FORMS } from '../constants/options.js';

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const TAN_RE = /^[A-Z]{4}[0-9]{5}[A-Z]$/;

export default function ClientEntry({ nextRef, clientsList, onSave }) {
  const [name, setName] = useState('');
  const [type, setType] = useState(CLIENT_TYPES[0]);
  const [contact, setContact] = useState('');
  const [dobOrIncorp, setDobOrIncorp] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const [pan, setPan] = useState('');
  const [gstin, setGstin] = useState('');
  const [tan, setTan] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [cin, setCin] = useState('');

  const [itrForm, setItrForm] = useState(ITR_FORMS[0]);
  const [gstScheme, setGstScheme] = useState(GST_SCHEMES[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const clean = name.trim();
    const cleanPhone = phone.trim();
    const cleanPan = pan.trim().toUpperCase();
    const cleanGstin = gstin.trim().toUpperCase();
    const cleanTan = tan.trim().toUpperCase();
    const cleanAadhaar = aadhaar.trim();

    if (!clean) return setError('Please enter the client name.');
    if (!/^\d{10}$/.test(cleanPhone)) return setError('Phone number must be 10 digits.');
    if (cleanPan && !PAN_RE.test(cleanPan)) return setError('PAN must be 10 characters (e.g. ABCDE1234F).');
    if (cleanGstin && !GSTIN_RE.test(cleanGstin)) return setError('GSTIN must be 15 characters (e.g. 29ABCDE1234F1Z5).');
    if (cleanTan && !TAN_RE.test(cleanTan)) return setError('TAN must be 10 characters (e.g. BLRA12345B).');
    if (cleanAadhaar && !/^\d{12}$/.test(cleanAadhaar)) return setError('Aadhaar must be 12 digits.');
    if (clientsList.some((c) => c.name.toLowerCase() === clean.toLowerCase())) {
      return setError('This client already exists in Client Master.');
    }

    onSave({
      name: clean,
      type,
      contact: contact.trim(),
      dobOrIncorp,
      phone: cleanPhone,
      email: email.trim(),
      address: address.trim(),
      pan: cleanPan,
      gstin: cleanGstin,
      tan: cleanTan,
      aadhaar: cleanAadhaar,
      cin: cin.trim().toUpperCase(),
      itrForm,
      gstScheme,
      notes: notes.trim(),
    });
  };

  return (
    <>
      <div className="entry-topbar">
        <div className="entry-topbar-inner">
          <div className="entry-head-left">
            <Link to="/" className="btn btn-low">
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              Back to Dashboard
            </Link>
            <div>
              <h1>Client Entry</h1>
              <p>BVC &amp; Co., Chartered Accountants • Udupi</p>
            </div>
          </div>
          <div className="auto-ref">
            <span style={{ fontSize: 12, fontWeight: 700 }}>Auto Ref No:</span>
            <span className="mono tabular" style={{ fontWeight: 700 }}>{nextRef}</span>
          </div>
        </div>
      </div>

      <main className="entry-page">
        <form className="entry-form" onSubmit={submit}>
          <section className="form-section">
            <header className="form-section-head">
              <div>
                <h2>1. Basic &amp; Contact Details</h2>
                <p>Legal name and contact details used for ITR / GST portal OTPs and notices.</p>
              </div>
            </header>
            <div className="grid2">
              <div className="field span2">
                <label htmlFor="clientName">Client / Legal Name</label>
                <input
                  id="clientName" type="text" value={name} placeholder="e.g. ABC Traders"
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="clientType">Entity Type</label>
                <select id="clientType" value={type} onChange={(e) => setType(e.target.value)}>
                  {CLIENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="clientDob">DOB / Date of Incorporation</label>
                <input
                  id="clientDob" type="date" value={dobOrIncorp} className="tabular"
                  onChange={(e) => setDobOrIncorp(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="clientContact">Contact Person / Signatory</label>
                <input
                  id="clientContact" type="text" value={contact} placeholder="e.g. Ramesh Shetty"
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="clientPhone">Mobile Number (10 digits)</label>
                <input
                  id="clientPhone" type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}"
                  value={phone} placeholder="e.g. 9876543210" className="tabular"
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>
              <div className="field">
                <label htmlFor="clientEmail">Email Address</label>
                <input
                  id="clientEmail" type="email" value={email} placeholder="e.g. abc@example.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="clientAddress">City / Address</label>
                <input
                  id="clientAddress" type="text" value={address} placeholder="e.g. Car Street, Udupi 576101"
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <header className="form-section-head">
              <div>
                <h2>2. Tax &amp; Statutory Identifiers</h2>
                <p>Registrations required for Income Tax, GST, TDS, and ROC filings.</p>
              </div>
            </header>
            <div className="grid3">
              <div className="field">
                <label htmlFor="clientPan">PAN (10 chars)</label>
                <input
                  id="clientPan" type="text" maxLength={10} value={pan}
                  placeholder="e.g. ABCDE1234F" className="mono"
                  onChange={(e) => setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                />
              </div>
              <div className="field">
                <label htmlFor="clientGstin">GSTIN (15 chars)</label>
                <input
                  id="clientGstin" type="text" maxLength={15} value={gstin}
                  placeholder="e.g. 29ABCDE1234F1Z5" className="mono"
                  onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15))}
                />
              </div>
              <div className="field">
                <label htmlFor="clientTan">TAN (for TDS)</label>
                <input
                  id="clientTan" type="text" maxLength={10} value={tan}
                  placeholder="e.g. BLRA12345B" className="mono"
                  onChange={(e) => setTan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                />
              </div>
              <div className="field">
                <label htmlFor="clientAadhaar">Aadhaar (12 digits, Individual)</label>
                <input
                  id="clientAadhaar" type="tel" inputMode="numeric" maxLength={12} value={aadhaar}
                  placeholder="e.g. 123456789012" className="mono tabular"
                  onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                />
              </div>
              <div className="field">
                <label htmlFor="clientCin">CIN / LLPIN (Company / LLP)</label>
                <input
                  id="clientCin" type="text" maxLength={21} value={cin}
                  placeholder="e.g. U12345KA2020PTC123456" className="mono"
                  onChange={(e) => setCin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 21))}
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <header className="form-section-head">
              <div>
                <h2>3. Filing Profile &amp; Notes</h2>
                <p>Default return categories and compliance remarks.</p>
              </div>
            </header>
            <div className="grid2">
              <div className="field">
                <label htmlFor="clientItr">Applicable ITR Form</label>
                <select id="clientItr" value={itrForm} onChange={(e) => setItrForm(e.target.value)}>
                  {ITR_FORMS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="clientGstScheme">GST Filing Scheme</label>
                <select id="clientGstScheme" value={gstScheme} onChange={(e) => setGstScheme(e.target.value)}>
                  {GST_SCHEMES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="field span2">
                <label htmlFor="clientNotes">Compliance / Bank / Portal Notes</label>
                <input
                  id="clientNotes" type="text" value={notes}
                  placeholder="e.g. Audit applicable, Primary bank: SBI Udupi, DSC valid till Mar 2027"
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </section>

          {error && <p className="form-error">{error}</p>}

          <div className="entry-actions">
            <Link to="/" className="btn btn-ghost" style={{ minHeight: 44 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }}>
              <span className="material-symbols-outlined" aria-hidden="true">check</span>
              Save Client Entry
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
