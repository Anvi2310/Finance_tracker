import { useEffect, useState } from 'react';
import { getInsights } from '../../api/insights.js';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, RadialBarChart, RadialBar } from 'recharts';

const fmt = n => `₹${Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0})}`;

export default function InsightsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getInsights().then(setData).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg"/><span>Analysing your finances…</span></div>;
  if (!data) return <div className="empty-state"><div className="empty-state-icon">⚠</div><div className="empty-state-text">Failed to load insights.</div></div>;

  const { healthScore, recommendations, prediction, recurring, split, trend } = data;
  const score = healthScore?.score || 0;
  const scoreColor = healthScore?.color || 'var(--blue)';

  const splitData = [
    { name:'Spending',  value: split?.expenses || 0,    fill:'#ef4444' },
    { name:'Saving',    value: split?.savings || 0,     fill:'#10b981' },
    { name:'Investing', value: split?.investments || 0, fill:'#3b82f6' }
  ];

  const recBorderColor = type => type==='warning'?'var(--amber)':type==='success'?'var(--green)':'var(--blue)';
  const recBg = type => type==='warning'?'rgba(245,158,11,0.08)':type==='success'?'var(--green-glow)':'var(--blue-glow)';

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">Financial Insights</div>
          <div className="page-subtitle">AI-powered analysis of your spending & investments</div>
        </div>
      </div>

      {/* Health Score + Breakdown */}
      <div style={{ display:'grid', gridTemplateColumns:'auto 1fr', gap:24, marginBottom:24, alignItems:'start' }}>
        <div className="card" style={{ textAlign:'center', minWidth:200 }}>
          <div className="section-title" style={{ justifyContent:'center' }}>Health Score</div>
          <svg width={140} height={140} viewBox="0 0 140 140">
            <circle cx={70} cy={70} r={58} fill="none" stroke="var(--bg-elevated)" strokeWidth={12}/>
            <circle cx={70} cy={70} r={58} fill="none" stroke={scoreColor} strokeWidth={12}
              strokeDasharray={`${(score/100)*364.4} 364.4`} strokeLinecap="round"
              transform="rotate(-90 70 70)" style={{ transition:'stroke-dasharray 1.2s ease' }}/>
            <text x={70} y={62} textAnchor="middle" fill="var(--text-primary)" fontSize={30} fontWeight={800}>{score}</text>
            <text x={70} y={80} textAnchor="middle" fill={scoreColor} fontSize={13} fontWeight={600}>{healthScore?.label}</text>
            <text x={70} y={96} textAnchor="middle" fill="var(--text-muted)" fontSize={11}>out of 100</text>
          </svg>
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:12 }}>
            {[
              { label:'Savings', val:healthScore?.breakdown?.savings||0, max:40 },
              { label:'Spending Control', val:healthScore?.breakdown?.spending||0, max:30 },
              { label:'Investment', val:healthScore?.breakdown?.investment||0, max:30 }
            ].map(b => (
              <div key={b.label}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:3 }}>
                  <span style={{ color:'var(--text-secondary)' }}>{b.label}</span>
                  <span style={{ fontWeight:600 }}>{b.val}/{b.max}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width:`${(b.val/b.max)*100}%`, background:scoreColor }}/>
                </div>
              </div>
            ))}
          </div>
          {healthScore?.stats && (
            <div style={{ marginTop:16, display:'flex', flexDirection:'column', gap:6 }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12 }}>
                <span style={{ color:'var(--text-muted)' }}>Income</span>
                <span style={{ color:'var(--green)', fontWeight:600 }}>{fmt(healthScore.stats.income)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12 }}>
                <span style={{ color:'var(--text-muted)' }}>Expenses</span>
                <span style={{ color:'var(--red)', fontWeight:600 }}>{fmt(healthScore.stats.expenses)}</span>
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:12 }}>
                <span style={{ color:'var(--text-muted)' }}>Savings Rate</span>
                <span style={{ color:'var(--blue)', fontWeight:600 }}>{healthScore.stats.savingsRatio}%</span>
              </div>
            </div>
          )}
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
          {/* Recommendations */}
          <div className="card">
            <div className="section-title">💡 Smart Recommendations</div>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {recommendations?.map((rec, i) => (
                <div key={i} style={{ padding:'14px 16px', background:recBg(rec.type), borderRadius:'var(--radius-sm)', borderLeft:`3px solid ${recBorderColor(rec.type)}` }}>
                  <div style={{ fontSize:14, fontWeight:600, marginBottom:4 }}>{rec.icon} {rec.title}</div>
                  <div style={{ fontSize:13, color:'var(--text-secondary)', lineHeight:1.6 }}>{rec.message}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Prediction */}
          {prediction && (
            <div className="card" style={{ background:'linear-gradient(135deg,rgba(59,130,246,0.08),rgba(139,92,246,0.08))', border:'1px solid rgba(59,130,246,0.2)' }}>
              <div className="section-title">🔮 Next Month Prediction</div>
              <div style={{ display:'flex', alignItems:'baseline', gap:12 }}>
                <div style={{ fontSize:32, fontWeight:800, color:'var(--blue)' }}>{fmt(prediction.predicted)}</div>
                <span className={`badge ${prediction.confidence==='high'?'badge-green':prediction.confidence==='medium'?'badge-amber':'badge-blue'}`}>
                  {prediction.confidence} confidence
                </span>
              </div>
              <div style={{ fontSize:13, color:'var(--text-secondary)', marginTop:6 }}>
                Estimated spending based on your last 3 months of data.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid-2" style={{ marginBottom:24 }}>
        {/* 6-month trend bar */}
        <div className="card">
          <div className="section-title">📊 6-Month Savings Trend</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trend} margin={{ top:5, right:5, bottom:5, left:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)"/>
              <XAxis dataKey="month" tick={{ fill:'var(--text-muted)', fontSize:12 }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:'var(--text-muted)', fontSize:11 }} axisLine={false} tickLine={false} tickFormatter={v=>`₹${v/1000}k`}/>
              <Tooltip formatter={v=>[fmt(v),'']} contentStyle={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', borderRadius:8 }}/>
              <Bar dataKey="income"   fill="#10b981" radius={[4,4,0,0]} name="Income"/>
              <Bar dataKey="expenses" fill="#ef4444" radius={[4,4,0,0]} name="Expenses"/>
              <Bar dataKey="savings"  fill="#3b82f6" radius={[4,4,0,0]} name="Savings"/>
              <Legend wrapperStyle={{ fontSize:12 }}/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Spending split */}
        <div className="card">
          <div className="section-title">🥧 Money Split</div>
          {split && (split.expenses + split.savings + split.investments > 0) ? (
            <>
              <div style={{ display:'flex', gap:16, justifyContent:'center', marginBottom:20 }}>
                {splitData.map(d => (
                  <div key={d.name} style={{ textAlign:'center' }}>
                    <div style={{ fontSize:28, fontWeight:800, color:d.fill }}>{d.value}%</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>{d.name}</div>
                  </div>
                ))}
              </div>
              <div style={{ height:8, borderRadius:99, overflow:'hidden', display:'flex', gap:2 }}>
                {splitData.map(d => (
                  <div key={d.name} style={{ flex:d.value, background:d.fill, transition:'flex 0.5s ease' }}/>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding:'24px' }}><div style={{ fontSize:32 }}>🥧</div><div style={{ fontSize:13, color:'var(--text-muted)' }}>Add transactions to see breakdown</div></div>
          )}
        </div>
      </div>

      {/* Recurring / Subscriptions */}
      {recurring?.length > 0 && (
        <div className="card">
          <div className="section-title">🔁 Detected Recurring Expenses</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:12 }}>
            {recurring.slice(0,8).map((r,i) => (
              <div key={i} style={{ padding:'12px 14px', background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)' }}>
                <div style={{ fontSize:13, fontWeight:600, textTransform:'capitalize' }}>{r.description}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>
                  <span className="badge badge-purple">{r.occurrences}×</span> occurrences
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
