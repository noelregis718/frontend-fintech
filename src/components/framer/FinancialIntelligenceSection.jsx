import React from 'react';
import { Clock, BarChart3, MessageSquare, Check } from 'lucide-react';

const FinancialIntelligenceSection = () => {
  return (
    <section style={{
      padding: '80px 20px',
      maxWidth: '1200px',
      margin: '0 auto',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Main Heading */}
      <h2 style={{
        fontSize: '48px',
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: '16px',
        color: '#0a0a0a',
        lineHeight: '1.1',
        letterSpacing: '-0.02em'
      }}>
        Financial Intelligence That Never Sleeps
      </h2>

      {/* Subheading */}
      <p style={{
        fontSize: '16px',
        textAlign: 'center',
        color: '#737373',
        marginBottom: '60px',
        maxWidth: '700px',
        margin: '0 auto 60px',
        lineHeight: '1.6'
      }}>
        Our AI-powered features work 24/7 to optimize your finances automatically.
      </p>

      {/* Three Column Container */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '24px',
        alignItems: 'start'
      }}>
        {/* Split Engine Card */}
        <div style={{
          background: '#f3e8ff',
          padding: '32px 24px',
          borderRadius: '16px',
          position: 'relative'
        }}>
          {/* Icon */}
          <div style={{
            width: '56px',
            height: '56px',
            background: '#a855f7',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px'
          }}>
            <Clock size={28} color="#ffffff" strokeWidth={2} />
          </div>

          {/* Title */}
          <h3 style={{
            fontSize: '22px',
            fontWeight: '700',
            margin: '0 0 12px 0',
            color: '#0a0a0a'
          }}>
            Split Engine
          </h3>

          {/* Description */}
          <p style={{
            fontSize: '15px',
            color: '#525252',
            lineHeight: '1.6',
            marginBottom: '24px'
          }}>
            Automatically divides every paycheck into buckets for bills, savings, taxes, and spending. No thinking required.
          </p>

          {/* Features List */}
          <ul style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Smart categorization rules</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Learns from your behavior</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Reversible transfers</span>
            </li>
          </ul>
        </div>

        {/* AI Forecasting Card */}
        <div style={{
          background: '#d1fae5',
          padding: '32px 24px',
          borderRadius: '16px',
          position: 'relative'
        }}>
          {/* Icon */}
          <div style={{
            width: '56px',
            height: '56px',
            background: '#10b981',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px'
          }}>
            <BarChart3 size={28} color="#ffffff" strokeWidth={2} />
          </div>

          {/* Title */}
          <h3 style={{
            fontSize: '22px',
            fontWeight: '700',
            margin: '0 0 12px 0',
            color: '#0a0a0a'
          }}>
            AI Forecasting
          </h3>

          {/* Description */}
          <p style={{
            fontSize: '15px',
            color: '#525252',
            lineHeight: '1.6',
            marginBottom: '24px'
          }}>
            Predicts your cash flow, identifies savings gaps, and answers 'can I afford this?' before you even ask.
          </p>

          {/* Features List */}
          <ul style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Prophet ML models</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Real-time updates</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Clear, actionable insights</span>
            </li>
          </ul>
        </div>

        {/* AI Chat CFO Card */}
        <div style={{
          background: '#dbeafe',
          padding: '32px 24px',
          borderRadius: '16px',
          position: 'relative'
        }}>
          {/* Icon */}
          <div style={{
            width: '56px',
            height: '56px',
            background: '#3b82f6',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '20px'
          }}>
            <MessageSquare size={28} color="#ffffff" strokeWidth={2} />
          </div>

          {/* Title */}
          <h3 style={{
            fontSize: '22px',
            fontWeight: '700',
            margin: '0 0 12px 0',
            color: '#0a0a0a'
          }}>
            AI Chat CFO
          </h3>

          {/* Description */}
          <p style={{
            fontSize: '15px',
            color: '#525252',
            lineHeight: '1.6',
            marginBottom: '24px'
          }}>
            Natural conversations with your personal CFO. Get instant answers, advice, and financial guidance anytime.
          </p>

          {/* Features List */}
          <ul style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>GPT-4o powered</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Connected to live data</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '14px',
              color: '#525252'
            }}>
              <Check size={18} color="#10b981" strokeWidth={3} />
              <span>Triggers actions</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};

export default FinancialIntelligenceSection;

