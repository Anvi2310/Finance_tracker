import { useState, useEffect, useRef } from 'react';
import { reportsAPI } from '../../api/reports.js';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import './ReportsPage.css';

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6B7280', '#14B8A6'];

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState(null);
  
  // Date ranges default to current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().substring(0, 10);
  const today = now.toISOString().substring(0, 10);
  
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(today);

  const reportRef = useRef(null);

  useEffect(() => {
    fetchReport();
  }, []); // Re-fetch only when explicitly requested (or optionally on date change)

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      // Backend expects full ISO strings, but date inputs give YYYY-MM-DD
      const startIso = new Date(startDate).toISOString();
      const endIso = new Date(endDate).toISOString();
      
      const res = await reportsAPI.getReport(startIso, endIso);
      setReportData(res);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch report data.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`FinTrack_Report_${startDate}_to_${endDate}.pdf`);
    } catch (err) {
      console.error('Error generating PDF', err);
      alert('Failed to generate PDF');
    }
  };

  const formatCurrency = (val) => '₹' + Number(val).toLocaleString('en-IN');

  return (
    <div className="reports-page fade-in">
      <div className="reports-header">
        <div>
          <h1>Financial Reports</h1>
          <p>Generate summaries and download them as PDF.</p>
        </div>
        
        <div className="action-buttons">
          <div className="date-controls">
            <input 
              type="date" 
              className="date-input" 
              value={startDate} 
              onChange={e => setStartDate(e.target.value)} 
            />
            <span style={{color: 'var(--text-muted)'}}>to</span>
            <input 
              type="date" 
              className="date-input" 
              value={endDate} 
              onChange={e => setEndDate(e.target.value)} 
            />
          </div>
          <button className="btn btn-primary" onClick={fetchReport} disabled={loading}>
            {loading ? 'Loading...' : 'Generate'}
          </button>
          <button className="btn btn-secondary" onClick={handleDownloadPDF} disabled={!reportData || loading}>
            Download PDF
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {reportData && (
        <div className="report-container" ref={reportRef}>
          <div className="report-title-section">
            <h2>FinTrack Summary Report</h2>
            <div className="report-subtitle">
              Generated for period: <strong>{new Date(startDate).toLocaleDateString('en-IN')}</strong> to <strong>{new Date(endDate).toLocaleDateString('en-IN')}</strong>
            </div>
          </div>

          <div className="metrics-grid">
            <div className="metric-box">
              <p>Total Income</p>
              <h3 style={{color: 'var(--success)'}}>{formatCurrency(reportData.totalIncome)}</h3>
            </div>
            <div className="metric-box">
              <p>Total Expense</p>
              <h3 style={{color: 'var(--danger)'}}>{formatCurrency(reportData.totalExpense)}</h3>
            </div>
            <div className={`metric-box ${reportData.netSavings >= 0 ? 'positive' : 'negative'}`}>
              <p>Net Savings</p>
              <h3>{formatCurrency(reportData.netSavings)}</h3>
            </div>
          </div>

          <div className="charts-section">
            <div className="chart-card">
              <h3>Expense Breakdown by Category</h3>
              {reportData.categoryBreakdown.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.categoryBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {reportData.categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip formatter={(value) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: '2rem' }}>
                  No expenses in this period.
                </div>
              )}
              
              {reportData.categoryBreakdown.length > 0 && (
                <table className="breakdown-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th style={{textAlign: 'right'}}>Amount Spent</th>
                      <th style={{textAlign: 'right'}}>% of Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.categoryBreakdown.map((cat, i) => (
                      <tr key={cat.id}>
                        <td>
                          <span style={{
                            display: 'inline-block', width: 12, height: 12, 
                            backgroundColor: COLORS[i % COLORS.length], borderRadius: '50%', marginRight: 8
                          }}></span>
                          {cat.name}
                        </td>
                        <td style={{textAlign: 'right', fontWeight: 600}}>{formatCurrency(cat.amount)}</td>
                        <td style={{textAlign: 'right', color: 'var(--text-muted)'}}>
                          {((cat.amount / reportData.totalExpense) * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
          
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, marginTop: '2rem' }}>
            Report generated securely via FinTrack Platform.
          </div>
        </div>
      )}
    </div>
  );
}
