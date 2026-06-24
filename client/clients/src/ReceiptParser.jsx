import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function ReceiptParser() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorLog, setErrorLog] = useState(null);
  const [history, setHistory] = useState([]);
  
  // State to track which image is currently being viewed in full screen
  const [activeFullScreenImage, setActiveFullScreenImage] = useState(null);
  const dialogRef = useRef(null);

  // Fetch compiled historical database document arrays including stored images
  const fetchReceiptHistory = async () => {
    try {
      const response = await axios.get('http://localhost:5001/api/receipts/history');
      setHistory(response.data);
    } catch (err) {
      console.error("Failed downloading database repository states:", err);
    }
  };

  // Run database sync once layout mount finishes
  useEffect(() => {
    fetchReceiptHistory();
  }, []);

  // Watch modal state changes to trigger HTML5 Dialog APIs natively
  useEffect(() => {
    if (!dialogRef.current) return;
    if (activeFullScreenImage) {
      dialogRef.current.showModal();
    } else {
      dialogRef.current.close();
    }
  }, [activeFullScreenImage]);

  const handleFileChange = (e) => {
    setFiles(e.target.files);
    setSuccessMsg(null);
    setErrorLog(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) return alert('Select your images first.');

    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('receipts', file);
    });

    setLoading(true);
    setSuccessMsg(null);
    setErrorLog(null);

    try {
      const response = await axios.post('http://localhost:5001/api/receipts/upload-batch', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccessMsg(response.data.message);
      setFiles([]);
      fetchReceiptHistory(); // Instantly update view tracking configurations
    } catch (error) {
      if (error.response) {
        setErrorLog(`Server Error: ${error.response.data.error || 'Upload crashed'}`);
      } else {
        setErrorLog("Network Error: Ensure backend local server port 5001 is active.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '40px auto', fontFamily: 'system-ui, sans-serif', color: '#333', padding: '0 20px' }}>
      <h2>Local Offline Batch Receipt Dashboard (Qwen2.5-VL)</h2>
      <p style={{ color: '#666', marginTop: '-5px' }}>Processing locally via direct visual ingestion + image backup inside MongoDB every 1:00 minute.</p>

      {/* DRAG AND DROP FORM CONTROLLER */}
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '20px', borderRadius: '8px', marginBottom: '40px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <input type="file" accept="image/*" multiple onChange={handleFileChange} style={{ padding: '6px' }} />
          <button type="submit" disabled={loading} style={{ padding: '10px 20px', backgroundColor: loading ? '#cbd5e1' : '#22c55e', color: '#fff', border: 'none', borderRadius: '4px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: '600' }}>
            {loading ? 'Queueing Batch...' : 'Upload to Processing Queue'}
          </button>
        </form>
        {successMsg && <p style={{ color: '#166534', fontWeight: '500', margin: '15px 0 0 0' }}>✓ {successMsg}</p>}
        {errorLog && <p style={{ color: '#c53030', margin: '15px 0 0 0' }}>⚠️ {errorLog}</p>}
      </div>

      {/* DISPLAY BOX MATRIX SECTION */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ margin: 0 }}>Processed Data Logs ({history.length})</h3>
        <button onClick={fetchReceiptHistory} style={{ padding: '6px 14px', background: '#fff', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: '500' }}>
          🔄 Refresh History Data
        </button>
      </div>

      {history.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {history.map((receipt) => (
            <div key={receipt._id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '20px', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.01)' }}>
              
              {/* HEADER DATA FIELD VALUES */}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px', marginBottom: '15px' }}>
                <span><strong>📅 Trans Date:</strong> {receipt.date ? new Date(receipt.date).toLocaleDateString() : 'Not Identified'}</span>
                <span><strong>💰 Total Due:</strong> <span style={{ color: '#0070f3', fontWeight: 'bold', fontSize: '1.1rem' }}>${receipt.totalAmount.toFixed(2)}</span></span>
              </div>
              
              {/* SIDE-BY-SIDE GRID LAYOUT (ITEMS & IMAGE BACKUP) */}
              <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
                
                {/* LEFT SIDE: ITEMIZED BREAKDOWN */}
                <div style={{ flex: '1', minWidth: '280px', fontSize: '0.9rem', color: '#475569' }}>
                  <strong style={{ display: 'block', marginBottom: '5px', color: '#1e293b' }}>Itemized Breakdown:</strong>
                  {receipt.items && receipt.items.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: '20px' }}>
                      {receipt.items.map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '4px' }}>
                          <span style={{ textTransform: 'capitalize' }}>{item.name.toLowerCase()}</span> — <strong>${item.price.toFixed(2)}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span style={{ fontStyle: 'italic', color: '#94a3b8' }}>No specific separate items identified.</span>
                  )}
                </div>

                {/* RIGHT SIDE: IMAGE THUMBNAIL (TRIGGER MODAL ON CLICK) */}
                {receipt.imageBuffer && (
                  <div style={{ minWidth: '150px' }}>
                    <strong style={{ display: 'block', fontSize: '0.85rem', marginBottom: '5px', color: '#1e293b' }}>📄 Source Image Backup:</strong>
                    <img 
                      src={receipt.imageBuffer} 
                      alt="Receipt Document Source" 
                      onClick={() => setActiveFullScreenImage(receipt.imageBuffer)}
                      style={{ 
                        display: 'block', 
                        maxWidth: '160px', 
                        maxHeight: '160px', 
                        borderRadius: '6px', 
                        border: '1px solid #cbd5e1', 
                        objectFit: 'contain',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
                        transition: 'transform 0.2s'
                      }} 
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1.0)'}
                      title="Click to view full screen"
                    />
                  </div>
                )}

              </div>

              <div style={{ textAlign: 'right', fontSize: '0.7rem', color: '#94a3b8', marginTop: '15px', borderTop: '1px dashed #f1f5f9', paddingTop: '5px' }}>
                Database Storage ID Reference Key: {receipt._id}
              </div>

            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '8px', color: '#64748b' }}>
          No records currently extracted. Queue files above, wait for the countdown loop to hit 00:00 inside your terminal console, then click Refresh!
        </div>
      )}

      {/* ==========================================================
          ⭐ NATIVE HTML5 LIGHTBOX OVERLAY DIALOG (FULL SCREEN VIEW) ⭐
          ========================================================== */}
      <dialog 
        ref={dialogRef}
        onClose={() => setActiveFullScreenImage(null)}
        onClick={(e) => e.target === dialogRef.current && setActiveFullScreenImage(null)} // Closes overlay if clicking outside the image container
        style={{
          border: 'none',
          borderRadius: '12px',
          padding: '20px',
          maxWidth: '90vw',
          maxHeight: '90vh',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
          outline: 'none',
          backgroundColor: '#fff',
          overflow: 'hidden'
        }}
      >
        {activeFullScreenImage && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
            
            {/* Top Bar Controls */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
              <button 
                onClick={() => setActiveFullScreenImage(null)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#475569',
                  fontSize: '1rem'
                }}
              >
                ✕
              </button>
            </div>

            {/* Render Target Image Frame */}
            <img 
              src={activeFullScreenImage} 
              alt="Full Resolution View" 
              style={{
                maxWidth: '85vw',
                maxHeight: '75vh',
                objectFit: 'contain',
                borderRadius: '4px'
              }}
            />
            
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '10px', marginBottom: 0 }}>
              💡 Press <kbd style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', border: '1px solid #cbd5e1' }}>Esc</kbd> or click outside the frame to return to the layout board dashboard.
            </p>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default ReceiptParser;