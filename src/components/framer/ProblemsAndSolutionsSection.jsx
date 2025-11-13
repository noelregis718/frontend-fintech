import React from 'react';
import { CreditCard, Users, MessageSquare, RefreshCw, DollarSign, Calendar, CheckCircle, Bell, FolderOpen } from 'lucide-react';

const StruggleFinancialSection = () => {
  return (
    <section style={{
      padding: '80px 20px',
      maxWidth: '1200px',
      margin: '0 auto',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* Badge */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: '16px'
      }}>
        <span style={{
          padding: '6px 14px',
          background: 'rgba(0, 0, 0, 0.04)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: '20px',
          fontSize: '13px',
          color: '#737373',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          fontWeight: '500'
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            background: '#ef4444',
            borderRadius: '50%'
          }}></span>
          Financial Roadblocks
        </span>
      </div>

      {/* Main Heading */}
      <h2 style={{
        fontSize: '48px',
        fontWeight: '700',
        textAlign: 'center',
        marginBottom: '12px',
        color: '#0a0a0a',
        lineHeight: '1.1',
        letterSpacing: '-0.02em'
      }}>
        Struggle Financial Situations?
      </h2>

      {/* Subheading */}
      <p style={{
        fontSize: '16px',
        textAlign: 'center',
        color: '#737373',
        marginBottom: '60px',
        maxWidth: '620px',
        margin: '0 auto 60px',
        lineHeight: '1.6'
      }}>
        We get it. Payble simplifies the process of tracking, budgeting, and saving, so you can stress less.
      </p>

      {/* Three Column Container */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '20px',
        alignItems: 'start',
        position: 'relative'
      }}>
        {/* Problems Column */}
        <div style={{
          background: '#fafafa',
          padding: '28px 24px',
          borderRadius: '12px',
          position: 'relative'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '20px'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              margin: 0,
              color: '#0a0a0a'
            }}>Problems</h3>
            {/* Icons */}
            <div style={{ display: 'flex', gap: '6px' }}>
              <CreditCard size={20} color="#ef4444" strokeWidth={2} />
              <Users size={20} color="#3b82f6" strokeWidth={2} />
              <MessageSquare size={20} color="#a855f7" strokeWidth={2} />
            </div>
          </div>
          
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
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#ef4444',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Struggling to track all your expenses in one place?</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#ef4444',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Overspending without realizing it?</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#ef4444',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Difficult to save for long-term goals?</span>
            </li>
          </ul>

          {/* Arrow */}
          <div style={{
            position: 'absolute',
            right: '-18px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 1
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5 12h14M12 5l7 7-7 7" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Handle Column */}
        <div style={{
          background: '#fafafa',
          padding: '28px 24px',
          borderRadius: '12px',
          position: 'relative'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '20px'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              margin: 0,
              color: '#0a0a0a'
            }}>Handle</h3>
            {/* Icons */}
            <div style={{ display: 'flex', gap: '6px' }}>
              <RefreshCw size={20} color="#3b82f6" strokeWidth={2} />
              <DollarSign size={20} color="#f59e0b" strokeWidth={2} />
              <Calendar size={20} color="#10b981" strokeWidth={2} />
            </div>
          </div>
          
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
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#3b82f6',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Managing multiple accounts can feel overwhelming.</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#3b82f6',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Without real-time updates, it's easy to lose track of spending.</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#3b82f6',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Saving for long-term goals requires consistency and planning.</span>
            </li>
          </ul>

          {/* Arrow */}
          <div style={{
            position: 'absolute',
            right: '-18px',
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 1
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5 12h14M12 5l7 7-7 7" stroke="#171717" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Solutions Column */}
        <div style={{
          background: '#fafafa',
          padding: '28px 24px',
          borderRadius: '12px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '20px'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              margin: 0,
              color: '#0a0a0a'
            }}>Solutions</h3>
            {/* Icons */}
            <div style={{ display: 'flex', gap: '6px' }}>
              <CheckCircle size={20} color="#10b981" strokeWidth={2} />
              <Bell size={20} color="#a855f7" strokeWidth={2} />
              <FolderOpen size={20} color="#3b82f6" strokeWidth={2} />
            </div>
          </div>
          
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
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#10b981',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Payble integrates all your accounts in one dashboard.</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#10b981',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Receive real-time alerts when you're approaching your budget limits.</span>
            </li>
            <li style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '15px',
              color: '#525252',
              lineHeight: '1.5'
            }}>
              <span style={{
                color: '#10b981',
                fontSize: '18px',
                marginTop: '1px',
                fontWeight: '700'
              }}>•</span>
              <span>Set custom savings goals and let AI automate the path to reaching them.</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};

export default StruggleFinancialSection;
